<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class SecurityHeaders
{
    public function handle(Request $request, Closure $next): Response
    {
        $response = $next($request);

        $response->headers->set('X-Content-Type-Options', 'nosniff');
        $response->headers->set('X-Frame-Options', 'SAMEORIGIN');
        $response->headers->set('Referrer-Policy', 'strict-origin-when-cross-origin');
        $response->headers->set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');

        if ($request->isSecure()) {
            $response->headers->set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
        }

        if (! $response->headers->has('Content-Security-Policy')) {
            $isLocal = app()->isLocal();
            $devHttp = $isLocal ? ' http://localhost:5173 http://127.0.0.1:5173' : '';
            $devWs = $isLocal ? ' ws://localhost:5173 ws://127.0.0.1:5173 ws://localhost:8080 ws://127.0.0.1:8080' : '';

            $reverbHost = (string) config('reverb.apps.apps.0.options.host', '');
            $reverbPort = (string) config('reverb.apps.apps.0.options.port', '');
            $reverbWs = '';
            if ($reverbHost !== '' && str_contains($reverbHost, '.') && ! in_array($reverbHost, ['localhost', '127.0.0.1'], true)) {
                $portSuffix = ($reverbPort !== '' && ! in_array($reverbPort, ['80', '443'], true)) ? ":{$reverbPort}" : '';
                $reverbWs = " wss://{$reverbHost}{$portSuffix} ws://{$reverbHost}{$portSuffix}";
            }

            $csp = implode('; ', [
                "default-src 'self'",
                "base-uri 'self'",
                "object-src 'none'",
                "frame-ancestors 'self'",
                "form-action 'self'",
                "img-src 'self' data: blob:",
                "font-src 'self' data:",
                "style-src 'self' 'unsafe-inline'{$devHttp}",
                "script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com{$devHttp}",
                "frame-src 'self' https://challenges.cloudflare.com",
                "connect-src 'self' https://challenges.cloudflare.com wss: ws:{$devHttp}{$devWs}{$reverbWs}",
            ]);

            $response->headers->set('Content-Security-Policy', $csp);
        }

        return $response;
    }
}
