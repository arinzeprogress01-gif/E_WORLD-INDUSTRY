
function escapeHtml(value) {
    return String(value)
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");
}

export function createVerificationEmail({
    displayName,
    verificationUrl,
}) {
    const safeName = escapeHtml(displayName);
    const safeUrl = escapeHtml(verificationUrl);

    return {
        subject: "Verify your E-WORLD account",

        text: [
            `Hello ${displayName},`,
            "",
            "Welcome to E-WORLD.",
            "Please verify your email address using the link below:",
            "",
            verificationUrl,
            "",
            "This verification link expires in 24 hours.",
            "",
            "If you did not create this account, you can ignore this email.",
        ].join("\n"),

        html: `
            <!DOCTYPE html>
            <html lang="en">
            <head>
                <meta charset="UTF-8">
                <meta name="viewport" content="width=device-width, initial-scale=1.0">
                <title>Verify your E-WORLD account</title>
            </head>
            <body style="margin:0;padding:32px;background:#070910;color:#ffffff;font-family:Arial,sans-serif;">
                <main style="max-width:560px;margin:auto;padding:32px;background:#111827;border-radius:16px;">
                    <h1 style="letter-spacing:3px;">E-WORLD</h1>
                    <h2>Welcome to your world, ${safeName}.</h2>
                    <p>Verify your email address to activate your E-WORLD account.</p>
                    <p style="margin:32px 0;">
                        <a
                            href="${safeUrl}"
                            style="display:inline-block;padding:15px 24px;background:#526bff;color:#ffffff;text-decoration:none;border-radius:8px;font-weight:bold;"
                        >
                            Verify Email Address
                        </a>
                    </p>
                    <p>This verification link expires in 24 hours.</p>
                    <p style="color:#9ca3af;font-size:13px;">
                        If you did not create this account, you can ignore this email.
                    </p>
                </main>
            </body>
            </html>
        `,
    };
}
