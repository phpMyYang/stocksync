<?php

use App\Http\Middleware\CheckMaintenanceMode;
use App\Http\Middleware\EnsureStaffHasPermission;
use App\Http\Middleware\EnsureUserHasRole;
use App\Http\Middleware\EnsureUserIsActive;
use App\Http\Middleware\HandleInertiaRequests;
use App\Http\Middleware\SecurityHeaders;
use App\Models\SystemSetting;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        commands: __DIR__.'/../routes/console.php',
        channels: __DIR__.'/../routes/channels.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->web(append: [
            SecurityHeaders::class,
            CheckMaintenanceMode::class,
            HandleInertiaRequests::class,
        ]);

        $middleware->alias([
            'role' => EnsureUserHasRole::class,
            'active' => EnsureUserIsActive::class,
            'staff.permission' => EnsureStaffHasPermission::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->dontFlash([
            'current_password',
            'password',
            'password_confirmation',
            'override_pin',
            'override_pin_confirmation',
            'access_pin',
            'pin',
        ]);

        $isJsonRequest = static fn (Request $request): bool => $request->is('api/*')
            || ($request->expectsJson() && ! $request->header('X-Inertia'));

        $buildErrorProps = static function (Request $request, int $status, string $message, ?string $errorId = null): array {
            $schoolName = 'StockSync Academy';
            $schoolLogo = null;
            $supportContact = null;

            try {
                if (Schema::hasTable('system_settings')) {
                    $keys = ['school_name', 'school_logo'];
                    if (in_array($status, [403, 500, 503], true)) {
                        $keys = [...$keys, 'school_email', 'school_mobile', 'school_telephone'];
                    }

                    $settings = SystemSetting::query()
                        ->whereIn('key', $keys)
                        ->pluck('value', 'key');

                    $schoolName = $settings->get('school_name') ?: $schoolName;
                    $schoolLogo = $settings->get('school_logo') ?: null;

                    if (in_array($status, [403, 500, 503], true)) {
                        $contact = array_filter([
                            'email' => trim((string) ($settings->get('school_email') ?? '')),
                            'mobile' => trim((string) ($settings->get('school_mobile') ?? '')),
                            'telephone' => trim((string) ($settings->get('school_telephone') ?? '')),
                        ]);
                        $supportContact = $contact !== [] ? $contact : null;
                    }
                }
            } catch (Throwable) {
                // Keep safe defaults when DB is unavailable during an error.
            }

            $user = null;
            try {
                $user = $request->user();
            } catch (Throwable) {
                $user = null;
            }

            $roleDashboard = match ($user?->role?->value) {
                'admin' => '/admin/dashboard',
                'head' => '/head/dashboard',
                'staff' => '/staff/dashboard',
                default => null,
            };

            $rawPath = '/'.ltrim($request->path(), '/');
            $requestedPath = mb_strlen($rawPath) > 120
                ? mb_substr($rawPath, 0, 117).'...'
                : $rawPath;

            return [
                'status' => $status,
                'message' => $message,
                'isMaintenance' => $status === 503,
                'requestedPath' => $requestedPath,
                'errorId' => $errorId,
                'roleDashboard' => $roleDashboard,
                'schoolName' => $schoolName,
                'schoolLogo' => $schoolLogo,
                'supportContact' => $supportContact,
            ];
        };

        $sanitizeHttpMessage = static function (HttpExceptionInterface $e, int $status): string {
            if ($status >= 500 && $status !== 503) {
                return 'Something went wrong on our end.';
            }

            if ($status === 404) {
                $previous = $e instanceof Throwable ? $e->getPrevious() : null;
                $raw = trim($e->getMessage());
                if (
                    $previous instanceof ModelNotFoundException
                    || $raw === ''
                    || str_starts_with($raw, 'No query results for model')
                    || str_starts_with($raw, 'The route ')
                ) {
                    return 'The requested page or record could not be found.';
                }

                return $raw;
            }

            return match ($status) {
                401 => 'Authentication is required to access this resource.',
                403 => trim($e->getMessage()) ?: 'You do not have permission to access this area.',
                405 => 'This action is not allowed for the requested endpoint.',
                413 => 'The uploaded file or request payload is too large.',
                419 => 'Your session expired. Please refresh and try again.',
                429 => 'Too many requests. Please wait a moment before trying again.',
                503 => trim($e->getMessage()) ?: 'StockSync is currently under scheduled maintenance. Please try again later.',
                default => trim($e->getMessage()) ?: 'Request error.',
            };
        };

        $renderServerError = static function (Throwable $e, Request $request) use ($isJsonRequest, $buildErrorProps) {
            if (
                $e instanceof ValidationException
                || $e instanceof AuthenticationException
                || $e instanceof AuthorizationException
                || $e instanceof HttpResponseException
                || $e instanceof HttpExceptionInterface
            ) {
                return null;
            }

            $exposeDebugMessage = app()->isLocal() && (bool) config('app.debug');
            $errorId = 'ERR-'.now('Asia/Manila')->format('Ymd-His').'-'.strtoupper(Str::random(4));

            try {
                Log::warning("StockSync error reference [{$errorId}]", [
                    'path' => $request->path(),
                    'method' => $request->method(),
                    'exception' => $e::class,
                ]);
            } catch (Throwable) {
                // Avoid secondary failure if logger is unavailable.
            }

            if ($isJsonRequest($request)) {
                return response()->json([
                    'message' => $exposeDebugMessage ? $e->getMessage() : 'Internal server error.',
                    'status' => 500,
                    'error_id' => $errorId,
                ], 500);
            }

            if (! app()->environment(['local', 'testing'])) {
                return Inertia::render(
                    'ErrorPage',
                    $buildErrorProps($request, 500, 'Something went wrong on our end.', $errorId)
                )->toResponse($request)->setStatusCode(500);
            }

            return null;
        };

        $exceptions->render(function (ValidationException $e, Request $request) use ($isJsonRequest) {
            if ($isJsonRequest($request)) {
                return response()->json([
                    'message' => 'Validation failed.',
                    'errors' => $e->errors(),
                ], 422);
            }

            return null;
        });

        $exceptions->render(function (HttpExceptionInterface $e, Request $request) use ($isJsonRequest, $sanitizeHttpMessage, $buildErrorProps) {
            $status = $e->getStatusCode();
            $headers = $e->getHeaders();
            $safeMessage = $sanitizeHttpMessage($e, $status);

            if ($isJsonRequest($request)) {
                return response()->json([
                    'message' => $safeMessage,
                    'status' => $status,
                ], $status, $headers);
            }

            if ($status === 419) {
                return back()->with('error', $safeMessage);
            }

            if (
                ! app()->environment(['local', 'testing'])
                || in_array($status, [403, 404, 405, 413, 429, 503], true)
            ) {
                $errorId = $status >= 500 && $status !== 503
                    ? 'ERR-'.now('Asia/Manila')->format('Ymd-His').'-'.strtoupper(Str::random(4))
                    : null;

                $response = Inertia::render(
                    'ErrorPage',
                    $buildErrorProps($request, $status, $safeMessage, $errorId)
                )->toResponse($request)->setStatusCode($status);

                foreach ($headers as $name => $value) {
                    $response->headers->set($name, $value);
                }

                return $response;
            }

            return null;
        });

        $exceptions->render(function (Exception $e, Request $request) use ($renderServerError) {
            return $renderServerError($e, $request);
        });

        $exceptions->render(function (Throwable $e, Request $request) use ($renderServerError) {
            return $renderServerError($e, $request);
        });
    })->create();
