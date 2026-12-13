
import {
    createHash,
    randomBytes,
} from "node:crypto";

import {
    createPasswordResetToken,
    invalidateUserPasswordResetTokens,
    consumePasswordResetToken,
} from "./password-reset-token.repository.js";

const PASSWORD_RESET_TOKEN_TTL_MS = 60 * 60 * 1000;

function hashToken(token) {
    return createHash("sha256")
        .update(token)
        .digest("hex");
}

export async function createPasswordResetTokenForUser(userId) {
    await invalidateUserPasswordResetTokens(userId);

    const token = randomBytes(48).toString("base64url");
    const tokenHash = hashToken(token);

    const expiresAt = new Date(
        Date.now() + PASSWORD_RESET_TOKEN_TTL_MS
    );

    await createPasswordResetToken({
        userId,
        tokenHash,
        expiresAt,
    });

    return {
        token,
        expiresAt,
    };
}

export async function consumePasswordResetTokenForUser(token) {
    if (
        typeof token !== "string" ||
        !/^[A-Za-z0-9_-]{64}$/.test(token)
    ) {
        return null;
    }

    const tokenHash = hashToken(token);

    const record = await consumePasswordResetToken(tokenHash);

    return record?.userId ?? null;
}