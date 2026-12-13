
import PasswordResetToken from "./password-reset-token.model.js";

export function createPasswordResetToken(tokenData) {
    return PasswordResetToken.create(tokenData);
}

export function invalidateUserPasswordResetTokens(userId) {
    return PasswordResetToken.updateMany(
        {
            userId,
            consumedAt: null,
        },
        {
            $set: {
                consumedAt: new Date(),
            },
        }
    );
}

export function consumePasswordResetToken(tokenHash, consumedAt = new Date()) {
    return PasswordResetToken.findOneAndUpdate(
        {
            tokenHash,
            consumedAt: null,
            expiresAt: { $gt: consumedAt },
        },
        {
            $set: {
                consumedAt,
            },
        },
        {
            returnDocument: "after",
        }
    );
}