
import { config } from "../../../config/app.config.js";

import {
    findEligibleUserForPasswordReset,
    updateUserPassword,
} from "../users/user.repository.js";

import {
    hashPassword,
} from "../auth/password.service.js";

import {
    revokeAllSessions,
} from "../sessions/session.service.js";

import {
    assertEmailDeliveryReady,
    sendEmail,
} from "../notifications/email/email-delivery.service.js";

import {
    createPasswordResetEmail,
} from "../notifications/email/templates/password-reset-email.template.js";

import {
    createPasswordResetTokenForUser,
    consumePasswordResetTokenForUser,
} from "./password-reset-token.service.js";

export async function requestPasswordReset(email) {
    assertEmailDeliveryReady();

    const user = await findEligibleUserForPasswordReset(email);

    if (!user) {
        return;
    }

    const reset = await createPasswordResetTokenForUser(user._id);

    const resetUrl = new URL(
        "/reset-password",
        config.clientOrigins[0] ?? config.clientUrl
    );

    resetUrl.searchParams.set("token", reset.token);

    const message = createPasswordResetEmail({
        displayName: user.displayName,
        resetUrl: resetUrl.toString(),
    });

    await sendEmail({
        to: user.email,
        ...message,
    });
}

export async function resetUserPassword({ token, password }) {
    const userId = await consumePasswordResetTokenForUser(token);

    if (!userId) {
        return false;
    }

    const passwordHash = await hashPassword(password);

    const user = await updateUserPassword(userId, passwordHash);

    if (!user) {
        return false;
    }

    await revokeAllSessions(userId);

    return true;
}
