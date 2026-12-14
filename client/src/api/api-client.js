
const API_BASE_URL = (
    import.meta.env.VITE_API_BASE_URL ||
    "https://e-world-industry.onrender.com"
).replace(/\/+$/, "");

let accessToken = null;

export function setAccessToken(token) {
    accessToken = token || null;
}

export function getAccessToken() {
    return accessToken;
}

export function clearAccessToken() {
    accessToken = null;
}

export class ApiError extends Error {
    constructor({
        message,
        status = 0,
        code = "API_ERROR",
        requestId = null,
    }) {
        super(message);

        this.name = "ApiError";
        this.status = status;
        this.code = code;
        this.requestId = requestId;
    }
}

export async function apiRequest(
    path,
    {
        method = "GET",
        body,
        authenticated = false,
        signal,
        headers: customHeaders,
    } = {}
) {
    const headers = new Headers(customHeaders || {});

    headers.set("Accept", "application/json");

    if (body !== undefined) {
        headers.set("Content-Type", "application/json");
    }

    if (authenticated) {
        if (!accessToken) {
            throw new ApiError({
                message: "Your session is not authenticated.",
                status: 401,
                code: "MISSING_ACCESS_TOKEN",
            });
        }

        headers.set("Authorization", `Bearer ${accessToken}`);
    }

    const response = await fetch(
        `${API_BASE_URL}${path}`,
        {
            method,
            headers,
            credentials: "include",
            signal,
            body: body === undefined
                ? undefined
                : JSON.stringify(body),
        }
    );

    let result = null;

    if (response.status !== 204) {
        const responseText = await response.text();

        if (responseText) {
            try {
                result = JSON.parse(responseText);
            } catch {
                result = null;
            }
        }
    }

    if (!response.ok) {
        throw new ApiError({
            message:
                result?.error?.message ||
                result?.message ||
                `The request failed with status ${response.status}.`,
            status: response.status,
            code: result?.error?.code || "REQUEST_FAILED",
            requestId: result?.requestId || null,
        });
    }

    if (!result && response.status !== 204) {
        throw new ApiError({
            message: "The server returned an invalid response.",
            status: response.status,
            code: "INVALID_SERVER_RESPONSE",
        });
    }

    return result;
}
