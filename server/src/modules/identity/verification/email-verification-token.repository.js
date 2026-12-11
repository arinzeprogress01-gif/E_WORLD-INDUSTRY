
import EmailVerificationToken from "./email-verification-token.model.js";

export function createVerificationToken(tokenData) {
    return EmailVerificationToken.create(tokenData);
}

export function invalidateUserVerificationTokens(userId, now = new Date()) {
    return EmailVerificationToken.updateMany(
        {
            userId,
            consumedAt: null,
        },
        {
            $set: {
                consumedAt: now,
            },
        }
    );
}

export function consumeVerificationToken(tokenHash, now = new Date()) {
    return EmailVerificationToken.findOneAndUpdate(
        {
            tokenHash,
            consumedAt: null,
            expiresAt: { $gt: now },
        },
        {
            $set: {
                consumedAt: now,
            },
        },
        {
            returnDocument: "after",
        }
    ).select("+tokenHash");
}