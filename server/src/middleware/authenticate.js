
import AppError from "../utils/AppError.js";

import {
    verifyAccessToken,
} from "../modules/identity/tokens/access-token.service.js";

import {
    findActiveSessionByIdAndUserId,
} from "../modules/identity/sessions/session.repository.js";

import {
    findUserById,
} from "../modules/identity/users/user.repository.js";

function invalidAccessToken() {
    return new AppError(
        "Authentication is required. Please log in again.",
        401,
        "INVALID_ACCESS_TOKEN"
    );
}

function accountNotActive() {
    return new AppError(
        "Your account is not active.",
        403,
        "ACCOUNT_NOT_ACTIVE"
    );
}

function isValidObjectId(value) {
    return (
        typeof value === "string" &&
        /^[a-f\d]{24}$/i.test(value)
    );
}

function getBearerToken(req) {
    const authorization = req.headers.authorization;

    if (typeof authorization !== "string") {
        return null;
    }

    const match = authorization.match(/^Bearer\s+(\S+)$/i);

    return match ? match[1] : null;
}

export async function authenticate(req, res, next) {
    const token = getBearerToken(req);

    if (!token) {
        throw invalidAccessToken();
    }

    let claims;

    try {
        claims = await verifyAccessToken(token);
    } catch {
        throw invalidAccessToken();
    }

    if (
        !isValidObjectId(claims.sub) ||
        !isValidObjectId(claims.sid)
    ) {
        throw invalidAccessToken();
    }

    const session = await findActiveSessionByIdAndUserId(
        claims.sid,
        claims.sub
    );

    if (!session) {
        throw invalidAccessToken();
    }

    const user = await findUserById(claims.sub);

    if (!user) {
        throw invalidAccessToken();
    }

    if (
        user.status !== "active" ||
        !user.emailVerifiedAt
    ) {
        throw accountNotActive();
    }

    if (user.accountType !== claims.accountType) {
        throw invalidAccessToken();
    }

    req.user = user;

    req.auth = Object.freeze({
        userId: user._id.toString(),
        sessionId: session._id.toString(),
        accountType: user.accountType,
    });

    return next();
}
