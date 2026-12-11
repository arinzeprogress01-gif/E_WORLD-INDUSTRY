import { rateLimit } from "express-rate-limit";

export const resendVerificationRateLimit = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 3,
    standardHeaders: "draft-8",
    legacyHeaders: false,

    handler(req, res) {
        return res.status(429).json({
            success: false,
            message: "Too many verification requests. Please try again later.",
            error: {
                code: "TOO_MANY_REQUESTS",
            },
            requestId: req.requestId,
        });
    },
});