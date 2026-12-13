
import { rateLimit } from "express-rate-limit";

function createRecoveryRateLimit(limit, message) {
    return rateLimit({
        windowMs: 15 * 60 * 1000,
        limit,
        standardHeaders: "draft-8",
        legacyHeaders: false,

        handler(req, res) {
            return res.status(429).json({
                success: false,
                message,
                error: {
                    code: "TOO_MANY_REQUESTS",
                },
                requestId: req.requestId,
            });
        },
    });
}

export const forgotPasswordRateLimit = createRecoveryRateLimit(
    3,
    "Too many password recovery requests. Please try again later."
);

export const resetPasswordRateLimit = createRecoveryRateLimit(
    5,
    "Too many password reset attempts. Please try again later."
);
