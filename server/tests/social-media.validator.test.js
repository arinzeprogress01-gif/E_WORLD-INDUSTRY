import test from "node:test";
import assert from "node:assert/strict";
import {
  mediaSignatureSchema, mediaCompleteSchema, creatorProfileUpdateSchema,
  createVideoSchema, updateVideoSchema, videoCommentSchema, videoReactionSchema,
} from "../src/modules/social/social-media.validator.js";

test("media signature accepts only supported media resource types", () => {
  assert.equal(mediaSignatureSchema.safeParse({ resourceType: "image" }).success, true);
  assert.equal(mediaSignatureSchema.safeParse({ resourceType: "video" }).success, true);
  assert.equal(mediaSignatureSchema.safeParse({ resourceType: "raw" }).success, false);
  assert.equal(mediaSignatureSchema.safeParse({ resourceType: "video", folder: "unsafe" }).success, false);
});

test("media completion requires a positive integer provider version", () => {
  assert.equal(mediaCompleteSchema.safeParse({ version: 123 }).success, true);
  assert.equal(mediaCompleteSchema.safeParse({ version: 0 }).success, false);
  assert.equal(mediaCompleteSchema.safeParse({ version: "123" }).success, false);
});

test("creator profile validates safe website URLs and bounded profile fields", () => {
  assert.equal(creatorProfileUpdateSchema.safeParse({ headline: "Documentary filmmaker", website: "https://example.com" }).success, true);
  assert.equal(creatorProfileUpdateSchema.safeParse({ website: "http://example.com" }).success, false);
  assert.equal(creatorProfileUpdateSchema.safeParse({ headline: "x".repeat(101) }).success, false);
  assert.equal(creatorProfileUpdateSchema.safeParse({ unknownField: true }).success, false);
});

test("short-video publishing validates asset reference, caption and audience", () => {
  const valid = { mediaAssetId: "507f1f77bcf86cd799439011", caption: "A new story", visibility: "followers" };
  assert.equal(createVideoSchema.safeParse(valid).success, true);
  assert.equal(createVideoSchema.parse(valid).videoType, "video");
  assert.equal(createVideoSchema.safeParse({ ...valid, videoType: "short" }).success, true);
  assert.equal(createVideoSchema.safeParse({ ...valid, videoType: "podcast" }).success, false);
  assert.equal(createVideoSchema.safeParse({ ...valid, mediaAssetId: "not-an-id" }).success, false);
  assert.equal(createVideoSchema.safeParse({ ...valid, visibility: "everyone" }).success, false);
  assert.equal(createVideoSchema.safeParse({ ...valid, caption: "x".repeat(1801) }).success, false);
  assert.equal(createVideoSchema.safeParse({ ...valid, trimStart: 8, trimEnd: 7 }).success, false);
  assert.equal(createVideoSchema.safeParse({ ...valid, trimStart: 2, trimEnd: 12 }).success, true);
  assert.equal(updateVideoSchema.safeParse({ caption: "Updated caption", trimStart: 1, trimEnd: 9, videoType: "short" }).success, true);
  assert.equal(updateVideoSchema.safeParse({ videoType: "reel" }).success, false);
  assert.equal(updateVideoSchema.safeParse({ trimStart: 8, trimEnd: 3 }).success, false);
});

test("video comments and reactions accept only supported values", () => {
  assert.equal(videoCommentSchema.safeParse({ text: "Great work" }).success, true);
  assert.equal(videoCommentSchema.safeParse({ text: " " }).success, false);
  assert.equal(videoReactionSchema.safeParse({ type: "love" }).success, true);
  assert.equal(videoReactionSchema.safeParse({ type: "angry" }).success, false);
});
