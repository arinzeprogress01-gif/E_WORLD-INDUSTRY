
import express from "express";

import {
    register,
    login,
    refresh,
    logout,
    verifyEmail,
    resendVerificationEmail,
} from "../controllers/auth.controller.js";

import { validateRequest } from "../middleware/validateRequest.js";
import { requireTrustedOrigin } from "../middleware/requireTrustedOrigin.js";
import { resendVerificationRateLimit } from "../middleware/resend-verification-rate-limit.js";

import { registerUserSchema } from "../modules/identity/users/user.validator.js";
import { loginSchema } from "../modules/identity/auth/login.validator.js";
import { verifyEmailSchema } from "../modules/identity/verification/email-verification.validator.js";
import { resendVerificationSchema } from "../modules/identity/verification/resend-verification.validator.js";

const router = express.Router();

router.post(
    "/register",
    validateRequest(registerUserSchema),
    register
);

router.post(
    "/login",
    validateRequest(loginSchema),
    login
);

router.post(
    "/refresh",
    requireTrustedOrigin,
    refresh
);

router.post(
    "/logout",
    requireTrustedOrigin,
    logout
);

router.post(
    "/verify-email",
    requireTrustedOrigin,
    validateRequest(verifyEmailSchema),
    verifyEmail
);

router.post(
    "/resend-verification",
    requireTrustedOrigin,
    resendVerificationRateLimit,
    validateRequest(resendVerificationSchema),
    resendVerificationEmail
);

export default router;