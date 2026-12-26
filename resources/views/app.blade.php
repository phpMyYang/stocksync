@php
    $branding = \App\Models\SystemSetting::branding();
    $schoolLogo = $branding['school_logo'] ?? null;
    $hasUploadedLogo = $schoolLogo && \Illuminate\Support\Facades\Storage::disk('public')->exists($schoolLogo);
    $appName = config('app.name', 'StockSync');
@endphp
<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <meta name="theme-color" content="#059669">
    @if ($hasUploadedLogo)
        <link id="app-favicon" rel="icon" href="{{ asset('storage/'.$schoolLogo) }}">
        <link id="app-apple-icon" rel="apple-touch-icon" href="{{ asset('storage/'.$schoolLogo) }}">
    @else
        <link id="app-favicon" rel="icon" type="image/svg+xml" href="{{ asset('favicon.svg?v=2') }}">
        <link id="app-favicon-ico" rel="alternate icon" sizes="any" href="{{ asset('favicon.ico?v=2') }}">
        <link id="app-apple-icon" rel="apple-touch-icon" sizes="180x180" href="{{ asset('apple-touch-icon.png?v=2') }}">
    @endif
    <title inertia>{{ $appName }}</title>
    <script>
        (function () {
            try {
                var t = localStorage.getItem('stocksync_theme') || 'light';
                var isDark = t === 'dark' || (t === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
                if (isDark) {
                    document.documentElement.classList.add('dark');
                    document.documentElement.style.colorScheme = 'dark';
                }
                var lang = localStorage.getItem('stocksync_locale');
                if (lang === 'en' || lang === 'fil') {
                    document.documentElement.lang = lang;
                }
            } catch (e) {}
        })();
    </script>
    @viteReactRefresh
    @vite(['resources/css/app.css', 'resources/js/app.jsx'])
    @inertiaHead
</head>
<body class="bg-[#ECFAE5]/40 text-slate-900 antialiased">
    @inertia
</body>
</html>
