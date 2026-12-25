<?php

namespace Tests\Feature\StockSync;

use App\Enums\UserRole;
use App\Models\SchoolYear;
use App\Models\SystemSetting;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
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

    public function test_landing_page_omits_fake_contact_fallbacks_and_renders_configured_settings(): void
    {
        // When no contact settings are saved, landing page must return nulls instead of placeholder values
        $this->get('/')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('public/landing')
                ->where('branding.school_name', 'StockSync Academy')
                ->where('branding.receipt_header', null)
                ->where('contact.address', null)
                ->where('contact.mobile', null)
                ->where('contact.telephone', null)
                ->where('contact.email', null)
                ->where('contact.facebook', null)
                ->where('contact.instagram', null)
                ->where('contact.whatsapp', null)
            );

        // When configured by Admin, landing page reflects exact school details
        SystemSetting::updateOrCreate(['key' => 'school_name'], ['value' => 'Montalban National High School', 'group' => 'branding', 'type' => 'string']);
        SystemSetting::updateOrCreate(['key' => 'school_email'], ['value' => 'supply@mnhs.edu.ph', 'group' => 'contact', 'type' => 'string']);
        SystemSetting::updateOrCreate(['key' => 'school_mobile'], ['value' => '+63 917 888 1234', 'group' => 'contact', 'type' => 'string']);

        $this->get('/')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('public/landing')
                ->where('branding.school_name', 'Montalban National High School')
                ->where('contact.email', 'supply@mnhs.edu.ph')
                ->where('contact.mobile', '+63 917 888 1234')
                ->where('contact.telephone', null)
            );
    }
}
