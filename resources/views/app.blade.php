<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <title inertia>{{ config('app.name', 'StockSync') }}</title>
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
