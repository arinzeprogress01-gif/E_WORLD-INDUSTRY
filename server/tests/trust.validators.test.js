import test from "node:test";
import assert from "node:assert/strict";
import { submitTrustClaimSchema, issueTrustRecordSchema, reviewTrustClaimSchema } from "../src/modules/trust/trust.validator.js";

test("members can submit evidence-backed claims that remain pending", () => {
  assert.equal(submitTrustClaimSchema.safeParse({ recordType: "qualification", title: "Electrical engineering degree", claims: { institution: "Example University" }, evidence: ["https://example.org/record"] }).success, true);
});

test("only explicit supported decisions can be submitted to the issuer review endpoint", () => {
  assert.equal(reviewTrustClaimSchema.safeParse({ decision: "verified", issuerReference: "REG-001" }).success, true);
  assert.equal(reviewTrustClaimSchema.safeParse({ decision: "approved" }).success, false);
  assert.equal(issueTrustRecordSchema.safeParse({ subjectId: "64b000000000000000000001", recordType: "business", title: "Registered business" }).success, true);
});
