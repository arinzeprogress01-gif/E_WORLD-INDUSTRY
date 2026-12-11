import { config } from "../../../config/app.config.js";

import {
    findUserByEmail,
} from "../users/user.repository.js";

import {
    createEmailVerificationToken,
} from "./email-verification-token.service.js";

import {
    assertEmailDeliveryReady,
    sendEmail,
} from "../notifications/email/email-delivery.service.js";

import {
    createVerificationEmail,
} from "../notifications/email/templates/verification-email.template.js";

export async function resendUserVerificationEmail(email) {
    assertEmailDeliveryReady();

    const user = await findUserByEmail(email);

    if (
        !user ||
        user.status !== "pending" ||
        user.emailVerifiedAt
    ) {
        return;
    }

    const verification = await createEmailVerificationToken(user._id);

    const verificationUrl = new URL(
        "/verify-email",
        config.clientOrigins[0] ?? config.clientUrl
    );

    verificationUrl.searchParams.set(
        "token",
        verification.token
    );

    const message = createVerificationEmail({
        displayName: user.displayName,
        verificationUrl: verificationUrl.toString(),
    });

    await sendEmail({
        to: user.email,
        ...message,
    });
}