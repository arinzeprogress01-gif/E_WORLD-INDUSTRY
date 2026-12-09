
import Session from "./session.model.js";

export function createSession(sessionData) {
    return Session.create(sessionData);
}

export function findSessionByTokenHash(tokenHash) {
    return Session.findOne({
        refreshTokenHash: tokenHash,
    });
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
            new: true,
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
