<?php

use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get('/', function () {
    return Inertia::render('dashboard', [
        'stack' => [
            'Framework' => 'Laravel '.app()->version(),
            'PHP' => PHP_VERSION,
            'Database' => config('database.default'),
            'Broadcast' => config('broadcasting.default'),
        ],
    ]);
})->name('dashboard');

if (app()->isLocal()) {
    Route::post('/dev/test-flash', function () {
        return back()->with('success', 'Inertia flash -> Sileo toast is working!');
    });

    Route::get('/dev/test-mail', function () {
        Mail::raw('StockSync v2 Resend SMTP test email.', function ($message) {
            $message->to(config('mail.from.address'))->subject('StockSync v2 Resend Test');
        });

        return back()->with('success', 'Test email dispatched via Resend SMTP.');
    });
}
