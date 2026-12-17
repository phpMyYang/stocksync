<?php

namespace App\Providers;

use App\Models\RestockRequest;
use Illuminate\Support\Facades\View;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        // Share 'pendingCount' to navigation view
        View::composer('layouts.navigation', function ($view) {
            $pendingCount = RestockRequest::where('status', 'pending')->count();
            $view->with('pendingCount', $pendingCount);
        });
    }
}
