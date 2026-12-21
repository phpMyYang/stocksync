import { useEffect, useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import { ArrowRight, Building2, Search, Sparkles } from 'lucide-react';
import FlashToaster from '../../components/FlashToaster';
import LandingNavbar from '../../components/landing/LandingNavbar';
import LandingHeroPreview from '../../components/landing/LandingHeroPreview';
import LandingFeatureSections from '../../components/landing/LandingFeatureSections';
import LandingFaqSection from '../../components/landing/LandingFaqSection';
import LandingFooter from '../../components/landing/LandingFooter';

const SECTION_IDS = ['home', 'modules', 'workflow', 'roles', 'faq'];

export default function LandingPage({
    branding = {},
    contact = {},
    activeSchoolYear = null,
    dashboardUrl = null,
}) {
    const [trackRef, setTrackRef] = useState('');
    const [activeSection, setActiveSection] = useState('home');
    const schoolName = branding.school_name || 'StockSync Academy';

    useEffect(() => {
        const elements = SECTION_IDS.map((id) => document.getElementById(id)).filter(Boolean);
        if (elements.length === 0) return undefined;

        const observer = new IntersectionObserver(
            (entries) => {
                const visible = entries
                    .filter((entry) => entry.isIntersecting)
                    .sort((a, b) => b.intersectionRatio - a.intersectionRatio);

                if (visible.length > 0) {
                    setActiveSection(visible[0].target.id);
                }
            },
            {
                rootMargin: '-22% 0px -55% 0px',
                threshold: [0.1, 0.3, 0.6],
            }
        );

        elements.forEach((el) => observer.observe(el));

        const handleScrollTop = () => {
            if (window.scrollY < 80) {
                setActiveSection('home');
            }
        };

        window.addEventListener('scroll', handleScrollTop, { passive: true });
        return () => {
            observer.disconnect();
            window.removeEventListener('scroll', handleScrollTop);
        };
    }, []);

    const handleTrackSubmit = (e) => {
        e.preventDefault();
        const ref = trackRef.trim().toUpperCase();
        if (!ref) return;
        router.get('/request-supplies', { ref });
    };

    return (
        <div className="min-h-screen flex flex-col bg-[#f4faf5] text-slate-900">
            <Head title="School Inventory, POS & Supply Releasing" />
            <FlashToaster />

            <LandingNavbar
                branding={branding}
                activeSchoolYear={activeSchoolYear}
                dashboardUrl={dashboardUrl}
                activeSection={activeSection}
                onSelectSection={setActiveSection}
            />

            <main className="flex-1">
                <section
                    id="home"
                    className="scroll-mt-14 relative overflow-hidden py-8 sm:py-10 lg:py-12"
                >
                    <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
                        <div className="lg:col-span-7 space-y-4">
                            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-white px-3 py-1 text-xs font-semibold text-emerald-800 shadow-2xs">
                                <Sparkles className="h-3.5 w-3.5 text-emerald-600" />
                                <span>{branding.receipt_header || 'School Operations Suite'}</span>
                                {activeSchoolYear && (
                                    <span className="font-mono text-emerald-600">
                                        · {activeSchoolYear}
                                    </span>
                                )}
                            </div>

                            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-slate-900 leading-[1.12]">
                                School Inventory, POS &amp; Supply Releasing —{' '}
                                <span className="text-emerald-600">All in Sync.</span>
                            </h1>

                            <p className="text-sm sm:text-base text-slate-600 max-w-xl leading-relaxed">
                                Manage paid school supplies checkout, PIN-protected department
                                requisitions, and free student kit distributions for{' '}
                                <strong>{schoolName}</strong> with real-time stock accuracy and
                                complete audit accountability.
                            </p>

                            <div className="flex flex-wrap items-center gap-2.5 pt-0.5">
                                <Link
                                    href={dashboardUrl || '/login'}
                                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition"
                                >
                                    {dashboardUrl ? 'Open My Workspace' : 'Sign In to Workspace'}
                                    <ArrowRight className="h-4 w-4" />
                                </Link>

                                <Link
                                    href="/request-supplies"
                                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-white hover:bg-emerald-50 px-5 py-2.5 text-sm font-semibold text-emerald-800 shadow-2xs transition"
                                >
                                    <Building2 className="h-4 w-4" />
                                    Department Supply Portal
                                </Link>
                            </div>

                            <form
                                onSubmit={handleTrackSubmit}
                                className="max-w-lg rounded-xl bg-white border border-emerald-100 p-1.5 shadow-2xs flex flex-col sm:flex-row gap-2"
                            >
                                <div className="relative flex-1">
                                    <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                                    <input
                                        type="text"
                                        value={trackRef}
                                        onChange={(e) => setTrackRef(e.target.value)}
                                        placeholder="Track Dept Request (e.g., REQ-20261219-XXXXXX)"
                                        className="w-full rounded-lg border-0 bg-transparent pl-9 pr-3 py-1.5 text-xs sm:text-sm font-mono uppercase focus:outline-none focus:ring-2 focus:ring-emerald-200"
                                    />
                                </div>
                                <button
                                    type="submit"
                                    disabled={!trackRef.trim()}
                                    className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white text-xs font-semibold px-4 py-2 transition cursor-pointer shrink-0"
                                >
                                    <Search className="h-3.5 w-3.5" />
                                    Track Status
                                </button>
                            </form>
                        </div>

                        <div className="lg:col-span-5">
                            <LandingHeroPreview schoolName={schoolName} />
                        </div>
                    </div>
                </section>

                <LandingFeatureSections />
                <LandingFaqSection />

                <section className="py-10 sm:py-12">
                    <div className="max-w-5xl mx-auto px-4 sm:px-6">
                        <div className="rounded-3xl bg-gradient-to-br from-emerald-700 to-emerald-900 text-white p-7 sm:p-9 flex flex-col md:flex-row items-start md:items-center justify-between gap-5 shadow-md">
                            <div className="max-w-xl">
                                <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">
                                    Ready to access {schoolName} operations?
                                </h2>
                                <p className="text-xs sm:text-sm text-emerald-100 mt-1.5">
                                    Authorized Admin, Operations Head, and Counter Staff can sign in
                                    directly, while departments can request or track office supplies
                                    using their assigned 6-digit PIN.
                                </p>
                            </div>
                            <div className="flex flex-wrap gap-2.5 shrink-0">
                                <Link
                                    href={dashboardUrl || '/login'}
                                    className="rounded-xl bg-white text-emerald-900 hover:bg-emerald-50 px-5 py-2.5 text-xs sm:text-sm font-bold transition"
                                >
                                    {dashboardUrl ? 'Go to Dashboard' : 'Sign In'}
                                </Link>
                                <Link
                                    href="/request-supplies"
                                    className="rounded-xl border border-emerald-400/50 bg-emerald-800/60 hover:bg-emerald-800 px-5 py-2.5 text-xs sm:text-sm font-semibold text-white transition"
                                >
                                    Request Supplies
                                </Link>
                            </div>
                        </div>
                    </div>
                </section>
            </main>

            <LandingFooter branding={branding} contact={contact} dashboardUrl={dashboardUrl} />
        </div>
    );
}
