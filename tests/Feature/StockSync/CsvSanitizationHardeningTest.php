<?php

namespace Tests\Feature\StockSync;

use App\Enums\ProductType;
use App\Enums\StockMovementType;
use App\Enums\UserRole;
use App\Jobs\ImportStudentsJob;
use App\Models\ActivityLog;
use App\Models\Category;
use App\Models\Product;
use App\Models\SchoolYear;
use App\Models\StockMovement;
use App\Models\Student;
use App\Models\User;
use App\Services\AuditArchiveService;
use App\Support\CsvSanitizer;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class CsvSanitizationHardeningTest extends TestCase
{
    use RefreshDatabase;

    private function seedActiveSy(): SchoolYear
    {
        return SchoolYear::create([
            'name' => 'SY 2026-2027',
            'starts_at' => '2026-06-01',
            'ends_at' => '2027-05-31',
            'is_active' => true,
            'is_archived' => false,
        ]);
    }

    public function test_csv_sanitizer_neutralizes_all_formula_injection_vectors_while_preserving_safe_values(): void
    {
        // Direct formula triggers
        $this->assertSame("'=CMD|' /C calc'!A0", CsvSanitizer::sanitizeCell("=CMD|' /C calc'!A0"));
        $this->assertSame("'+1+1", CsvSanitizer::sanitizeCell('+1+1'));
        $this->assertSame("'-1+1", CsvSanitizer::sanitizeCell('-1+1'));
        $this->assertSame("'@SUM(1,1)", CsvSanitizer::sanitizeCell('@SUM(1,1)'));
        $this->assertSame("'\t=CMD", CsvSanitizer::sanitizeCell("\t=CMD"));
        $this->assertSame("'\r=CMD", CsvSanitizer::sanitizeCell("\r=CMD"));
        $this->assertSame("'\n=CMD", CsvSanitizer::sanitizeCell("\n=CMD"));

        // Leading whitespace / control-char bypass vectors
        $this->assertSame("'   =HYPERLINK(\"http://evil.test\")", CsvSanitizer::sanitizeCell('   =HYPERLINK("http://evil.test")'));
        $this->assertSame("' \t+2+2", CsvSanitizer::sanitizeCell(" \t+2+2"));
        $this->assertSame("'\u{00A0}=1+1", CsvSanitizer::sanitizeCell("\u{00A0}=1+1"));

        // Safe accounting negatives, placeholders, and normal Filipino/UTF-8 text
        $this->assertSame('-5', CsvSanitizer::sanitizeCell(-5));
        $this->assertSame('-12.50', CsvSanitizer::sanitizeCell('-12.50'));
        $this->assertSame('-', CsvSanitizer::sanitizeCell('-'));
        $this->assertSame('Juan Niño Dela Cruz — ₱150.00', CsvSanitizer::sanitizeCell('Juan Niño Dela Cruz — ₱150.00'));
        $this->assertSame('', CsvSanitizer::sanitizeCell(null));
        $this->assertSame('true', CsvSanitizer::sanitizeCell(true));
    }

    public function test_student_import_error_report_csv_sanitizes_malicious_failed_rows(): void
    {
        $sy = $this->seedActiveSy();
        $head = User::factory()->create(['role' => UserRole::HEAD, 'is_active' => true]);

        $batchId = 'csv-sec-'.uniqid();
        $csvRelPath = "imports/{$batchId}.csv";
        $statusPath = storage_path("app/imports/reports/status_{$batchId}.json");
        $errorPath = storage_path("app/imports/reports/errors_{$batchId}.csv");

        $maliciousCsv = implode("\n", [
            'student_number,lrn,first_name,middle_name,last_name,suffix,grade_level,strand,section',
            '"=CMD|calc","BAD-LRN","=HYPERLINK(""http://evil.test"")","@SUM(1,1)","+2+2","","Grade 11","STEM","   =1+1"',
        ])."\n";

        Storage::disk('local')->put($csvRelPath, $maliciousCsv);

        try {
            (new ImportStudentsJob($batchId, $csvRelPath, $sy->id, $head->id))->handle();

            $this->assertFileExists($errorPath);
            $errorContent = File::get($errorPath);

            $this->assertStringStartsWith(CsvSanitizer::UTF8_BOM, $errorContent);
            $this->assertStringContainsString("'=CMD|CALC", $errorContent);
            $this->assertStringContainsString("'=HYPERLINK(", $errorContent);
            $this->assertStringContainsString("'@SUM(1,1)", $errorContent);
            $this->assertStringContainsString("'+2+2", $errorContent);
            $this->assertStringContainsString("'=1+1", $errorContent);

            $download = $this->actingAs($head)->get("/head/students/error-report/errors_{$batchId}.csv");
            $download->assertOk();
            $this->assertStringContainsString('text/csv', (string) $download->headers->get('content-type'));
        } finally {
            File::delete([$statusPath, $errorPath]);
        }
    }

    public function test_admin_audit_head_activity_and_archive_csvs_sanitize_all_bypass_vectors(): void
    {
        $admin = User::factory()->create(['role' => UserRole::ADMIN, 'is_active' => true]);
        $head = User::factory()->create([
            'role' => UserRole::HEAD,
            'name' => '   =HEAD_FORMULA',
            'is_active' => true,
        ]);

        ActivityLog::create([
            'user_id' => $head->id,
            'module' => 'inventory',
            'action' => 'updated_product',
            'description' => "\t=CMD|calc payload",
            'ip_address' => null,
        ]);

        // 1. Admin Audit Trail CSV
        $adminCsv = $this->actingAs($admin)->get('/admin/audit-logs/export-csv?role=head');
        $adminCsv->assertOk();
        $adminContent = $adminCsv->streamedContent();
        $this->assertStringStartsWith(CsvSanitizer::UTF8_BOM, $adminContent);
        $this->assertStringContainsString("'   =HEAD_FORMULA", $adminContent);
        $this->assertStringContainsString("'\t=CMD|calc payload", $adminContent);
        $this->assertStringContainsString(',-,', $adminContent);

        // 2. Head Operational Activity Logs CSV
        $headCsv = $this->actingAs($head)->get('/head/activity-logs/export-csv?role=head');
        $headCsv->assertOk();
        $headContent = $headCsv->streamedContent();
        $this->assertStringStartsWith(CsvSanitizer::UTF8_BOM, $headContent);
        $this->assertStringContainsString("'   =HEAD_FORMULA", $headContent);
        $this->assertStringContainsString("'\t=CMD|calc payload", $headContent);

        // 3. Audit Archive CSV (expired log)
        $expiredLog = ActivityLog::create([
            'user_id' => $head->id,
            'module' => 'inventory',
            'action' => 'archived_test',
            'description' => "\n+SUM(A1:A5)",
        ]);
        DB::table('activity_logs')
            ->where('id', $expiredLog->id)
            ->update([
                'created_at' => now()->subDays(400),
                'updated_at' => now()->subDays(400),
            ]);

        $createdFiles = [];
        try {
            $result = app(AuditArchiveService::class)->archiveAndPrune($admin);
            $this->assertGreaterThanOrEqual(1, $result['archived_count']);

            $archivePath = storage_path('app/audit-archives/'.$result['filename']);
            $createdFiles[] = $archivePath;
            $createdFiles[] = $archivePath.'.sha256';

            $archiveContent = (string) file_get_contents($archivePath);
            $this->assertStringStartsWith(CsvSanitizer::UTF8_BOM, $archiveContent);
            $this->assertStringContainsString("'   =HEAD_FORMULA", $archiveContent);
            $this->assertStringContainsString("'\n+SUM(A1:A5)", $archiveContent);
        } finally {
            File::delete($createdFiles);
        }
    }

    public function test_reports_and_students_csv_exports_include_bom_and_block_whitespace_masked_formulas(): void
    {
        $sy = $this->seedActiveSy();
        $head = User::factory()->create(['role' => UserRole::HEAD, 'is_active' => true]);
        $cat = Category::create(['name' => 'General', 'slug' => 'general', 'is_active' => true]);

        $product = Product::create([
            'category_id' => $cat->id,
            'sku' => 'SEC-001',
            'barcode' => 'SSSEC001',
            'name' => '  =HYPERLINK("http://evil.test")',
            'product_type' => ProductType::SCHOOL_SUPPLY_SALE,
            'unit_of_measure' => 'pcs',
            'cost_price' => 10,
            'selling_price' => 15,
            'stock_quantity' => 5,
            'min_stock_level' => 2,
            'is_active' => true,
        ]);

        StockMovement::create([
            'product_id' => $product->id,
            'school_year_id' => $sy->id,
            'performed_by' => $head->id,
            'movement_type' => StockMovementType::ADJUSTMENT_OUT,
            'quantity_change' => -5,
            'balance_before' => 10,
            'balance_after' => 5,
            'reference_number' => "\n@EVILREF",
        ]);

        $reportCsv = $this->actingAs($head)->get(
            '/head/reports/export-csv?type=ledger&date_from='.now()->subDay()->format('Y-m-d').'&date_to='.now()->addDay()->format('Y-m-d')
        );
        $reportCsv->assertOk();
        $reportContent = $reportCsv->streamedContent();

        $this->assertStringStartsWith(CsvSanitizer::UTF8_BOM, $reportContent);
        $this->assertStringContainsString("'  =HYPERLINK(", $reportContent);
        $this->assertStringContainsString("'\n@EVILREF", $reportContent);
        $this->assertStringContainsString(',-5,', $reportContent);

        Student::create([
            'school_year_id' => $sy->id,
            'student_number' => '2026-9901',
            'lrn' => '136472189901',
            'first_name' => '  +EVIL_STUDENT',
            'last_name' => 'Niño',
            'grade_level' => 'Grade 12',
            'strand' => 'STEM',
            'section' => 'St. Luke',
            'is_active' => true,
        ]);

        $studentCsv = $this->actingAs($head)->get('/head/students/export-csv');
        $studentCsv->assertOk();
        $studentContent = $studentCsv->streamedContent();

        $this->assertStringStartsWith(CsvSanitizer::UTF8_BOM, $studentContent);
        $this->assertStringContainsString("'  +EVIL_STUDENT", $studentContent);
        $this->assertStringContainsString('Niño', $studentContent);
    }
}
