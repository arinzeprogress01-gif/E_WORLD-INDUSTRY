import test, { describe, before, after } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import mongoose from "mongoose";
import request from "supertest";

import app from "../src/app.js";
import { config } from "../src/config/app.config.js";
import User from "../src/modules/identity/users/user.model.js";
import Session from "../src/modules/identity/sessions/session.model.js";
import Profile from "../src/modules/identity/profiles/profile.model.js";
import { SocialProfile, SocialPost, SocialFollow, SocialReaction, SocialComment } from "../src/modules/social/social.models.js";
import { SocialBlock, SocialMute, SocialFollowRequest, SocialReport } from "../src/modules/social/social-safety.models.js";
import { SocialMediaAsset } from "../src/modules/social/social-media.models.js";
import { hashPassword } from "../src/modules/identity/auth/password.service.js";
import { connectTestDatabase, disconnectTestDatabase } from "./helpers/testDatabase.js";

const runId = randomUUID().replaceAll("-", "").slice(0, 12);
const createdUserIds = [];
const TEST_PASSWORD = "SecurePassword123";
const CLIENT_ORIGIN = new URL(config.clientUrl).origin;
let passwordHash;
let firstUser;
let secondUser;
let teenUser;
let childUser;
let firstToken;
let secondToken;
let teenToken;
let childToken;

async function createUser(label, ageGroup) {
  const user = await User.create({
    email: `${label}.${runId}@example.com`,
    username: `soc_${runId}_${label}`,
    displayName: `Social ${label}`,
    passwordHash,
    accountType: "personal",
    status: "active",
    emailVerifiedAt: new Date(),
  });
  createdUserIds.push(user._id);
  await Profile.create({ userId: user._id, ageGroup });
  return user;
}

async function getToken(user) {
  const response = await request(app).post("/api/auth/login").send({ email: user.email, password: TEST_PASSWORD });
  assert.equal(response.status, 200);
  return response.body.data.accessToken;
}

function auth(method, endpoint, token) {
  return request(app)[method](endpoint).set("Authorization", `Bearer ${token}`);
}

function trusted(method, endpoint, token) {
  return auth(method, endpoint, token).set("Origin", CLIENT_ORIGIN);
}

describe("E-Socials integration", () => {
  before(async () => {
    await connectTestDatabase();
    await Promise.all([
      User.init(), Session.init(), Profile.init(), SocialProfile.init(),
      SocialPost.init(), SocialFollow.init(), SocialReaction.init(), SocialComment.init(),
      SocialBlock.init(), SocialMute.init(), SocialFollowRequest.init(), SocialReport.init(), SocialMediaAsset.init(),
    ]);
    passwordHash = await hashPassword(TEST_PASSWORD);
    firstUser = await createUser("first", "18+");
    secondUser = await createUser("second", "18+");
    teenUser = await createUser("teen", "13–17");
    childUser = await createUser("child", "Under 13");
    [firstToken, secondToken, teenToken, childToken] = await Promise.all([
      getToken(firstUser), getToken(secondUser), getToken(teenUser), getToken(childUser),
    ]);
  });

  after(async () => {
    if (mongoose.connection.readyState === 1 && createdUserIds.length) {
      const posts = await SocialPost.find({ authorId: { $in: createdUserIds } }).distinct("_id");
      await Promise.all([
        SocialComment.deleteMany({ $or: [{ authorId: { $in: createdUserIds } }, { postId: { $in: posts } }] }),
        SocialBlock.deleteMany({ $or: [{ blockerId: { $in: createdUserIds } }, { blockedId: { $in: createdUserIds } }] }),
        SocialMute.deleteMany({ $or: [{ muterId: { $in: createdUserIds } }, { mutedId: { $in: createdUserIds } }] }),
        SocialFollowRequest.deleteMany({ $or: [{ requesterId: { $in: createdUserIds } }, { recipientId: { $in: createdUserIds } }] }),
        SocialReport.deleteMany({ reporterId: { $in: createdUserIds } }),
        SocialReaction.deleteMany({ $or: [{ userId: { $in: createdUserIds } }, { postId: { $in: posts } }] }),
        SocialFollow.deleteMany({ $or: [{ followerId: { $in: createdUserIds } }, { followingId: { $in: createdUserIds } }] }),
        SocialPost.deleteMany({ authorId: { $in: createdUserIds } }),
        SocialMediaAsset.deleteMany({ ownerId: { $in: createdUserIds } }),
        SocialProfile.deleteMany({ userId: { $in: createdUserIds } }),
        Profile.deleteMany({ userId: { $in: createdUserIds } }),
        Session.deleteMany({ userId: { $in: createdUserIds } }),
        User.deleteMany({ _id: { $in: createdUserIds } }),
      ]);
    }
    await disconnectTestDatabase();
  });

  test("requires an authenticated E-WORLD session", async () => {
    const response = await request(app).get("/api/social/feed");
    assert.equal(response.status, 401);
  });

  test("creates a social profile without changing the identity profile", async () => {
    const response = await auth("get", "/api/social/profile/me", firstToken);
    assert.equal(response.status, 200);
    assert.equal(response.body.data.profile.username, firstUser.username);
    assert.equal(response.body.data.profile.ageGroup, "18+");
    assert.equal(response.body.data.profile.bio, "");
  });

  test("requires a trusted origin for social profile mutations", async () => {
    const response = await auth("patch", "/api/social/profile/me", firstToken).send({ bio: "Hello E-WORLD" });
    assert.equal(response.status, 403);
  });

  test("uses the shared member profile avatar as the E-Socials identity image", async () => {
    const asset = await SocialMediaAsset.create({
      ownerId: firstUser._id, resourceType: "image", publicId: `test-avatar-${runId}`,
      status: "ready", secureUrl: "https://res.cloudinary.com/example/image/upload/test-avatar.jpg", format: "jpg",
    });
    await Profile.updateOne({ userId: firstUser._id }, { $set: { avatarAssetId: asset._id } });
    const response = await auth("get", "/api/social/profile/me", firstToken);
    assert.equal(response.status, 200);
    assert.equal(response.body.data.profile.avatarUrl, asset.secureUrl);
  });

  test("publishes a followers-only post and keeps it out of a non-follower feed", async () => {
    const created = await trusted("post", "/api/social/posts", firstToken).send({ text: "My first E-WORLD social post." });
    assert.equal(created.status, 201);
    assert.equal(created.body.data.post.visibility, "followers");
    const otherFeed = await auth("get", "/api/social/feed", secondToken);
    assert.equal(otherFeed.status, 200);
    assert.equal(otherFeed.body.data.posts.some((post) => post.id === created.body.data.post.id), false);
  });

  test("followers can see posts, react and comment", async () => {
    const follow = await trusted("post", "/api/social/follows", secondToken).send({ userId: firstUser._id.toString() });
    assert.equal(follow.status, 200);
    const feed = await auth("get", "/api/social/feed", secondToken);
    assert.equal(feed.status, 200);
    const post = feed.body.data.posts.find((item) => item.author.username === firstUser.username);
    assert.ok(post);
    const reaction = await trusted("post", `/api/social/posts/${post.id}/reactions`, secondToken).send({ type: "like" });
    assert.equal(reaction.status, 200);
    assert.equal(reaction.body.data.reaction.reacted, true);
    const comment = await trusted("post", `/api/social/posts/${post.id}/comments`, secondToken).send({ text: "Welcome to E-WORLD." });
    assert.equal(comment.status, 201);
    assert.equal(comment.body.data.comment.text, "Welcome to E-WORLD.");
  });

  test("opens a member profile with posts and connection previews", async () => {
    const response = await auth("get", `/api/social/members/${firstUser.username}`, secondToken);
    assert.equal(response.status, 200);
    assert.equal(response.body.data.profile.member.username, firstUser.username);
    assert.equal(response.body.data.profile.canViewPosts, true);
    assert.ok(Array.isArray(response.body.data.profile.posts));
    assert.ok(Array.isArray(response.body.data.profile.followers));
    assert.ok(response.body.data.profile.posts.length >= 1);
  });

  test("search returns ranked member results and a pagination cursor", async () => {
    const response = await auth("get", "/api/social/people?q=ocial", firstToken);
    assert.equal(response.status, 200);
    assert.ok(Array.isArray(response.body.data.people));
    assert.ok(response.body.data.people.some((person) => person.username === secondUser.username));
    assert.ok(Object.hasOwn(response.body.data, "nextCursor"));
  });

  test("rejects self-follow and invalid post content", async () => {
    const selfFollow = await trusted("post", "/api/social/follows", firstToken).send({ userId: firstUser._id.toString() });
    assert.equal(selfFollow.status, 400);
    const invalidPost = await trusted("post", "/api/social/posts", firstToken).send({ text: "" });
    assert.equal(invalidPost.status, 400);
  });

  test("blocks social feed and following for under-13 accounts", async () => {
    const feed = await auth("get", "/api/social/feed", childToken);
    assert.equal(feed.status, 403);
    assert.equal(feed.body.error.code, "SOCIAL_AGE_RESTRICTED");
    const follow = await trusted("post", "/api/social/follows", childToken).send({ userId: firstUser._id.toString() });
    assert.equal(follow.status, 403);
  });

  test("keeps teen posts within the followers audience", async () => {
    const response = await trusted("post", "/api/social/posts", teenToken).send({ text: "A teen post", visibility: "public" });
    assert.equal(response.status, 403);
    assert.equal(response.body.error.code, "SOCIAL_VISIBILITY_RESTRICTED");
  });

  test("updates the social bio separately from the member profile", async () => {
    const response = await trusted("patch", "/api/social/profile/me", firstToken).send({ bio: "Curious about technology and people." });
    assert.equal(response.status, 200);
    assert.equal(response.body.data.profile.bio, "Curious about technology and people.");
  });

  test("blocking removes existing follows and prevents feed discovery", async () => {
    const blocked = await trusted("post", "/api/social/blocks", secondToken).send({ userId: firstUser._id.toString() });
    assert.equal(blocked.status, 200);
    const feed = await auth("get", "/api/social/feed", secondToken);
    assert.equal(feed.status, 200);
    assert.equal(feed.body.data.posts.some((post) => post.author?.username === firstUser.username), false);
    const deniedProfile = await auth("get", `/api/social/members/${firstUser.username}`, secondToken);
    assert.equal(deniedProfile.status, 403);
    const follow = await trusted("post", "/api/social/follows", secondToken).send({ userId: firstUser._id.toString() });
    assert.equal(follow.status, 403);
    const unblocked = await trusted("delete", `/api/social/blocks/${firstUser._id}`, secondToken);
    assert.equal(unblocked.status, 200);
  });

  test("private profiles require approval before a follow is created", async () => {
    const privacy = await trusted("patch", "/api/social/profile/me", secondToken).send({ visibility: "private" });
    assert.equal(privacy.status, 200);
    const privateView = await auth("get", `/api/social/members/${secondUser.username}`, firstToken);
    assert.equal(privateView.status, 200);
    assert.equal(privateView.body.data.profile.isPrivate, true);
    assert.equal(privateView.body.data.profile.canViewPosts, false);
    assert.deepEqual(privateView.body.data.profile.posts, []);
    const requestFollow = await trusted("post", "/api/social/follows", firstToken).send({ userId: secondUser._id.toString() });
    assert.equal(requestFollow.status, 200);
    assert.equal(requestFollow.body.data.requestPending, true);
    const incoming = await auth("get", "/api/social/follow-requests", secondToken);
    assert.equal(incoming.status, 200);
    const pending = incoming.body.data.requests.find((item) => item.requester.id === firstUser._id.toString());
    assert.ok(pending);
    const accepted = await trusted("post", `/api/social/follow-requests/${pending.id}/respond`, secondToken).send({ decision: "accept" });
    assert.equal(accepted.status, 200);
    assert.equal(accepted.body.data.status, "accepted");
    const approvedView = await auth("get", `/api/social/members/${secondUser.username}`, firstToken);
    assert.equal(approvedView.status, 200);
    assert.equal(approvedView.body.data.profile.canViewPosts, true);
    const restorePrivacy = await trusted("patch", "/api/social/profile/me", secondToken).send({ visibility: "public" });
    assert.equal(restorePrivacy.status, 200);
  });

  test("muting removes a member's posts from the viewer feed", async () => {
    const post = await trusted("post", "/api/social/posts", firstToken).send({ text: "Mute filtering test", visibility: "public" });
    assert.equal(post.status, 201);
    const muted = await trusted("post", "/api/social/mutes", secondToken).send({ userId: firstUser._id.toString() });
    assert.equal(muted.status, 200);
    const feed = await auth("get", "/api/social/feed", secondToken);
    assert.equal(feed.status, 200);
    assert.equal(feed.body.data.posts.some((item) => item.id === post.body.data.post.id), false);
    const unmuted = await trusted("delete", `/api/social/mutes/${firstUser._id}`, secondToken);
    assert.equal(unmuted.status, 200);
  });

  test("reports are recorded once without automatically punishing an account", async () => {
    const post = await trusted("post", "/api/social/posts", firstToken).send({ text: "Report workflow test", visibility: "public" });
    assert.equal(post.status, 201);
    const report = await trusted("post", "/api/social/reports", secondToken).send({
      targetType: "post", targetId: post.body.data.post.id, category: "spam", description: "Test report.",
    });
    assert.equal(report.status, 201);
    const selfReport = await trusted("post", "/api/social/reports", firstToken).send({
      targetType: "post", targetId: post.body.data.post.id, category: "spam",
    });
    assert.equal(selfReport.status, 400);
    assert.equal(report.body.data.report.status, "pending");
    const storedReport = await SocialReport.findById(report.body.data.report.id).lean();
    assert.equal(String(storedReport.reportedUserId), String(firstUser._id));
    assert.equal(storedReport.category, "spam");
    assert.equal(storedReport.priority, "low");
    assert.equal(storedReport.auditHistory[0].action, "report_submitted");
    const duplicate = await trusted("post", "/api/social/reports", secondToken).send({
      targetType: "post", targetId: post.body.data.post.id, category: "spam",
    });
    assert.equal(duplicate.status, 409);
    const stillActive = await User.findById(firstUser._id).select("status").lean();
    assert.equal(stillActive.status, "active");
  });

  test("members can delete only their own posts", async () => {
    const post = await trusted("post", "/api/social/posts", firstToken).send({ text: "Delete ownership test", visibility: "public" });
    assert.equal(post.status, 201);
    const denied = await trusted("delete", `/api/social/posts/${post.body.data.post.id}`, secondToken);
    assert.equal(denied.status, 404);
    const deleted = await trusted("delete", `/api/social/posts/${post.body.data.post.id}`, firstToken);
    assert.equal(deleted.status, 200);
    assert.equal(deleted.body.data.deleted, true);
  });

});
