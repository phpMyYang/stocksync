<?php

namespace App\Http\Controllers\Head;

use App\Http\Controllers\Controller;
use App\Services\Analytics\AnalyticsService;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function index(AnalyticsService $analytics): Response
    {
        return Inertia::render('head/dashboard', [
            'analytics' => $analytics->headDashboard(),
        ]);
    }
}
