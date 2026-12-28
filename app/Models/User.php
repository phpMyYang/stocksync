<?php

namespace App\Models;

use App\Enums\UserRole;
use App\Notifications\QueuedResetPassword;
use App\Notifications\QueuedVerifyEmail;
use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Carbon;
use Illuminate\Support\Str;
use Laravel\Sanctum\HasApiTokens;
use SensitiveParameter;

class User extends Authenticatable implements MustVerifyEmail
{
    use HasApiTokens, HasFactory, HasUuids, Notifiable, SoftDeletes;

    protected $fillable = [
        'name',
        'email',
        'contact_number',
        'password',
        'role',
        'avatar',
        'is_active',
        'override_pin',
        'email_verified_at',
    ];

    protected $hidden = [
        'password',
        'override_pin',
        'remember_token',
        'email_verification_token',
    ];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'email_verification_expires_at' => 'datetime',
            'password' => 'hashed',
            'role' => UserRole::class,
            'is_active' => 'boolean',
        ];
    }

    public function staffPermissions(): HasOne
    {
        return $this->hasOne(StaffModulePermission::class);
    }

    public function activityLogs(): HasMany
    {
        return $this->hasMany(ActivityLog::class);
    }

    public function posShifts(): HasMany
    {
        return $this->hasMany(PosShift::class);
    }

    public function isAdmin(): bool
    {
        return $this->role === UserRole::ADMIN;
    }

    public function isHead(): bool
    {
        return $this->role === UserRole::HEAD;
    }

    public function isStaff(): bool
    {
        return $this->role === UserRole::STAFF;
    }

    public function dashboardRouteName(): string
    {
        return match ($this->role) {
            UserRole::ADMIN => 'admin.dashboard',
            UserRole::HEAD => 'head.dashboard',
            default => 'staff.dashboard',
        };
    }

    public function issueEmailVerificationToken(int $minutes = 60): string
    {
        $plainToken = Str::random(64);

        $this->forceFill([
            'email_verification_token' => hash('sha256', $plainToken),
            'email_verification_expires_at' => now()->addMinutes($minutes),
        ])->save();

        return $plainToken;
    }

    public function hasValidVerificationToken(?string $plainToken): bool
    {
        if (! is_string($plainToken) || $plainToken === '') {
            return false;
        }

        $attributes = $this->getAttributes();
        $storedHash = $attributes['email_verification_token'] ?? null;
        $rawExpiry = $attributes['email_verification_expires_at'] ?? null;

        if (! is_string($storedHash) || $storedHash === '' || empty($rawExpiry)) {
            return false;
        }

        $expiresAt = $rawExpiry instanceof Carbon ? $rawExpiry : Carbon::parse($rawExpiry);
        if ($expiresAt->isPast()) {
            return false;
        }

        return hash_equals($storedHash, hash('sha256', $plainToken));
    }

    public function clearEmailVerificationToken(): void
    {
        $this->forceFill([
            'email_verification_token' => null,
            'email_verification_expires_at' => null,
        ])->save();
    }

    public function sendEmailVerificationNotification(): void
    {
        $this->notify(new QueuedVerifyEmail);
    }

    public function sendPasswordResetNotification(#[SensitiveParameter] $token): void
    {
        $this->notify(new QueuedResetPassword((string) $token));
    }
}
