<?php

namespace App\Http\Controllers\Staff;

use App\Http\Controllers\Controller;
use App\Services\Analytics\AnalyticsService;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function index(Request $request, AnalyticsService $analytics): Response
    {
        return Inertia::render('staff/dashboard', [
            'summary' => $analytics->staffDashboard($request->user()),
        ]);
    }
}
