import test from "node:test";
import assert from "node:assert/strict";
import { normalizeVideoDuration } from "../src/modules/social/social-media-duration.js";

test("accepts an 18-second video reported by the provider", () => {
  assert.equal(normalizeVideoDuration(18, 18), 18);
});

test("uses the direct upload duration when provider metadata omits duration", () => {
  assert.equal(normalizeVideoDuration(undefined, 18), 18);
});

test("normalizes a millisecond duration only when corroborated by the upload response", () => {
  assert.equal(normalizeVideoDuration(18000, 18), 18);
});

test("does not turn a genuine 181-second video into a short video", () => {
  assert.equal(normalizeVideoDuration(181, 181), 181);
});

test("returns null when neither source supplies a usable duration", () => {
  assert.equal(normalizeVideoDuration(undefined, undefined), null);
});
