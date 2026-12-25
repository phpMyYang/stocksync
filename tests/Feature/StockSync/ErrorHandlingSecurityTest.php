<?php

namespace Tests\Feature\StockSync;

use App\Enums\UserRole;
use App\Models\User;
use Error;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Route;
use Inertia\Testing\AssertableInertia as Assert;
use RuntimeException;
use Tests\TestCase;

class ErrorHandlingSecurityTest extends TestCase
{
    use RefreshDatabase;

    public function test_model_not_found_does_not_leak_internal_model_class_names(): void
    {
        $admin = User::factory()->create(['role' => UserRole::ADMIN, 'is_active' => true]);

        $this->actingAs($admin)
            ->delete('/admin/accounts/00000000-0000-0000-0000-000000000000')
            ->assertNotFound()
            ->assertInertia(fn (Assert $page) => $page
                ->component('ErrorPage')
                ->where('status', 404)
                ->where('message', 'The requested page or record could not be found.')
            );

        $jsonResponse = $this->actingAs($admin)
            ->getJson('/api/notifications/00000000-0000-0000-0000-000000000000/read');

        // POST route returns 405 Method Not Allowed safely in JSON without stack trace
        $jsonResponse->assertStatus(405)
            ->assertJsonStructure(['message', 'status']);
    }

    public function test_invalid_backup_download_and_recycle_bin_type_return_404_not_500(): void
    {
        $admin = User::factory()->create(['role' => UserRole::ADMIN, 'is_active' => true]);

        $this->actingAs($admin)
            ->get('/admin/backups/nonexistent_backup.sql/download')
            ->assertNotFound();

        $this->actingAs($admin)
            ->post('/admin/recycle-bin/invalid_entity/00000000-0000-0000-0000-000000000000/restore')
            ->assertNotFound();
    }

    public function test_validation_exception_returns_422_json_on_api_and_never_flashes_pins(): void
    {
        $head = User::factory()->create(['role' => UserRole::HEAD, 'is_active' => true]);

        $this->actingAs($head)
            ->put('/head/pos/override-pin', [
                'override_pin' => '123',
                'override_pin_confirmation' => '456',
            ])
            ->assertSessionHasErrors('override_pin');

        $this->assertNull(session()->getOldInput('override_pin'));
        $this->assertNull(session()->getOldInput('override_pin_confirmation'));

        $this->postJson('/request-supplies', [
            'department_id' => '',
            'access_pin' => '999999',
        ])
            ->assertStatus(422)
            ->assertJsonPath('message', 'Validation failed.')
            ->assertJsonStructure(['message', 'errors']);
    }

    public function test_unhandled_exception_and_php_error_return_sanitized_500_json(): void
    {
        config(['app.debug' => false]);

        Route::get('/api/_test-exception', function () {
            throw new RuntimeException('SECRET_DB_PASSWORD_LEAK');
        });

        Route::get('/api/_test-php-error', function () {
            throw new Error('INTERNAL_TYPE_ERROR_TRACE');
        });

        $this->getJson('/api/_test-exception')
            ->assertStatus(500)
            ->assertJson([
                'message' => 'Internal server error.',
                'status' => 500,
            ])
            ->assertDontSee('SECRET_DB_PASSWORD_LEAK');

        $this->getJson('/api/_test-php-error')
            ->assertStatus(500)
            ->assertJson([
                'message' => 'Internal server error.',
                'status' => 500,
            ])
            ->assertDontSee('INTERNAL_TYPE_ERROR_TRACE');
    }
}
