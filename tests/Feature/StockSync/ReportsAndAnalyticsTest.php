<?php

namespace Tests\Feature\StockSync;

use App\Enums\UserRole;
use App\Models\SchoolYear;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ReportsAndAnalyticsTest extends TestCase
{
    use RefreshDatabase;

    public function test_head_can_load_dashboard_and_export_csv_reports(): void
    {
        SchoolYear::create([
            'name' => 'SY 2026-2027',
            'starts_at' => '2026-06-01',
            'ends_at' => '2027-05-31',
            'is_active' => true,
            'is_archived' => false,
        ]);

        $head = User::factory()->create(['role' => UserRole::HEAD, 'is_active' => true]);

        $this->actingAs($head)->get('/head/dashboard')->assertOk();
        $this->actingAs($head)->get('/head/reports?type=inventory')->assertOk();

        $csv = $this->actingAs($head)->get('/head/reports/export-csv?type=pos');
        $csv->assertOk();
        $this->assertStringContainsString('text/csv', (string) $csv->headers->get('content-type'));
    }

    public function test_public_landing_and_department_portal_load_without_authentication(): void
    {
        $this->get('/')->assertOk();
        $this->get('/request-supplies')->assertOk();
    }
}
