<?php

namespace App\Http\Controllers;

use App\Enums\UserRole;
use App\Models\Requisition;
use App\Models\StudentClaim;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Storage;

class PrivateMediaController extends Controller
{
    public function avatar(Request $request): Response
    {
        $user = $request->user();
        $path = (string) ($user?->getAttributes()['avatar'] ?? '');

        return $this->streamPrivateImage(
            path: $path,
            expectedPrefix: 'avatars/',
            allowedMimes: ['image/jpeg', 'image/png', 'image/webp'],
            cacheControl: 'private, max-age=300'
        );
    }

    public function requisitionSignature(Request $request, Requisition $requisition): Response
    {
        $user = $request->user();
        if (! $user) {
            abort(403);
        }

        if ($user->role === UserRole::STAFF) {
            $user->loadMissing('staffPermissions');
            $isOwner = $requisition->released_by === $user->id;
            $canRelease = (bool) ($user->staffPermissions?->can_release_dept_requisitions ?? false);

            if (! $isOwner && ! $canRelease) {
                abort(403, 'You are not authorized to view this requisition signature.');
            }
        }

        return $this->streamPrivateImage(
            path: (string) ($requisition->signature_path ?? ''),
            expectedPrefix: 'signatures/',
            allowedMimes: ['image/png'],
            cacheControl: 'private, no-store, max-age=0'
        );
    }

    public function claimSignature(Request $request, StudentClaim $claim): Response
    {
        $user = $request->user();
        if (! $user) {
            abort(403);
        }

        if ($user->role === UserRole::STAFF) {
            $user->loadMissing('staffPermissions');
            $isOwner = $claim->released_by === $user->id;
            $canRelease = (bool) ($user->staffPermissions?->can_release_free_supplies ?? false);

            if (! $isOwner && ! $canRelease) {
                abort(403, 'You are not authorized to view this student claim signature.');
            }
        }

        return $this->streamPrivateImage(
            path: (string) ($claim->signature_path ?? ''),
            expectedPrefix: 'signatures/',
            allowedMimes: ['image/png'],
            cacheControl: 'private, no-store, max-age=0'
        );
    }

    /**
     * @param  array<int, string>  $allowedMimes
     */
    private function streamPrivateImage(
        string $path,
        string $expectedPrefix,
        array $allowedMimes,
        string $cacheControl
    ): Response {
        $normalized = ltrim(str_replace('\\', '/', trim($path)), '/');

        if (
            $normalized === ''
            || str_contains($normalized, '..')
            || ! str_starts_with($normalized, $expectedPrefix)
        ) {
            abort(404);
        }

        // Prefer private local disk; gracefully fall back to legacy public disk if not yet migrated
        $disk = null;
        if (Storage::disk('local')->exists($normalized)) {
            $disk = 'local';
        } elseif (Storage::disk('public')->exists($normalized)) {
            $disk = 'public';
        }

        if ($disk === null) {
            abort(404);
        }

        $bytes = Storage::disk($disk)->get($normalized);
        $detectedMime = $this->detectImageMime($bytes);

        if ($detectedMime === null || ! in_array($detectedMime, $allowedMimes, true)) {
            abort(404);
        }

        return response($bytes, 200, [
            'Content-Type' => $detectedMime,
            'Content-Disposition' => 'inline',
            'Cache-Control' => $cacheControl,
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }

    private function detectImageMime(string $bytes): ?string
    {
        if (str_starts_with($bytes, "\x89PNG\r\n\x1a\n")) {
            return 'image/png';
        }

        if (str_starts_with($bytes, "\xFF\xD8\xFF")) {
            return 'image/jpeg';
        }

        if (strlen($bytes) >= 12 && substr($bytes, 0, 4) === 'RIFF' && substr($bytes, 8, 4) === 'WEBP') {
            return 'image/webp';
        }

        return null;
    }
}
