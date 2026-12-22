import { Check, Circle, ShieldAlert, ShieldCheck } from 'lucide-react';
import { usePreferences } from '../../contexts/PreferencesContext';

export function evaluatePasswordStrength(password = '') {
    const rules = [
        {
            key: 'length',
            labelKey: 'auth.strength.rule_length',
            label: 'At least 8 characters',
            met: password.length >= 8,
        },
        {
            key: 'upper',
            labelKey: 'auth.strength.rule_upper',
            label: 'At least 1 uppercase letter (A–Z)',
            met: /[A-Z]/.test(password),
        },
        {
            key: 'lower',
            labelKey: 'auth.strength.rule_lower',
            label: 'At least 1 lowercase letter (a–z)',
            met: /[a-z]/.test(password),
        },
        {
            key: 'number',
            labelKey: 'auth.strength.rule_number',
            label: 'At least 1 number (0–9)',
            met: /[0-9]/.test(password),
        },
        {
            key: 'symbol',
            labelKey: 'auth.strength.rule_symbol',
            label: 'At least 1 special character (!@#$%^&*)',
            met: /[^A-Za-z0-9]/.test(password),
        },
    ];

    const metCount = rules.filter((r) => r.met).length;
    const isStrong = metCount === rules.length;

    let level = {
        labelKey: 'auth.strength.enter',
        label: 'Enter a password',
        bars: 0,
        barColor: 'bg-slate-200',
        badgeClass: 'bg-slate-100 text-slate-600',
    };

    if (password.length > 0) {
        if (metCount <= 2) {
            level = {
                labelKey: 'auth.strength.weak',
                label: 'Weak Password',
                bars: 1,
                barColor: 'bg-rose-500',
                badgeClass: 'bg-rose-100 text-rose-700',
            };
        } else if (metCount === 3) {
            level = {
                labelKey: 'auth.strength.fair',
                label: 'Fair Password',
                bars: 2,
                barColor: 'bg-amber-500',
                badgeClass: 'bg-amber-100 text-amber-800',
            };
        } else if (metCount === 4) {
            level = {
                labelKey: 'auth.strength.good',
                label: 'Good (Almost Strong)',
                bars: 3,
                barColor: 'bg-blue-500',
                badgeClass: 'bg-blue-100 text-blue-800',
            };
        } else {
            level = {
                labelKey: 'auth.strength.strong',
                label: 'Strong Password',
                bars: 4,
                barColor: 'bg-emerald-600',
                badgeClass: 'bg-emerald-100 text-emerald-800',
            };
        }
    }

    return { rules, metCount, isStrong, level };
}

export default function PasswordStrengthIndicator({ password = '', confirmation = null }) {
    const { t } = usePreferences();
    const { rules, isStrong, level } = evaluatePasswordStrength(password);
    const showMatch = confirmation !== null && confirmation.length > 0;
    const passwordsMatch = showMatch && password === confirmation;

    return (
        <div className="rounded-xl border border-emerald-100 bg-[#f4faf5]/70 p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                    {isStrong ? (
                        <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                    ) : (
                        <ShieldAlert className="h-3.5 w-3.5 text-amber-600" />
                    )}
                    {t('auth.strength.title')}
                </span>
                <span
                    className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${level.badgeClass}`}
                >
                    {t(level.labelKey)}
                </span>
            </div>

            <div className="grid grid-cols-4 gap-1.5" aria-hidden="true">
                {[1, 2, 3, 4].map((step) => (
                    <div
                        key={step}
                        className={`h-1.5 rounded-full transition-colors ${
                            step <= level.bars ? level.barColor : 'bg-slate-200'
                        }`}
                    />
                ))}
            </div>

            <ul className="space-y-1 pt-0.5">
                {rules.map((rule) => (
                    <li
                        key={rule.key}
                        className={`flex items-center gap-2 text-[11px] font-medium ${
                            rule.met ? 'text-emerald-700' : 'text-slate-500'
                        }`}
                    >
                        {rule.met ? (
                            <Check className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                        ) : (
                            <Circle className="h-3 w-3 text-slate-300 shrink-0" />
                        )}
                        <span>{t(rule.labelKey)}</span>
                    </li>
                ))}
            </ul>

            {showMatch && (
                <div
                    className={`pt-2 border-t border-emerald-100 text-[11px] font-semibold ${
                        passwordsMatch ? 'text-emerald-700' : 'text-rose-600'
                    }`}
                >
                    {passwordsMatch ? t('auth.strength.match') : t('auth.strength.mismatch')}
                </div>
            )}
        </div>
    );
}
