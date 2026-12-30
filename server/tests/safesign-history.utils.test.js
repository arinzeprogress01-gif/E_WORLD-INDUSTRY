import test from "node:test";
import assert from "node:assert/strict";
import { extractSafeSignVerdict, sanitizeSafeSignInput, sanitizeSafeSignResult } from "../src/modules/safesign/history.utils.js";

test("SafeSign link history removes credentials, query parameters and fragments", () => {
  const result = sanitizeSafeSignInput("link_scan", { url: "https://user:pass@example.com/path?token=secret#fragment" });
  assert.equal(result.url, "https://example.com/path");
  assert.equal(JSON.stringify(result).includes("secret"), false);
  assert.equal(JSON.stringify(result).includes("pass"), false);
});

test("SafeSign Sign Guard history stores calldata metadata but not raw calldata", () => {
  const result = sanitizeSafeSignInput("sign_guard", { network: "base", transaction: { from: "0xabc", to: "0xdef", data: "0x095ea7b300000000deadbeef", value: "0", chainId: 8453 } });
  assert.equal(result.transaction.calldataSelector, "0x095ea7b3");
  assert.equal(result.transaction.calldataBytes, 12);
  assert.equal("data" in result.transaction, false);
});

test("SafeSign history extracts the most useful available verdict", () => {
  assert.equal(extractSafeSignVerdict({ riskDecision: "DO_NOT_SIGN", status: "ok" }), "DO_NOT_SIGN");
  assert.equal(extractSafeSignVerdict({ transactionStatus: "PENDING" }), "PENDING");
});

test("SafeSign URL scan result history redacts query strings and fragments", () => {
  const result = sanitizeSafeSignResult("link_scan", { submittedUrl: "https://example.com/scan?session=private#details", analysisId: "abc123" });
  assert.equal(result.submittedUrl, "https://example.com/scan");
  assert.equal(JSON.stringify(result).includes("private"), false);
});
