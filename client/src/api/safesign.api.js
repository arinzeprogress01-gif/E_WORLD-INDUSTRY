import { apiRequest } from "./api-client.js";

// Use the configured URL, with the deployed SafeSign scanner as fallback.
const SAFE_SIGN_API_BASE = String(
  import.meta.env.VITE_SAFESIGN_API_URL ||
    "https://eworld-scanner-1-0.onrender.com"
).replace(/\/$/, "");

export function isSafeSignApiConfigured() {
  return Boolean(SAFE_SIGN_API_BASE);
}

async function safeSignRequest(path, { method = "GET", body, signal } = {}) {
  const response = await fetch(`${SAFE_SIGN_API_BASE}${path}`, {
    method,
    headers: body === undefined ? {} : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    mode: "cors",
    credentials: "omit",
    signal,
  });

  const payload = await response.json().catch(() => ({}));

  if (!response.ok || payload?.success === false) {
    const error = new Error(
      payload?.message || `SafeSign request failed (${response.status}).`
    );
    error.status = response.status;
    error.code = payload?.code;
    throw error;
  }

  return payload;
}

export const verifySafeSignTransaction = (input) =>
  safeSignRequest("/api/transactions/verify", {
    method: "POST",
    body: input,
  });

export const matchSafeSignPayment = (input) =>
  safeSignRequest("/api/transactions/match", {
    method: "POST",
    body: input,
  });

export const scanSafeSignToken = (input) =>
  safeSignRequest("/api/transactions/security-check", {
    method: "POST",
    body: input,
  });

export const scanSafeSignLink = (input) =>
  safeSignRequest("/api/links/scan", {
    method: "POST",
    body: input,
  });

export const refreshSafeSignLinkAnalysis = (analysisId) =>
  safeSignRequest(
    `/api/links/analysis?analysisId=${encodeURIComponent(analysisId)}`
  );

export const checkSafeSignWallet = (input) =>
  safeSignRequest("/api/wallet/check", {
    method: "POST",
    body: input,
  });

export const inspectSafeSignTransaction = (input) =>
  safeSignRequest("/api/sign-guard/inspect", {
    method: "POST",
    body: input,
  });

export async function listSafeSignHistory({ limit = 50, action } = {}) {
  const params = new URLSearchParams({ limit: String(limit) });
  if (action) params.set("action", action);

  return (
    await apiRequest(`/api/safesign/history?${params}`, {
      authenticated: true,
    })
  ).data.items;
}

export async function createSafeSignHistory(input) {
  return (
    await apiRequest("/api/safesign/history", {
      method: "POST",
      authenticated: true,
      body: input,
    })
  ).data.item;
}

export async function deleteSafeSignHistory(id) {
  return apiRequest(
    `/api/safesign/history/${encodeURIComponent(id)}`,
    {
      method: "DELETE",
      authenticated: true,
    }
  );
}