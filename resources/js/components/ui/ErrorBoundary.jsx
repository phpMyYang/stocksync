import { Component } from 'react';
import { AlertTriangle, Home, RotateCcw } from 'lucide-react';

export default class ErrorBoundary extends Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false };
    }

    static getDerivedStateFromError() {
        return { hasError: true };
    }

    componentDidCatch(error, errorInfo) {
        if (import.meta.env.DEV) {
            console.error('StockSync UI ErrorBoundary caught an error:', error, errorInfo);
        }
    }

    handleReload = () => {
        window.location.reload();
    };

    handleGoHome = () => {
        window.location.assign('/');
    };

    render() {
        if (this.state.hasError) {
            return (
                <div className="flex min-h-screen items-center justify-center bg-[#f4faf5] dark:bg-[#08110c] p-6">
                    <div className="w-full max-w-md rounded-2xl border border-emerald-200/80 dark:border-emerald-900/70 bg-white dark:bg-[#0f1a15] p-8 text-center shadow-xl">
                        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400">
                            <AlertTriangle className="h-6 w-6" />
                        </div>
                        <h1 className="mt-4 text-lg font-extrabold text-slate-900 dark:text-white">
                            Something went wrong
                        </h1>
                        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                            An unexpected interface error occurred. Your saved records are
                            safe—reload the page or return home to continue.
                        </p>
                        <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
                            <button
                                type="button"
                                onClick={this.handleReload}
                                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 transition cursor-pointer"
                            >
                                <RotateCcw className="h-4 w-4" />
                                Reload Page
                            </button>
                            <button
                                type="button"
                                onClick={this.handleGoHome}
                                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-emerald-900 bg-white dark:bg-[#13221b] px-4 py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#182b22] transition cursor-pointer"
                            >
                                <Home className="h-4 w-4" />
                                Back to Home
                            </button>
                        </div>
                    </div>
                </div>
            );
        }

        return this.props.children;
    }
}
