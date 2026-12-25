<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="color-scheme" content="light">
    <meta name="supported-color-schemes" content="light">
    <title>Reset Your StockSync Password</title>
</head>
<body style="margin:0; padding:0; background-color:#f4faf5; font-family:-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color:#0f172a; -webkit-font-smoothing:antialiased;">
    <div style="display:none; max-height:0; overflow:hidden; opacity:0; mso-hide:all;">
        Reset your {{ $schoolName }} StockSync account password. This link expires in {{ $ttlMinutes }} minutes.
    </div>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#f4faf5; width:100%; margin:0; padding:32px 16px;">
        <tr>
            <td align="center">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px; background-color:#ffffff; border:1px solid #d1fae5; border-radius:16px; overflow:hidden; box-shadow:0 10px 25px -5px rgba(6, 78, 59, 0.08);">
                    {{-- Top Emerald Accent Strip --}}
                    <tr>
                        <td style="height:4px; background-color:#059669; font-size:0; line-height:0;">&nbsp;</td>
                    </tr>

                    {{-- Header (Matches verify-email.blade.php & AuthLayout.jsx) --}}
                    <tr>
                        <td style="padding:20px 28px; background-color:#f4faf5; border-bottom:1px solid #d1fae5;">
                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                                <tr>
                                    <td valign="middle">
                                        <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                                            <tr>
                                                <td valign="middle" style="padding-right:12px;">
                                                    @if(! empty($schoolLogoPath) && is_file($schoolLogoPath) && isset($message))
                                                        <img src="{{ $message->embed($schoolLogoPath) }}"
                                                             alt="{{ $schoolName }}"
                                                             width="42"
                                                             height="42"
                                                             style="display:block; width:42px; height:42px; border-radius:12px; object-fit:cover; border:1px solid #a7f3d0; background-color:#ffffff;">
                                                    @elseif(! empty($schoolLogoUrl))
                                                        <img src="{{ $schoolLogoUrl }}"
                                                             alt="{{ $schoolName }}"
                                                             width="42"
                                                             height="42"
                                                             style="display:block; width:42px; height:42px; border-radius:12px; object-fit:cover; border:1px solid #a7f3d0; background-color:#ffffff;">
                                                    @else
                                                        <div style="width:42px; height:42px; line-height:42px; text-align:center; border-radius:12px; background-color:#059669; color:#ffffff; font-size:15px; font-weight:800; letter-spacing:0.5px;">
                                                            SS
                                                        </div>
                                                    @endif
                                                </td>
                                                <td valign="middle">
                                                    <div style="font-size:19px; font-weight:800; letter-spacing:-0.3px; color:#0f172a; line-height:1.15;">
                                                        Stock<span style="color:#059669;">Sync</span>
                                                    </div>
                                                    <div style="font-size:12px; color:#64748b; margin-top:2px;">
                                                        {{ $schoolName }}
                                                    </div>
                                                </td>
                                            </tr>
                                        </table>
                                    </td>
                                    <td align="right" valign="middle">
                                        <span style="display:inline-block; padding:5px 11px; border-radius:9999px; background-color:#d1fae5; border:1px solid #a7f3d0; color:#065f46; font-size:11px; font-weight:700; letter-spacing:0.3px; white-space:nowrap;">
                                            PASSWORD RESET
                                        </span>
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>

                    {{-- Main Body --}}
                    <tr>
                        <td style="padding:28px 28px 24px 28px;">
                            <h1 style="margin:0 0 10px 0; font-size:20px; font-weight:700; color:#0f172a; line-height:1.3;">
                                Reset your password
                            </h1>

                            <p style="margin:0 0 14px 0; font-size:14px; line-height:1.65; color:#334155;">
                                Hello <strong style="color:#0f172a;">{{ $recipientName }}</strong>,
                            </p>

                            <p style="margin:0 0 18px 0; font-size:14px; line-height:1.65; color:#475569;">
                                We received a password reset request for your <strong style="color:#0f172a;">StockSync</strong> account associated with
                                <strong style="color:#047857;">{{ $recipientEmail }}</strong>. Click the button below to choose a new password.
                            </p>

                            {{-- Account Context Card --}}
                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 22px 0; background-color:#f8fafc; border:1px solid #e2e8f0; border-radius:12px;">
                                <tr>
                                    <td style="padding:12px 16px;">
                                        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                                            <tr>
                                                <td style="font-size:11px; font-weight:700; text-transform:uppercase; letter-spacing:0.4px; color:#64748b; padding-bottom:4px;">
                                                    Account Role
                                                </td>
                                                <td align="right" style="font-size:11px; font-weight:700; text-transform:uppercase; letter-spacing:0.4px; color:#64748b; padding-bottom:4px;">
                                                    Link Validity
                                                </td>
                                            </tr>
                                            <tr>
                                                <td style="font-size:13px; font-weight:700; color:#0f172a;">
                                                    {{ $roleLabel }}
                                                </td>
                                                <td align="right" style="font-size:13px; font-weight:700; color:#047857;">
                                                    {{ $ttlMinutes }} Minutes · Single-Use
                                                </td>
                                            </tr>
                                        </table>
                                    </td>
                                </tr>
                            </table>

                            {{-- Primary CTA Button --}}
                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 22px 0;">
                                <tr>
                                    <td align="center">
                                        <a href="{{ $url }}" target="_blank" rel="noopener noreferrer"
                                           style="display:inline-block; padding:13px 28px; background-color:#059669; color:#ffffff; font-size:14px; font-weight:700; text-decoration:none; border-radius:12px; border:1px solid #047857; letter-spacing:0.2px;">
                                            Reset Password
                                        </a>
                                    </td>
                                </tr>
                            </table>

                            {{-- Password Policy Hint --}}
                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 16px 0; background-color:#ecfdf5; border:1px solid #a7f3d0; border-radius:12px;">
                                <tr>
                                    <td style="padding:12px 16px; font-size:12px; line-height:1.6; color:#065f46;">
                                        <strong style="color:#064e3b;">Password Requirements:</strong>
                                        Use at least <strong>8 characters</strong> combining an uppercase letter, a lowercase letter, a number, and a special character.
                                    </td>
                                </tr>
                            </table>

                            {{-- Security Notice Box --}}
                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 22px 0; background-color:#fffbeb; border:1px solid #fde68a; border-radius:12px;">
                                <tr>
                                    <td style="padding:12px 16px; font-size:12px; line-height:1.6; color:#92400e;">
                                        <strong style="color:#78350f;">Security Notice:</strong>
                                        This password reset link is valid for <strong>{{ $ttlMinutes }} minutes</strong> and can only be used <strong>once</strong>. Requesting a newer reset email automatically invalidates previous links.
                                    </td>
                                </tr>
                            </table>

                            <p style="margin:0 0 18px 0; font-size:13px; line-height:1.6; color:#64748b;">
                                If you did not request a password reset, you can safely ignore this email—your current password will remain unchanged. If you suspect unauthorized access, notify your System Administrator immediately.
                            </p>

                            {{-- Fallback Raw Link --}}
                            <div style="padding-top:16px; border-top:1px solid #e2e8f0;">
                                <p style="margin:0 0 8px 0; font-size:11px; color:#64748b; line-height:1.5;">
                                    Having trouble clicking the button? Copy and paste the URL below into your web browser:
                                </p>
                                <div style="padding:10px 12px; background-color:#f8fafc; border:1px solid #e2e8f0; border-radius:10px; font-family:ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-size:11px; line-height:1.5; color:#047857; word-break:break-all;">
                                    <a href="{{ $url }}" target="_blank" rel="noopener noreferrer" style="color:#047857; text-decoration:none;">{{ $url }}</a>
                                </div>
                            </div>
                        </td>
                    </tr>

                    {{-- Footer --}}
                    <tr>
                        <td style="padding:16px 28px; background-color:#f8fafc; border-top:1px solid #e2e8f0; text-align:center;">
                            <p style="margin:0; font-size:11px; color:#64748b; line-height:1.6;">
                                &copy; {{ date('Y') }} <strong style="color:#334155;">{{ $schoolName }}</strong> &middot; StockSync Inventory &amp; POS
                            </p>
                            @if(! empty($schoolAddress) || ! empty($schoolEmail))
                                <p style="margin:4px 0 0 0; font-size:11px; color:#94a3b8; line-height:1.5;">
                                    {{ implode(' · ', array_filter([$schoolAddress, $schoolEmail])) }}
                                </p>
                            @endif
                            <p style="margin:6px 0 0 0; font-size:10px; color:#94a3b8;">
                                This is an automated security message. Please do not reply directly to this email.
                            </p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
