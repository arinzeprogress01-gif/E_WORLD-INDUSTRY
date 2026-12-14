
import Session from "./session.model.js";

export function createSession(sessionData) {
    return Session.create(sessionData);
}

export function findSessionByTokenHash(tokenHash) {
    return Session.findOne({
        refreshTokenHash: tokenHash,
    });
}

export function findActiveSessionByIdAndUserId(
    sessionId,
    userId,
    now = new Date()
) {
    return Session.findOne({
        _id: sessionId,
        userId,
        revokedAt: null,
        expiresAt: { $gt: now },
    });
}

export function rotateSession({
    sessionId,
    tokenHash,
    replacementSessionId,
    now,
}) {
    return Session.findOneAndUpdate(
        {
            _id: sessionId,
            refreshTokenHash: tokenHash,
            revokedAt: null,
            expiresAt: { $gt: now },
        },
        {
            $set: {
                revokedAt: now,
                replacedBySessionId: replacementSessionId,
                lastUsedAt: now,
            },
        },
        {
            returnDocument: "after",
        }
    );
}

export function deleteSession(sessionId) {
    return Session.deleteOne({ _id: sessionId });
}

export function revokeSession(sessionId, revokedAt = new Date()) {
    return Session.findOneAndUpdate(
        {
            _id: sessionId,
            revokedAt: null,
        },
        {
            $set: { revokedAt },
        },
        {
            returnDocument: "after",
        }
    );
}

export function revokeAllUserSessions(userId, revokedAt = new Date()) {
    return Session.updateMany(
        {
            userId,
            revokedAt: null,
        },
        {
            $set: { revokedAt },
        }
    );
}
