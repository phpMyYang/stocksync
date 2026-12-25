StockSync — {{ $schoolName }}
Reset Your Password
========================================

Hello {{ $recipientName }},

We received a password reset request for your StockSync account ({{ $recipientEmail }}). Open the link below to set a new password:

{{ $url }}

Account Role: {{ $roleLabel }}
Validity: Single-use link (expires in {{ $ttlMinutes }} minutes)

Password Requirements:
Use at least 8 characters with uppercase, lowercase, a number, and a special character.

Security Notice:
This link can only be used once and expires in {{ $ttlMinutes }} minutes. Requesting a newer reset email automatically invalidates previous links.

If you did not request a password reset, you may safely ignore this email—your current password will remain unchanged.

© {{ date('Y') }} {{ $schoolName }} · StockSync
