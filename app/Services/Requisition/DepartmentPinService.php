<?php

namespace App\Services\Requisition;

use App\Enums\UserRole;
use App\Models\Department;
use App\Models\SystemSetting;
use App\Services\AuditLogger;
use App\Services\NotificationCenterService;
use App\Services\Realtime\RealtimeBroadcaster;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class DepartmentPinService
{
    public function policy(): array
    {
        $settings = SystemSetting::query()
            ->whereIn('key', [
                'portal_turnstile_enabled',
                'portal_max_pin_attempts',
                'portal_lockout_minutes',
                'portal_pin_expiry_days',
            ])
            ->pluck('value', 'key');

        return [
            'turnstile_enabled' => ($settings['portal_turnstile_enabled'] ?? '1') === '1',
            'max_attempts' => max(3, (int) ($settings['portal_max_pin_attempts'] ?? 5)),
            'lockout_minutes' => max(1, (int) ($settings['portal_lockout_minutes'] ?? 15)),
            'expiry_days' => max(7, (int) ($settings['portal_pin_expiry_days'] ?? 90)),
        ];
    }

    public function generatePlainPin(): string
    {
        return str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);
    }

    public function rotatePin(Department $department, ?string $customPin = null): string
    {
        $plainPin = $customPin ?: $this->generatePlainPin();
        $policy = $this->policy();

        $department->update([
            'access_pin_hash' => Hash::make($plainPin),
            'pin_expires_at' => now()->addDays($policy['expiry_days']),
            'failed_pin_attempts' => 0,
            'pin_locked_until' => null,
        ]);

        return $plainPin;
    }

    public function verifyOrFail(
        Department $department,
        string $pin,
        string $errorField = 'access_pin',
        ?string $clientIp = null
    ): void {
        $ipKey = $clientIp !== null && $clientIp !== '' ? 'portal-pin-ip:'.$clientIp : null;

        if ($ipKey !== null && RateLimiter::tooManyAttempts($ipKey, 8)) {
            $seconds = RateLimiter::availableIn($ipKey);
            $minutes = max(1, (int) ceil($seconds / 60));

            throw ValidationException::withMessages([
                $errorField => "Too many failed PIN attempts from your network. Please wait {$minutes} ".Str::plural('minute', $minutes).' before trying again.',
            ]);
        }
        if (! $department->is_active) {
            throw ValidationException::withMessages([
                $errorField => 'This department is currently inactive.',
            ]);
        }

        if ($department->pin_locked_until && $department->pin_locked_until->isFuture()) {
            $minutes = max(1, (int) ceil(now()->diffInSeconds($department->pin_locked_until) / 60));

            throw ValidationException::withMessages([
                $errorField => "Department PIN is locked due to repeated failed attempts. Try again in {$minutes} ".Str::plural('minute', $minutes).' or contact Head.',
            ]);
        }

        if ($department->pin_expires_at && $department->pin_expires_at->isPast()) {
            throw ValidationException::withMessages([
                $errorField => 'This department PIN has expired. Please request a new PIN from the Operations Head.',
            ]);
        }

        if (! Hash::check($pin, $department->access_pin_hash)) {
            if ($ipKey !== null) {
                RateLimiter::hit($ipKey, 900);
            }
            $policy = $this->policy();
            $attempts = (int) $department->failed_pin_attempts + 1;

            if ($attempts >= $policy['max_attempts']) {
                $department->update([
                    'failed_pin_attempts' => 0,
                    'pin_locked_until' => now()->addMinutes($policy['lockout_minutes']),
                ]);

                AuditLogger::log(
                    'departments',
                    'pin_locked',
                    "Department PIN locked for {$department->name} ({$department->code}) for {$policy['lockout_minutes']} minutes after {$attempts} failed attempts.",
                    $department,
                    [
                        'department_code' => $department->code,
                        'attempts' => $attempts,
                        'lockout_minutes' => $policy['lockout_minutes'],
                    ]
                );

                NotificationCenterService::notifyRole(UserRole::HEAD, [
                    'category' => 'requisition',
                    'tone' => 'rose',
                    'icon' => 'shield',
                    'title_key' => 'notif.head.dept_locked_title',
                    'title_params' => [
                        'dept' => $department->name,
                        'code' => $department->code,
                    ],
                    'body_key' => 'notif.head.dept_locked_body',
                    'body_params' => ['minutes' => $policy['lockout_minutes']],
                    'href' => '/head/departments',
                ]);

                RealtimeBroadcaster::notifyHead(
                    type: 'department.pin_locked',
                    title: 'Department Portal PIN Locked',
                    message: "{$department->name} ({$department->code}) was locked for {$policy['lockout_minutes']} minutes after repeated failed PIN attempts.",
                    severity: 'warning',
                    meta: ['department_code' => $department->code]
                );

                throw ValidationException::withMessages([
                    $errorField => "Too many invalid PIN attempts. Locked for {$policy['lockout_minutes']} minutes.",
                ]);
            }

            $department->update(['failed_pin_attempts' => $attempts]);
            $remaining = $policy['max_attempts'] - $attempts;

            AuditLogger::log(
                'departments',
                'pin_failed',
                "Failed Department PIN attempt ({$attempts}/{$policy['max_attempts']}) for {$department->name} ({$department->code}).",
                $department,
                [
                    'department_code' => $department->code,
                    'attempt' => $attempts,
                    'max_attempts' => $policy['max_attempts'],
                ]
            );

            throw ValidationException::withMessages([
                $errorField => "Invalid Department PIN. {$remaining} ".Str::plural('attempt', $remaining).' remaining before lockout.',
            ]);
        }

        if ($ipKey !== null) {
            RateLimiter::clear($ipKey);
        }

        if ($department->failed_pin_attempts > 0 || $department->pin_locked_until !== null) {
            $department->update([
                'failed_pin_attempts' => 0,
                'pin_locked_until' => null,
            ]);
        }
    }
}
