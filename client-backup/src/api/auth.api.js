
import { apiRequest } from "./api-client.js";

export async function registerAccount(input) {
    const response = await apiRequest(
        "/api/auth/register",
        {
            method: "POST",
            body: input,
        }
    );

    return response.data;
}

export async function loginAccount(input) {
    const response = await apiRequest(
        "/api/auth/login",
        {
            method: "POST",
            body: input,
        }
    );

    return response.data;
}

export async function refreshSession() {
    const response = await apiRequest(
        "/api/auth/refresh",
        {
            method: "POST",
            body: {},
        }
    );

    return response.data;
}

export async function logoutAccount() {
    return apiRequest(
        "/api/auth/logout",
        {
            method: "POST",
            body: {},
        }
    );
}

export async function verifyEmail(token) {
    const response = await apiRequest(
        "/api/auth/verify-email",
        {
            method: "POST",
            body: { token },
        }
    );

    return response.data;
}

export async function resendVerificationEmail(email) {
    return apiRequest(
        "/api/auth/resend-verification",
        {
            method: "POST",
            body: { email },
        }
    );
}

export async function requestPasswordReset(email) {
    return apiRequest(
        "/api/auth/forgot-password",
        {
            method: "POST",
            body: { email },
        }
    );
}

export async function resetPassword(input) {
    return apiRequest(
        "/api/auth/reset-password",
        {
            method: "POST",
            body: input,
        }
    );
}
