import { defineConfig } from 'vite';
import laravel from 'laravel-vite-plugin';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'path';

export default defineConfig({
    plugins: [
        laravel({
            input: ['resources/css/app.css', 'resources/js/app.jsx'],
            refresh: true,
        }),
        react(),
        tailwindcss(),
    ],
    resolve: {
        alias: {
            '@': path.resolve(__dirname, 'resources/js'),
        },
    },
    server: {
        host: '0.0.0.0',
        port: 5173,
        hmr: {
            host: 'localhost',
        },
    },
    build: {
        rollupOptions: {
            output: {
                manualChunks(id) {
                    if (id.includes('node_modules')) {
                        if (
                            id.includes('/react/') ||
                            id.includes('/react-dom/') ||
                            id.includes('/scheduler/')
                        ) {
                            return 'react-vendor';
                        }
                        if (id.includes('@inertiajs/')) {
                            return 'inertia-vendor';
                        }
                        if (id.includes('lucide-react') || id.includes('sileo')) {
                            return 'ui-vendor';
                        }
                        if (id.includes('laravel-echo') || id.includes('pusher-js')) {
                            return 'realtime-vendor';
                        }
                    }
                    if (id.includes('/resources/js/lib/locales/') && !id.includes('helpCenter')) {
                        return 'locales-vendor';
                    }
                },
            },
        },
    },
});
