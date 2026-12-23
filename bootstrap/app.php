<?php

use App\Http\Middleware\CheckMaintenanceMode;
use App\Http\Middleware\EnsureStaffHasPermission;
use App\Http\Middleware\EnsureUserHasRole;
use App\Http\Middleware\EnsureUserIsActive;
use App\Http\Middleware\HandleInertiaRequests;
use App\Http\Middleware\SecurityHeaders;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Http\Request;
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
        $exceptions->render(function (ValidationException $e, Request $request) {
            if ($request->is('api/*') || $request->expectsJson()) {
                return response()->json([
                    'message' => 'Validation failed.',
                    'errors' => $e->errors(),
                ], 422);
            }

            return null;
        });

        $exceptions->render(function (HttpExceptionInterface $e, Request $request) {
            $status = $e->getStatusCode();

            if ($request->is('api/*') || $request->expectsJson()) {
                return response()->json([
                    'message' => $e->getMessage() ?: 'Request error.',
                    'status' => $status,
                ], $status);
            }

            if ($status === 419) {
                return back()->with('error', 'The page expired. Please try again.');
            }

            if (! app()->environment('local') || in_array($status, [403, 404, 429, 503], true)) {
                return Inertia::render('ErrorPage', [
                    'status' => $status,
                    'message' => $e->getMessage(),
                ])->toResponse($request)->setStatusCode($status);
            }

            return null;
        });

        $exceptions->render(function (Exception $e, Request $request) {
            if (
                $e instanceof ValidationException
                || $e instanceof AuthenticationException
                || $e instanceof AuthorizationException
                || $e instanceof HttpResponseException
                || $e instanceof HttpExceptionInterface
            ) {
                return null;
            }

            if ($request->is('api/*') || $request->expectsJson()) {
                return response()->json([
                    'message' => app()->isLocal() ? $e->getMessage() : 'Internal server error.',
                    'status' => 500,
                ], 500);
            }

            if (! app()->environment(['local', 'testing'])) {
                return Inertia::render('ErrorPage', [
                    'status' => 500,
                    'message' => 'Something went wrong on our end.',
                ])->toResponse($request)->setStatusCode(500);
            }

            return null;
        });
    })->create();
