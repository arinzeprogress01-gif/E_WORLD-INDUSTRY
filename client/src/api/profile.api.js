
import { apiRequest } from "./api-client.js";

export async function getMyProfile() {
    const response = await apiRequest(
        "/api/profile/me",
        {
            authenticated: true,
        }
    );

    return response.data.profile;
}

export async function updateMyProfile(input) {
    const response = await apiRequest(
        "/api/profile/me",
        {
            method: "PATCH",
            authenticated: true,
            body: input,
        }
    );

    return response.data.profile;
}

export async function completeOnboarding() {
    const response = await apiRequest(
        "/api/profile/onboarding/complete",
        {
            method: "POST",
            authenticated: true,
            body: {},
        }
    );

    return response.data.profile;
}

export async function skipOnboarding() {
    const response = await apiRequest(
        "/api/profile/onboarding/skip",
        {
            method: "POST",
            authenticated: true,
            body: {},
        }
    );

    return response.data.profile;
}
