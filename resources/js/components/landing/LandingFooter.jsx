import { useState } from 'react';
import { Link } from '@inertiajs/react';
import { Mail, MapPin, Phone, Smartphone } from 'lucide-react';
import LegalFooterLinks from '../legal/LegalFooterLinks';
import { usePreferences } from '../../contexts/PreferencesContext';

function FacebookIcon({ className = 'h-4 w-4' }) {
    return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
            <path d="M13.5 21v-8.2h2.8l.4-3.2h-3.2V7.5c0-.9.3-1.6 1.6-1.6h1.7V3.1c-.3 0-1.3-.1-2.5-.1-2.5 0-4.1 1.5-4.1 4.2v2.4H7.5v3.2h2.7V21h3.3Z" />
        </svg>
    );
}

function InstagramIcon({ className = 'h-4 w-4' }) {
    return (
        <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            className={className}
            aria-hidden="true"
        >
            <rect x="2.5" y="2.5" width="19" height="19" rx="5" />
            <circle cx="12" cy="12" r="4" />
            <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
        </svg>
    );
}

function WhatsAppIcon({ className = 'h-4 w-4' }) {
    return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
            <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38a9.86 9.86 0 0 0 4.74 1.2h.01c5.46 0 9.91-4.45 9.91-9.91S17.5 2 12.04 2Zm5.77 14.08c-.24.68-1.41 1.3-1.95 1.38-.5.08-1.14.11-1.84-.11-.42-.14-.97-.32-1.67-.62-2.94-1.27-4.86-4.24-5.01-4.44-.15-.2-1.2-1.6-1.2-3.05 0-1.45.76-2.16 1.03-2.46.27-.3.59-.37.79-.37h.57c.18 0 .43-.07.67.51.24.59.84 2.04.91 2.19.07.15.12.32.02.52-.1.2-.15.32-.29.5-.15.17-.31.38-.44.51-.15.15-.3.31-.13.61.17.3.77 1.27 1.66 2.06 1.14 1.01 2.1 1.33 2.4 1.48.3.15.47.12.64-.08.17-.2.74-.86.94-1.16.2-.3.39-.25.67-.15.27.1 1.73.82 2.03.97.3.15.49.22.57.34.07.12.07.72-.17 1.4Z" />
        </svg>
    );
}

export default function LandingFooter({ branding = {}, contact = {}, dashboardUrl = null }) {
    const [logoFailed, setLogoFailed] = useState(false);
    const { t } = usePreferences();
    const schoolName = branding.school_name || 'StockSync Academy';
    const hasContactDetails = Boolean(contact.mobile || contact.telephone || contact.email);
    const socials = [
        { label: 'Facebook', href: contact.facebook, icon: FacebookIcon },
        { label: 'Instagram', href: contact.instagram, icon: InstagramIcon },
        { label: 'WhatsApp', href: contact.whatsapp, icon: WhatsAppIcon },
    ].filter((s) => typeof s.href === 'string' && /^https?:\/\//i.test(s.href.trim()));

    return (
        <footer className="border-t border-emerald-100 bg-white text-slate-600">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 md:grid-cols-12 gap-8">
                <div className="md:col-span-4 space-y-3">
                    <div className="flex items-center gap-2.5">
                        {branding.school_logo && !logoFailed ? (
                            <img
                                src={`/storage/${branding.school_logo}`}
                                alt={schoolName}
                                onError={() => setLogoFailed(true)}
                                className="h-9 w-9 rounded-lg object-cover border border-emerald-200"
                            />
                        ) : (
                            <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-600 text-white font-extrabold text-xs">
                                SS
                            </span>
                        )}
                        <div>
                            <p className="font-extrabold text-sm text-slate-900">{schoolName}</p>
                            <p className="text-[11px] text-emerald-700 font-medium">
                                {t('landing.footer.powered')}
                            </p>
                        </div>
                    </div>
                    <p className="text-xs text-slate-500 leading-relaxed">
                        {branding.receipt_header || t('landing.footer.fallback_desc')}
                    </p>
                    {contact.address && (
                        <div className="flex items-start gap-2 text-xs text-slate-600 pt-1">
                            <MapPin className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                            <span>{contact.address}</span>
                        </div>
                    )}
                </div>

                <div className="md:col-span-3 space-y-2.5">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                        {t('landing.footer.quick_links')}
                    </h3>
                    <ul className="space-y-1.5 text-xs">
                        <li>
                            <a href="#home" className="hover:text-emerald-700 transition">
                                {t('landing.footer.link_home')}
                            </a>
                        </li>
                        <li>
                            <a href="#modules" className="hover:text-emerald-700 transition">
                                {t('landing.footer.link_modules')}
                            </a>
                        </li>
                        <li>
                            <a href="#workflow" className="hover:text-emerald-700 transition">
                                {t('landing.footer.link_workflow')}
                            </a>
                        </li>
                        <li>
                            <a href="#roles" className="hover:text-emerald-700 transition">
                                {t('landing.footer.link_roles')}
                            </a>
                        </li>
                        <li>
                            <a href="#faq" className="hover:text-emerald-700 transition">
                                {t('landing.footer.link_faq')}
                            </a>
                        </li>
                        <li className="pt-1">
                            <Link
                                href="/request-supplies"
                                className="font-semibold text-emerald-700 hover:underline"
                            >
                                {t('landing.footer.link_portal')}
                            </Link>
                        </li>
                    </ul>
                </div>

                <div className="md:col-span-3 space-y-2.5">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                        {t('landing.footer.contact_us')}
                    </h3>
                    {hasContactDetails ? (
                        <ul className="space-y-2 text-xs">
                            {contact.mobile && (
                                <li className="flex items-center gap-2">
                                    <Smartphone className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                                    <a
                                        href={`tel:${contact.mobile.replace(/[^+\d]/g, '')}`}
                                        className="hover:text-emerald-700"
                                    >
                                        {contact.mobile}{' '}
                                        <span className="text-slate-400">
                                            {t('landing.footer.mobile')}
                                        </span>
                                    </a>
                                </li>
                            )}
                            {contact.telephone && (
                                <li className="flex items-center gap-2">
                                    <Phone className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                                    <a
                                        href={`tel:${contact.telephone.replace(/[^+\d]/g, '')}`}
                                        className="hover:text-emerald-700"
                                    >
                                        {contact.telephone}{' '}
                                        <span className="text-slate-400">
                                            {t('landing.footer.tel')}
                                        </span>
                                    </a>
                                </li>
                            )}
                            {contact.email && (
                                <li className="flex items-center gap-2">
                                    <Mail className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                                    <a
                                        href={`mailto:${contact.email}`}
                                        className="hover:text-emerald-700 break-all"
                                    >
                                        {contact.email}
                                    </a>
                                </li>
                            )}
                        </ul>
                    ) : (
                        <p className="text-xs text-slate-500 leading-relaxed">
                            {t('landing.footer.contact_fallback')}
                        </p>
                    )}
                </div>

                <div className="md:col-span-2 space-y-3">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                        {socials.length > 0
                            ? t('landing.footer.follow_us')
                            : t('landing.footer.access_heading')}
                    </h3>
                    {socials.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                            {socials.map((item) => {
                                const Icon = item.icon;
                                return (
                                    <a
                                        key={item.label}
                                        href={item.href}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        aria-label={item.label}
                                        title={item.label}
                                        className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50/60 hover:bg-emerald-600 hover:text-white hover:border-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-emerald-800 transition"
                                    >
                                        <Icon className="h-3.5 w-3.5" />
                                        <span>{item.label}</span>
                                    </a>
                                );
                            })}
                        </div>
                    )}
                    <div className="pt-1">
                        <Link
                            href={dashboardUrl || '/login'}
                            className="inline-flex text-xs font-semibold text-slate-700 hover:text-emerald-700 hover:underline"
                        >
                            {dashboardUrl
                                ? t('landing.footer.open_dashboard')
                                : t('landing.footer.staff_login')}
                        </Link>
                    </div>
                </div>
            </div>

            <div className="border-t border-emerald-100 bg-[#f4faf5]/60">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
                    <p>
                        © {new Date().getFullYear()}{' '}
                        <strong className="text-slate-700">{schoolName}</strong>. {t('auth.rights')}
                    </p>
                    <LegalFooterLinks />
                </div>
            </div>
        </footer>
    );
}
