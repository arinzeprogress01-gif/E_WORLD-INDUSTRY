
import express from "express";

import {
    register,
    login,
    refresh,
    logout,
    verifyEmail,
    resendVerificationEmail,
    forgotPassword,
    resetPassword,
} from "../controllers/auth.controller.js";

import { validateRequest } from "../middleware/validateRequest.js";
import { requireTrustedOrigin } from "../middleware/requireTrustedOrigin.js";

import {
    resendVerificationRateLimit,
} from "../middleware/resend-verification-rate-limit.js";

import {
    forgotPasswordRateLimit,
    resetPasswordRateLimit,
} from "../middleware/password-recovery-rate-limit.js";

import {
    registerUserSchema,
} from "../modules/identity/users/user.validator.js";

import {
    loginSchema,
} from "../modules/identity/auth/login.validator.js";

import {
    verifyEmailSchema,
} from "../modules/identity/verification/email-verification.validator.js";

import {
    resendVerificationSchema,
} from "../modules/identity/verification/resend-verification.validator.js";

import {
    forgotPasswordSchema,
    resetPasswordSchema,
} from "../modules/identity/password-recovery/password-recovery.validator.js";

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

router.post(
    "/forgot-password",
    requireTrustedOrigin,
    forgotPasswordRateLimit,
    validateRequest(forgotPasswordSchema),
    forgotPassword
);

router.post(
    "/reset-password",
    requireTrustedOrigin,
    resetPasswordRateLimit,
    validateRequest(resetPasswordSchema),
    resetPassword
);

export default router;
