
import { randomBytes, createHash } from "node:crypto";

import { config } from "../../../config/app.config.js";
import AppError from "../../../utils/AppError.js";

import {
    createSession,
    findSessionByTokenHash,
    rotateSession,
    deleteSession,
    revokeSession,
    revokeAllUserSessions,
} from "./session.repository.js";

function hashRefreshToken(token) {
    return createHash("sha256")
        .update(token)
        .digest("hex");
}

function generateRefreshToken() {
    return randomBytes(64).toString("base64url");
}

function invalidRefreshToken() {
    return new AppError(
        "Refresh token is invalid or expired.",
        401,
        "INVALID_REFRESH_TOKEN"
    );
}

function isValidRefreshTokenFormat(token) {
    return (
        typeof token === "string" &&
        token.length >= 80 &&
        token.length <= 200
    );
}

async function createReplacementSession(userId) {
    const refreshToken = generateRefreshToken();

    const expiresAt = new Date(
        Date.now() +
        config.refreshTokenTtlDays * 24 * 60 * 60 * 1000
    );

    const session = await createSession({
        userId,
        refreshTokenHash: hashRefreshToken(refreshToken),
        expiresAt,
    });

    return { session, refreshToken };
}

export async function createUserSession(userId) {
    return createReplacementSession(userId);
}

export async function validateRefreshToken(refreshToken) {
    if (!isValidRefreshTokenFormat(refreshToken)) {
        throw invalidRefreshToken();
    }

    const session = await findSessionByTokenHash(
        hashRefreshToken(refreshToken)
    );

    if (
        !session ||
        session.revokedAt ||
        session.expiresAt <= new Date()
    ) {
        throw invalidRefreshToken();
    }

    return session;
}

export async function rotateRefreshToken(refreshToken) {
    if (!isValidRefreshTokenFormat(refreshToken)) {
        throw invalidRefreshToken();
    }

    const tokenHash = hashRefreshToken(refreshToken);

    const currentSession = await findSessionByTokenHash(tokenHash);

    if (!currentSession) {
        throw invalidRefreshToken();
    }

    if (currentSession.revokedAt) {
        if (currentSession.replacedBySessionId) {
            await revokeAllUserSessions(currentSession.userId);
        }

        throw invalidRefreshToken();
    }

    const now = new Date();

    if (currentSession.expiresAt <= now) {
        throw invalidRefreshToken();
    }

    const replacement = await createReplacementSession(
        currentSession.userId
    );

    const rotatedSession = await rotateSession({
        sessionId: currentSession._id,
        tokenHash,
        replacementSessionId: replacement.session._id,
        now,
    });

    if (!rotatedSession) {
        await deleteSession(replacement.session._id);

        const latestSession = await findSessionByTokenHash(tokenHash);

        if (latestSession?.replacedBySessionId) {
            await revokeAllUserSessions(currentSession.userId);
        }

        throw invalidRefreshToken();
    }

    return replacement;
}

export async function revokeRefreshToken(refreshToken) {
    if (!isValidRefreshTokenFormat(refreshToken)) {
        return false;
    }

    const session = await findSessionByTokenHash(
        hashRefreshToken(refreshToken)
    );

    if (!session || session.revokedAt) {
        return false;
    }

    const revokedSession = await revokeSession(session._id);

    return Boolean(revokedSession);
}

export async function revokeUserSession(sessionId) {
    return revokeSession(sessionId);
}

export async function revokeAllSessions(userId) {
    return revokeAllUserSessions(userId);
}
