
import { randomBytes, createHash } from "node:crypto";

import {
    createVerificationToken,
    invalidateUserVerificationTokens,
    consumeVerificationToken,
} from "./email-verification-token.repository.js";

const TOKEN_BYTES = 48;
const TOKEN_TTL_MS = 24 * 60 * 60 * 1000;

function hashToken(token) {
    return createHash("sha256")
        .update(token)
        .digest("hex");
}

function isValidTokenFormat(token) {
    return (
        typeof token === "string" &&
        /^[A-Za-z0-9_-]{64}$/.test(token)
    );
}

export async function createEmailVerificationToken(userId) {
    const now = new Date();
    const token = randomBytes(TOKEN_BYTES).toString("base64url");
    const expiresAt = new Date(now.getTime() + TOKEN_TTL_MS);

    await invalidateUserVerificationTokens(userId, now);

    await createVerificationToken({
        userId,
        tokenHash: hashToken(token),
        expiresAt,
    });

    return {
        token,
        expiresAt,
    };
}

export async function consumeEmailVerificationToken(token) {
    if (!isValidTokenFormat(token)) {
        return null;
    }

    const verificationToken = await consumeVerificationToken(
        hashToken(token)
    );

    if (!verificationToken) {
        return null;
    }

    return {
        userId: verificationToken.userId,
    };
}