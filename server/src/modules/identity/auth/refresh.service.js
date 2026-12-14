
import AppError from "../../../utils/AppError.js";

import { findUserById } from "../users/user.repository.js";
import {
    rotateRefreshToken,
    revokeUserSession,
} from "../sessions/session.service.js";
import { createAccessToken } from "../tokens/access-token.service.js";

export async function refreshUserSession(refreshToken) {
    const replacement = await rotateRefreshToken(refreshToken);

    const user = await findUserById(replacement.session.userId);

    if (
        !user ||
        user.status !== "active" ||
        !user.emailVerifiedAt
    ) {
        await revokeUserSession(replacement.session._id);

        throw new AppError(
            "Your account is not permitted to continue.",
            403,
            "ACCOUNT_NOT_ACTIVE"
        );
    }

    const accessToken = await createAccessToken({
        userId: user._id,
        accountType: user.accountType,
        sessionId: replacement.session._id,
    });

    return {
        accessToken,
        refreshToken: replacement.refreshToken,
        user: {
            id: user._id.toString(),
            email: user.email,
            username: user.username,
            displayName: user.displayName,
            accountType: user.accountType,
            status: user.status,
        },
    };
}
