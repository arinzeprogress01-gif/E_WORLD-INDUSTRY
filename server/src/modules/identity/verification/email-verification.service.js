import AppError from "../../../utils/AppError.js";
import { config } from "../../../config/app.config.js";

import {
    consumeEmailVerificationToken,
    createEmailVerificationToken,
} from "./email-verification-token.service.js";

import {
    activateUserEmail,
} from "../users/user.repository.js";

import {
    findUserByEmail,
} from "../users/user.repository.js";

import {
    assertEmailDeliveryReady,
    sendEmail,
} from "../notifications/email/email-delivery.service.js";

import {
    createVerificationEmail,
} from "../notifications/email/templates/verification-email.template.js";

async function sendVerificationEmailForUser(user) {
    const verification = await createEmailVerificationToken(user._id);

    const verificationUrl = new URL(
        "/verify-email",
        config.clientOrigins[0] ?? config.clientUrl
    );

    verificationUrl.searchParams.set(
        "token",
        verification.token
    );

    const email = createVerificationEmail({
        displayName: user.displayName,
        verificationUrl: verificationUrl.toString(),
    });

    await sendEmail({
        to: user.email,
        ...email,
    });
}

export async function resendUserVerificationEmail(email) {
    assertEmailDeliveryReady();

    const user = await findUserByEmail(email);

    if (
        user &&
        user.status === "pending" &&
        !user.emailVerifiedAt
    ) {
        await sendVerificationEmailForUser(user);
    }

    return true;
}

export async function verifyUserEmail(token) {
    const verification = await consumeEmailVerificationToken(token);

    if (!verification) {
        throw new AppError(
            "This verification link is invalid, expired, or has already been used.",
            400,
            "INVALID_VERIFICATION_TOKEN"
        );
    }

    const user = await activateUserEmail(verification.userId);

    if (!user) {
        throw new AppError(
            "This verification link is invalid, expired, or has already been used.",
            400,
            "INVALID_VERIFICATION_TOKEN"
        );
    }

    return user;
}