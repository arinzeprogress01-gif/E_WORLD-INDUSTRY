
import AppError from "../utils/AppError.js";
import { config } from "../config/app.config.js";

import { registerUser } from "../modules/identity/users/user.service.js";
import { loginUser } from "../modules/identity/auth/authentication.service.js";
import { refreshUserSession } from "../modules/identity/auth/refresh.service.js";
import {
    revokeRefreshToken,
} from "../modules/identity/sessions/session.service.js";

import {
    verifyUserEmail,
} from "../modules/identity/verification/email-verification.service.js";

import {
    resendUserVerificationEmail,
} from "../modules/identity/verification/resend-verification.service.js";

import {
    requestPasswordReset,
    resetUserPassword,
} from "../modules/identity/password-recovery/password-recovery.service.js";

const REFRESH_COOKIE_NAME = "eworld_refresh";

const RESEND_VERIFICATION_MESSAGE =
    "If an eligible account exists for that email, a verification link will be sent.";

const PASSWORD_RESET_REQUEST_MESSAGE =
    "If an eligible account exists for that email, password reset instructions will be sent.";

const refreshCookieOptions = {
    httpOnly: true,
    secure: config.isProduction,
    sameSite: config.isProduction ? "none" : "lax",
    path: "/api/auth",
    maxAge: config.refreshTokenTtlDays * 24 * 60 * 60 * 1000,
};

const clearRefreshCookieOptions = {
    httpOnly: true,
    secure: config.isProduction,
    sameSite: config.isProduction ? "none" : "lax",
    path: "/api/auth",
};

function getRefreshCookie(req) {
    const cookieHeader = req.headers.cookie;

    if (!cookieHeader) {
        return null;
    }

    const cookie = cookieHeader
        .split(";")
        .map((item) => item.trim())
        .find((item) => item.startsWith(`${REFRESH_COOKIE_NAME}=`));

    return cookie
        ? cookie.slice(REFRESH_COOKIE_NAME.length + 1)
        : null;
}

export async function register(req, res) {
    const user = await registerUser(req.validatedBody);

    return res.status(201).json({
        success: true,
        message: "Your E-WORLD account has been created. Please verify your email.",
        data: {
            user: {
                id: user._id,
                email: user.email,
                username: user.username,
                displayName: user.displayName,
                accountType: user.accountType,
                status: user.status,
                emailVerifiedAt: user.emailVerifiedAt,
                createdAt: user.createdAt,
            },
        },
        requestId: req.requestId,
    });
}

export async function login(req, res) {
    const result = await loginUser(req.validatedBody);

    res.cookie(
        REFRESH_COOKIE_NAME,
        result.refreshToken,
        refreshCookieOptions
    );

    return res.status(200).json({
        success: true,
        message: "Login successful.",
        data: {
            accessToken: result.accessToken,
            tokenType: "Bearer",
            user: {
                id: result.user._id,
                email: result.user.email,
                username: result.user.username,
                displayName: result.user.displayName,
                accountType: result.user.accountType,
                status: result.user.status,
            },
        },
        requestId: req.requestId,
    });
}


export async function refresh(req, res) {
    const refreshToken = getRefreshCookie(req);

    if (!refreshToken) {
        throw new AppError(
            "Refresh token is missing.",
            401,
            "INVALID_REFRESH_TOKEN"
        );
    }

    const result = await refreshUserSession(refreshToken);

    res.cookie(
        REFRESH_COOKIE_NAME,
        result.refreshToken,
        refreshCookieOptions
    );

    return res.status(200).json({
        success: true,
        message: "Access token refreshed.",
        data: {
            accessToken: result.accessToken,
            tokenType: "Bearer",
            user: result.user,
        },
        requestId: req.requestId,
    });
}


export async function logout(req, res) {
    const refreshToken = getRefreshCookie(req);

    if (refreshToken) {
        await revokeRefreshToken(refreshToken);
    }

    res.clearCookie(
        REFRESH_COOKIE_NAME,
        clearRefreshCookieOptions
    );

    return res.status(200).json({
        success: true,
        message: "Logout successful.",
        requestId: req.requestId,
    });
}

export async function verifyEmail(req, res) {
    const user = await verifyUserEmail(req.validatedBody.token);

    return res.status(200).json({
        success: true,
        message: "Your email has been verified. Your E-WORLD account is now active.",
        data: {
            user: {
                id: user._id,
                email: user.email,
                username: user.username,
                displayName: user.displayName,
                accountType: user.accountType,
                status: user.status,
                emailVerifiedAt: user.emailVerifiedAt,
            },
        },
        requestId: req.requestId,
    });
}

export async function resendVerificationEmail(req, res) {
    await resendUserVerificationEmail(req.validatedBody.email);

    return res.status(200).json({
        success: true,
        message: RESEND_VERIFICATION_MESSAGE,
        requestId: req.requestId,
    });
}

export async function forgotPassword(req, res) {
    await requestPasswordReset(req.validatedBody.email);

    return res.status(200).json({
        success: true,
        message: PASSWORD_RESET_REQUEST_MESSAGE,
        requestId: req.requestId,
    });
}

export async function resetPassword(req, res) {
    const successful = await resetUserPassword(req.validatedBody);

    if (!successful) {
        throw new AppError(
            "The password reset link is invalid or has expired.",
            400,
            "INVALID_PASSWORD_RESET_TOKEN"
        );
    }

    res.clearCookie(
        REFRESH_COOKIE_NAME,
        clearRefreshCookieOptions
    );

    return res.status(200).json({
        success: true,
        message: "Your password has been reset successfully. Please log in again.",
        requestId: req.requestId,
    });
}
