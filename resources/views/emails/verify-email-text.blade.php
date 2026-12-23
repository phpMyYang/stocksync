StockSync — {{ $schoolName }}
Verify Your Email Address
========================================

Hello {{ $recipientName }},

To keep your StockSync account secure, please verify your email address ({{ $recipientEmail }}) by opening the link below:

{{ $url }}

Account Role: {{ $roleLabel }}
Validity: Single-use link (expires in {{ $ttlMinutes }} minutes)

Security Notice:
This link can only be used once and expires in {{ $ttlMinutes }} minutes. If a newer verification email is sent, previous links become invalid immediately.

If you did not expect this email, you may safely ignore it or contact your System Administrator.

© {{ date('Y') }} {{ $schoolName }} · StockSync
