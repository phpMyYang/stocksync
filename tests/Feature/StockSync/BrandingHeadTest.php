<?php

namespace Tests\Feature\StockSync;

use App\Models\SystemSetting;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class BrandingHeadTest extends TestCase
{
    use RefreshDatabase;

    public function test_default_favicon_assets_and_head_title_are_rendered(): void
    {
        $this->assertFileExists(public_path('favicon.svg'));
        $this->assertFileExists(public_path('favicon.ico'));
        $this->assertFileExists(public_path('apple-touch-icon.png'));
        $this->assertGreaterThan(0, filesize(public_path('favicon.ico')));

        $response = $this->get('/');

        $response->assertOk();
        $response->assertSee('rel="icon" type="image/svg+xml"', false);
        $response->assertSee('favicon.svg?v=2', false);
        $response->assertSee('apple-touch-icon.png?v=2', false);
        $response->assertSee('<title inertia>StockSync</title>', false);
    }

    public function test_uploaded_school_logo_becomes_dynamic_favicon(): void
    {
        Storage::fake('public');
        Storage::disk('public')->put('branding/school-emblem.png', 'fake-png-content');

        SystemSetting::updateOrCreate(
            ['key' => 'school_logo'],
            ['value' => 'branding/school-emblem.png', 'group' => 'branding', 'type' => 'string']
        );
        SystemSetting::flushCache();

        $response = $this->get('/');

        $response->assertOk();
        $response->assertSee('storage/branding/school-emblem.png', false);
    }
}
