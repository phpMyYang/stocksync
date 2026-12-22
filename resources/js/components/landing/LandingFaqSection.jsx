import { useState } from 'react';
import { ChevronDown, HelpCircle } from 'lucide-react';
import { usePreferences } from '../../contexts/PreferencesContext';

const FAQ_KEYS = [
    { q: 'landing.faq.q1', a: 'landing.faq.a1' },
    { q: 'landing.faq.q2', a: 'landing.faq.a2' },
    { q: 'landing.faq.q3', a: 'landing.faq.a3' },
    { q: 'landing.faq.q4', a: 'landing.faq.a4' },
    { q: 'landing.faq.q5', a: 'landing.faq.a5' },
    { q: 'landing.faq.q6', a: 'landing.faq.a6' },
];

export default function LandingFaqSection() {
    const { t } = usePreferences();
    const [openIndex, setOpenIndex] = useState(0);

    return (
        <section
            id="faq"
            className="scroll-mt-16 py-14 sm:py-16 bg-[#f4faf5] border-t border-emerald-100"
        >
            <div className="max-w-4xl mx-auto px-4 sm:px-6">
                <div className="text-center max-w-2xl mx-auto mb-8">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-700">
                        <HelpCircle className="h-3.5 w-3.5" />
                        {t('landing.faq.eyebrow')}
                    </span>
                    <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 mt-1">
                        {t('landing.faq.title')}
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-600 mt-1.5">
                        {t('landing.faq.subtitle')}
                    </p>
                </div>

                <div className="space-y-2.5">
                    {FAQ_KEYS.map((item, idx) => {
                        const isOpen = openIndex === idx;
                        return (
                            <div
                                key={item.q}
                                className={`rounded-xl bg-white border transition ${
                                    isOpen
                                        ? 'border-emerald-300 shadow-xs'
                                        : 'border-emerald-100 hover:border-emerald-200'
                                }`}
                            >
                                <button
                                    type="button"
                                    onClick={() => setOpenIndex(isOpen ? -1 : idx)}
                                    aria-expanded={isOpen}
                                    className="w-full px-5 py-3.5 flex items-center justify-between gap-4 text-left cursor-pointer"
                                >
                                    <span className="text-xs sm:text-sm font-bold text-slate-900">
                                        {t(item.q)}
                                    </span>
                                    <ChevronDown
                                        className={`h-4 w-4 text-emerald-600 shrink-0 transition-transform duration-200 ${
                                            isOpen ? 'rotate-180' : ''
                                        }`}
                                    />
                                </button>
                                {isOpen && (
                                    <div className="px-5 pb-4 pt-0 text-xs sm:text-sm text-slate-600 leading-relaxed border-t border-emerald-50">
                                        <p className="pt-3">{t(item.a)}</p>
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            </div>
        </section>
    );
}
