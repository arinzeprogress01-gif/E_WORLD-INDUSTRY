import AppError from "../../../utils/AppError.js";

import { verifyPassword } from "./password.service.js";
import { findUserByEmail, updateUserLastLogin } from "../users/user.repository.js";
import { createUserSession } from "../sessions/session.service.js";
import { createAccessToken } from "../tokens/access-token.service.js";

function invalidCredentials() {
    return new AppError(
        "Email or password is incorrect.",
        401,
        "INVALID_CREDENTIALS"
    );
}

export async function loginUser({ email, password }) {
    const user = await findUserByEmail(email, {
        includePassword: true,
    });

    if (!user) {
        throw invalidCredentials();
    }

    const passwordIsValid = await verifyPassword(
        password,
        user.passwordHash
    );

    if (!passwordIsValid) {
        throw invalidCredentials();
    }

    if (user.status !== "active" || !user.emailVerifiedAt) {
        throw new AppError(
            "Your account must be active and your email verified before you can log in.",
            403,
            "ACCOUNT_NOT_ACTIVE"
        );
    }

    const { session, refreshToken } = await createUserSession(user._id);

    const accessToken = await createAccessToken({
        userId: user._id,
        accountType: user.accountType,
        sessionId: session._id,
    });

    await updateUserLastLogin(user._id);

    return {
        user,
        accessToken,
        refreshToken,
    };
}