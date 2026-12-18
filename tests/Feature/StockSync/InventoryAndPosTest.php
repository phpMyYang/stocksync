<?php

namespace Tests\Feature\StockSync;

use App\Actions\Inventory\RecordStockInAction;
use App\Actions\Pos\ClosePosShiftAction;
use App\Actions\Pos\OpenPosShiftAction;
use App\Actions\Pos\ProcessPosSaleAction;
use App\Actions\Pos\VerifyPosShiftAction;
use App\Actions\Pos\VoidPosSaleAction;
use App\Enums\ProductType;
use App\Enums\StockMovementType;
use App\Enums\UserRole;
use App\Models\Category;
use App\Models\Product;
use App\Models\SchoolYear;
use App\Models\User;
use App\Services\Inventory\StockLedgerService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;
use Tests\TestCase;

class InventoryAndPosTest extends TestCase
{
    use RefreshDatabase;

    private function seedContext(): array
    {
        $sy = SchoolYear::create([
            'name' => 'SY 2026-2027',
            'starts_at' => '2026-06-01',
            'ends_at' => '2027-05-31',
            'is_active' => true,
            'is_archived' => false,
        ]);

        $head = User::factory()->create([
            'role' => UserRole::HEAD,
            'is_active' => true,
            'override_pin' => Hash::make('123456'),
        ]);

        $staff = User::factory()->create([
            'role' => UserRole::STAFF,
            'is_active' => true,
        ]);

        $category = Category::create([
            'name' => 'Writing Instruments',
            'slug' => 'writing-instruments',
            'is_active' => true,
        ]);

        $product = Product::create([
            'category_id' => $category->id,
            'sku' => 'PEN-001',
            'barcode' => 'SSPEN001',
            'name' => 'Black Ballpen',
            'product_type' => ProductType::SCHOOL_SUPPLY_SALE,
            'unit_of_measure' => 'pcs',
            'cost_price' => 5.00,
            'selling_price' => 10.00,
            'stock_quantity' => 0,
            'min_stock_level' => 5,
            'is_active' => true,
        ]);

        return compact('sy', 'head', 'staff', 'product');
    }

    public function test_stock_ledger_prevents_negative_stock(): void
    {
        ['head' => $head, 'product' => $product] = $this->seedContext();

        app(RecordStockInAction::class)->execute([
            'product_id' => $product->id,
            'supplier_id' => null,
            'quantity' => 5,
            'unit_cost' => 5.00,
        ], $head);

        $this->assertSame(5, $product->fresh()->stock_quantity);

        $this->expectException(ValidationException::class);
        app(StockLedgerService::class)->record(
            $product->id,
            StockMovementType::POS_SALE,
            -10,
            $head
        );
    }

    public function test_pos_checkout_override_pin_void_and_shift_remittance_flow(): void
    {
        ['head' => $head, 'staff' => $staff, 'product' => $product] = $this->seedContext();

        app(RecordStockInAction::class)->execute([
            'product_id' => $product->id,
            'supplier_id' => null,
            'quantity' => 10,
        ], $head);

        $shift = app(OpenPosShiftAction::class)->execute(500.00, $staff);

        $sale = app(ProcessPosSaleAction::class)->execute([
            'customer_name' => 'Student A',
            'amount_tendered' => 50.00,
            'items' => [['product_id' => $product->id, 'quantity' => 3]],
        ], $staff);

        $this->assertEquals(30.00, (float) $sale->total_amount);
        $this->assertEquals(20.00, (float) $sale->change_amount);
        $this->assertSame(7, $product->fresh()->stock_quantity);

        app(VoidPosSaleAction::class)->executeWithOverridePin(
            $sale->id,
            $head->id,
            '123456',
            'Customer changed mind',
            $staff
        );

        $this->assertSame(10, $product->fresh()->stock_quantity);

        $closed = app(ClosePosShiftAction::class)->execute(500.00, 'Exact drawer', $staff);
        $this->assertEquals(0.00, (float) $closed->variance);

        $verified = app(VerifyPosShiftAction::class)->execute($closed->id, 'Counted OK', $head);
        $this->assertSame('verified', $verified->status->value);
    }
}
