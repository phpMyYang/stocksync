import { useState } from 'react';
import { ChevronDown, HelpCircle } from 'lucide-react';

const FAQ_ITEMS = [
    {
        q: 'Do department representatives need a StockSync user account to request office supplies?',
        a: 'No. Department representatives only need their assigned 6-digit Department Access PIN from the Operations Head. Simply open the Department Supply Portal, choose your office, enter the PIN, and submit your request.',
    },
    {
        q: 'How do I check if my department supply request is already approved or ready for pickup?',
        a: 'Enter your Reference Number (e.g., REQ-20261219-XXXXXX) in the Track Dept Request bar on the Home section or inside the Department Portal’s Track Request Status tab to see live review remarks and approved quantities.',
    },
    {
        q: 'What happens if a Department PIN is entered incorrectly multiple times or expires?',
        a: 'For security, repeated invalid PIN attempts trigger a temporary lockout configured by the System Admin. Contact the Operations Head to unlock the department PIN or rotate a fresh 6-digit PIN.',
    },
    {
        q: 'How does StockSync prevent duplicate claims during Free Student Supplies distribution?',
        a: 'Every campaign enforces a database-backed Double-Claim Lock per student per campaign. Staff can release full or partial kits, and once a student’s entitled items are completely issued, further release attempts are automatically blocked.',
    },
    {
        q: 'Can Counter Staff void a POS receipt or edit product prices on their own?',
        a: 'No. Product pricing and catalog controls are strictly limited to the Operations Head. Voiding a completed POS sale requires either a live 6-digit Head Override PIN at the counter or submitting a Void Request for Head approval.',
    },
    {
        q: 'How are student records, digital signatures, and transaction logs protected?',
        a: 'StockSync follows RA 10173 (Philippine Data Privacy Act) principles with Argon2id/bcrypt credential hashing, strict role-based access control, immutable audit trails, and SHA-256 verified database backups.',
    },
];

export default function LandingFaqSection() {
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
                        Frequently Asked Questions
                    </span>
                    <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 mt-1">
                        Quick answers for campus users
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-600 mt-1.5">
                        Everything departments, staff, and administrators need to know about using
                        StockSync.
                    </p>
                </div>

                <div className="space-y-2.5">
                    {FAQ_ITEMS.map((item, idx) => {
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
                                        {item.q}
                                    </span>
                                    <ChevronDown
                                        className={`h-4 w-4 text-emerald-600 shrink-0 transition-transform duration-200 ${
                                            isOpen ? 'rotate-180' : ''
                                        }`}
                                    />
                                </button>
                                {isOpen && (
                                    <div className="px-5 pb-4 pt-0 text-xs sm:text-sm text-slate-600 leading-relaxed border-t border-emerald-50">
                                        <p className="pt-3">{item.a}</p>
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
