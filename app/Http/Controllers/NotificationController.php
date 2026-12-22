<?php

namespace App\Http\Controllers;

use App\Services\NotificationCenterService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class NotificationController extends Controller
{
    public function page(Request $request, NotificationCenterService $service): Response
    {
        $user = $request->user();
        $filters = [
            'status' => in_array($request->string('status')->toString(), ['all', 'unread', 'read'], true)
                ? $request->string('status')->toString()
                : 'all',
            'category' => $request->string('category')->toString(),
            'search' => $request->string('search')->toString(),
        ];
        $perPage = max(5, min(50, (int) $request->integer('per_page', 15)));

        return Inertia::render('notifications/index', [
            'notifications' => $service->paginatedFor($user, $filters, $perPage),
            'stats' => $service->statsFor($user),
            'categories' => $service->categoriesFor($user),
            'filters' => $filters,
        ]);
    }

    public function index(Request $request, NotificationCenterService $service): JsonResponse
    {
        return response()->json($service->feedFor($request->user(), 10));
    }

    public function markRead(
        Request $request,
        string $notification,
        NotificationCenterService $service
    ): JsonResponse|RedirectResponse {
        $found = $service->markRead($request->user(), $notification);
        if (! $found) {
            abort(404);
        }

        if ($request->expectsJson() && ! $request->header('X-Inertia')) {
            return response()->json($service->feedFor($request->user(), 10));
        }

        return back();
    }

    public function markUnread(
        Request $request,
        string $notification,
        NotificationCenterService $service
    ): JsonResponse|RedirectResponse {
        $found = $service->markUnread($request->user(), $notification);
        if (! $found) {
            abort(404);
        }

        if ($request->expectsJson() && ! $request->header('X-Inertia')) {
            return response()->json($service->feedFor($request->user(), 10));
        }

        return back();
    }

    public function markAllRead(
        Request $request,
        NotificationCenterService $service
    ): JsonResponse|RedirectResponse {
        $service->markAllRead($request->user());

        if ($request->expectsJson() && ! $request->header('X-Inertia')) {
            return response()->json($service->feedFor($request->user(), 10));
        }

        return back()->with('success', 'All notifications marked as read.');
    }
}
