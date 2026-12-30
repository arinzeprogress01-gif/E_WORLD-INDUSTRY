import test from "node:test";
import assert from "node:assert/strict";
import { createConversationSchema, sendMessageSchema } from "../src/modules/chats/chat.validator.js";

const userA = "64b000000000000000000001";
const userB = "64b000000000000000000002";

test("chat conversation input accepts authenticated member IDs and supported kinds", () => {
  assert.equal(createConversationSchema.safeParse({ kind: "direct", participantIds: [userB] }).success, true);
  assert.equal(createConversationSchema.safeParse({ kind: "group", participantIds: [userA, userB], title: "Project room" }).success, true);
});

test("chat messages require text or an approved HTTPS media attachment", () => {
  assert.equal(sendMessageSchema.safeParse({ text: "Hello" }).success, true);
  assert.equal(sendMessageSchema.safeParse({ text: "  " }).success, false);
  assert.equal(sendMessageSchema.safeParse({ text: "", attachments: [{ kind: "image", assetId: "asset-1", url: "http://example.com/image.jpg" }] }).success, false);
  assert.equal(sendMessageSchema.safeParse({ text: "", attachments: [{ kind: "image", assetId: "asset-1", url: "https://res.cloudinary.com/demo/image/upload/image.jpg" }] }).success, true);
});
