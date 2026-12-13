
function escapeHtml(value) {
    return String(value)
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");
}

export function createPasswordResetEmail({
    displayName,
    resetUrl,
}) {
    const safeName = escapeHtml(displayName);
    const safeUrl = escapeHtml(resetUrl);

    return {
        subject: "Reset your E-WORLD password",

        text: [
            `Hello ${displayName},`,
            "",
            "We received a request to reset your E-WORLD password.",
            "Use the link below to choose a new password:",
            "",
            resetUrl,
            "",
            "This password-reset link expires in 1 hour and can only be used once.",
            "",
            "If you did not request this reset, you can ignore this email.",
        ].join("\n"),

        html: `
            <!DOCTYPE html>
            <html lang="en">
            <head>
                <meta charset="UTF-8">
                <meta name="viewport" content="width=device-width, initial-scale=1.0">
                <title>Reset your E-WORLD password</title>
            </head>
            <body style="margin:0;padding:32px;background:#070910;color:#ffffff;font-family:Arial,sans-serif;">
                <main style="max-width:560px;margin:auto;padding:32px;background:#111827;border-radius:16px;">
                    <h1 style="letter-spacing:3px;">E-WORLD</h1>
                    <h2>Hello ${safeName},</h2>
                    <p>We received a request to reset your E-WORLD password.</p>
                    <p style="margin:32px 0;">
                        <a
                            href="${safeUrl}"
                            style="display:inline-block;padding:15px 24px;background:#526bff;color:#ffffff;text-decoration:none;border-radius:8px;font-weight:bold;"
                        >
                            Reset Password
                        </a>
                    </p>
                    <p>This link expires in 1 hour and can only be used once.</p>
                    <p style="color:#9ca3af;font-size:13px;">
                        If you did not request this reset, you can ignore this email.
                    </p>
                </main>
            </body>
            </html>
        `,
    };
}
