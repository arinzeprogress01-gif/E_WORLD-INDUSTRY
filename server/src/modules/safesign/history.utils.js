const text = (value, max = 512) => typeof value === "string" ? value.slice(0, max) : "";

export function sanitizeSafeSignInput(action, input = {}) {
  if (!input || typeof input !== "object" || Array.isArray(input)) return {};
  if (action === "transaction_verify") return { network: text(input.network, 40), transactionHash: text(input.transactionHash, 132) };
  if (action === "payment_match") return { network: text(input.network, 40), transactionHash: text(input.transactionHash, 132), expectedAmount: text(String(input.expectedAmount ?? ""), 100), expectedRecipient: text(input.expectedRecipient, 64), expectedAsset: text(input.expectedAsset, 64) };
  if (action === "token_security") return { network: text(input.network, 40), tokenAddress: text(input.tokenAddress, 64) };
  if (action === "wallet_check") return { network: text(input.network, 40), walletAddress: text(input.walletAddress, 64) };
  if (action === "link_scan" && input.analysisId) return { analysisId: text(input.analysisId, 512) };
  if (action === "link_scan") {
    try {
      const url = new URL(text(input.url, 2048));
      if (!["http:", "https:"].includes(url.protocol)) return { url: "[redacted invalid URL]" };
      url.username = ""; url.password = ""; url.search = ""; url.hash = "";
      return { url: url.toString() };
    } catch { return { url: "[redacted invalid URL]" }; }
  }
  if (action === "sign_guard") {
    const tx = input.transaction && typeof input.transaction === "object" ? input.transaction : {};
    const calldata = text(tx.data, 200000);
    return { network: text(input.network, 40), transaction: {
      from: text(tx.from, 64), to: text(tx.to, 64), value: text(String(tx.value ?? "0"), 100),
      chainId: Number.isFinite(Number(tx.chainId)) ? Number(tx.chainId) : null,
      calldataSelector: /^0x[0-9a-fA-F]{8}/.test(calldata) ? calldata.slice(0, 10) : "",
      calldataBytes: calldata.startsWith("0x") ? Math.max(0, Math.floor((calldata.length - 2) / 2)) : 0,
    } };
  }
  return {};
}

export function sanitizeSafeSignResult(action, result = {}) {
  if (!result || typeof result !== "object" || Array.isArray(result)) return {};
  const safe = { ...result };
  if (action === "link_scan" && typeof safe.submittedUrl === "string") {
    try {
      const url = new URL(safe.submittedUrl);
      url.username = ""; url.password = ""; url.search = ""; url.hash = "";
      safe.submittedUrl = url.toString();
    } catch { safe.submittedUrl = "[redacted invalid URL]"; }
  }
  return safe;
}

export function extractSafeSignVerdict(result = {}) {
  const candidates = [result.result, result.verdict, result.riskDecision, result.overallRisk, result.riskLevel, result.decision, result.transactionStatus, result.status, result.decision];
  const value = candidates.find((item) => typeof item === "string" && item.trim());
  return text(value || "Completed", 120);
}
