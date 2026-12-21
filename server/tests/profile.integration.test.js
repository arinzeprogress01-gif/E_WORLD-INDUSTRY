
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

import { hashPassword } from "../src/modules/identity/auth/password.service.js";

import {
    connectTestDatabase,
    disconnectTestDatabase,
} from "./helpers/testDatabase.js";

const runId = randomUUID().replaceAll("-", "").slice(0, 12);
const createdUserIds = [];

const TEST_PASSWORD = "SecurePassword123";
const CLIENT_ORIGIN = new URL(config.clientUrl).origin;

let passwordHash;
let firstUser;
let secondUser;
let firstAccessToken;
let secondAccessToken;

async function createTestUser(label) {
    const user = await User.create({
        email: `${label}.${runId}@example.com`,
        username: `ew_${runId}_${label}`,
        displayName: `E-WORLD ${label}`,
        passwordHash,
        accountType: "personal",
        status: "active",
        emailVerifiedAt: new Date(),
    });

    createdUserIds.push(user._id);

    return user;
}

async function getAccessToken(user) {
    const response = await request(app)
        .post("/api/auth/login")
        .send({
            email: user.email,
            password: TEST_PASSWORD,
        });

    assert.equal(response.status, 200);
    assert.ok(response.body.data.accessToken);

    return response.body.data.accessToken;
}

function authenticatedRequest(method, endpoint, accessToken) {
    return request(app)
        [method](endpoint)
        .set("Authorization", `Bearer ${accessToken}`);
}

function trustedRequest(method, endpoint, accessToken) {
    return authenticatedRequest(method, endpoint, accessToken)
        .set("Origin", CLIENT_ORIGIN);
}

describe("Profile integration", () => {
    before(async () => {
        await connectTestDatabase();

        await User.init();
        await Session.init();
        await Profile.init();

        passwordHash = await hashPassword(TEST_PASSWORD);

        firstUser = await createTestUser("first");
        secondUser = await createTestUser("second");

        firstAccessToken = await getAccessToken(firstUser);
        secondAccessToken = await getAccessToken(secondUser);
    });

    after(async () => {
        if (
            mongoose.connection.readyState === 1 &&
            createdUserIds.length
        ) {
            await Profile.deleteMany({
                userId: { $in: createdUserIds },
            });

            await Session.deleteMany({
                userId: { $in: createdUserIds },
            });

            await User.deleteMany({
                _id: { $in: createdUserIds },
            });
        }

        await disconnectTestDatabase();
    });

    test("rejects profile access without authentication", async () => {
        const response = await request(app)
            .get("/api/profile/me");

        assert.equal(response.status, 401);
        assert.equal(response.body.success, false);
    });

    test("creates and retrieves the authenticated user's profile", async () => {
        const response = await authenticatedRequest(
            "get",
            "/api/profile/me",
            firstAccessToken
        );

        assert.equal(response.status, 200);
        assert.equal(response.body.success, true);

        const profile = response.body.data.profile;

        assert.ok(profile);
        assert.equal(
            profile.userId,
            firstUser._id.toString()
        );
        assert.equal(profile.onboardingStatus, "not_started");
        assert.equal(profile.onboardingStep, 0);
        assert.deepEqual(profile.interests, []);
        assert.deepEqual(profile.goals, []);
    });

    test("returns the same profile on repeated retrieval", async () => {
        const firstResponse = await authenticatedRequest(
            "get",
            "/api/profile/me",
            firstAccessToken
        );

        const secondResponse = await authenticatedRequest(
            "get",
            "/api/profile/me",
            firstAccessToken
        );

        assert.equal(firstResponse.status, 200);
        assert.equal(secondResponse.status, 200);

        assert.equal(
            firstResponse.body.data.profile.id,
            secondResponse.body.data.profile.id
        );
    });

    test("updates profile fields and saves onboarding progress", async () => {
        const response = await trustedRequest(
            "patch",
            "/api/profile/me",
            firstAccessToken
        ).send({
            ageGroup: "18+",
            interests: ["Technology", "Science", "Business"],
            goals: ["Learn new skills", "Build a business"],
            experienceStyle: "Creative & expressive",
            archetype: "thinker",
            avatar: "creator",
            onboardingStep: 2,
        });

        assert.equal(response.status, 200);
        assert.equal(response.body.success, true);

        const profile = response.body.data.profile;

        assert.equal(profile.ageGroup, "18+");
        assert.deepEqual(
            profile.interests,
            ["Technology", "Science", "Business"]
        );
        assert.deepEqual(
            profile.goals,
            ["Learn new skills", "Build a business"]
        );
        assert.equal(
            profile.experienceStyle,
            "Creative & expressive"
        );
        assert.equal(profile.avatar, "creator");
        assert.equal(profile.archetype, "thinker");
        assert.equal(profile.onboardingStep, 2);
        assert.equal(profile.onboardingStatus, "in_progress");
    });

    test("stores the selected archetype independently from the avatar preset", async () => {
        const response = await trustedRequest(
            "patch",
            "/api/profile/me",
            firstAccessToken
        ).send({
            archetype: "thinker",
        });

        assert.equal(response.status, 200);
        assert.equal(response.body.data.profile.archetype, "thinker");
        assert.equal(response.body.data.profile.avatar, "creator");
    });

    test("rejects unsupported archetypes", async () => {
        const response = await trustedRequest(
            "patch",
            "/api/profile/me",
            secondAccessToken
        ).send({
            archetype: "invented-role",
        });

        assert.equal(response.status, 400);
        assert.equal(response.body.success, false);
    });

    test("rejects duplicate interests", async () => {
        const response = await trustedRequest(
            "patch",
            "/api/profile/me",
            firstAccessToken
        ).send({
            interests: ["Technology", "Technology"],
        });

        assert.equal(response.status, 400);
        assert.equal(response.body.success, false);
    });

    test("rejects unsupported interest values", async () => {
        const response = await trustedRequest(
            "patch",
            "/api/profile/me",
            firstAccessToken
        ).send({
            interests: ["Technology", "Unsupported Interest"],
        });

        assert.equal(response.status, 400);
    });

    test("rejects client modifications to server-managed fields", async () => {
        const response = await trustedRequest(
            "patch",
            "/api/profile/me",
            firstAccessToken
        ).send({
            onboardingStatus: "completed",
            onboardingCompletedAt: new Date().toISOString(),
            userId: secondUser._id.toString(),
        });

        assert.equal(response.status, 400);
    });

    test("rejects an empty profile update", async () => {
        const response = await trustedRequest(
            "patch",
            "/api/profile/me",
            firstAccessToken
        ).send({});

        assert.equal(response.status, 400);
    });

    test("does not expose another user's profile", async () => {
        const response = await authenticatedRequest(
            "get",
            "/api/profile/me",
            secondAccessToken
        );

        assert.equal(response.status, 200);

        const profile = response.body.data.profile;

        assert.notEqual(
            profile.userId,
            firstUser._id.toString()
        );

        assert.equal(
            profile.userId,
            secondUser._id.toString()
        );
    });

    test("completes onboarding", async () => {
        const response = await trustedRequest(
            "post",
            "/api/profile/onboarding/complete",
            firstAccessToken
        );

        assert.equal(response.status, 200);
        assert.equal(response.body.success, true);

        const profile = response.body.data.profile;

        assert.equal(profile.onboardingStatus, "completed");
        assert.equal(profile.onboardingStep, 3);
        assert.ok(profile.onboardingCompletedAt);
        assert.equal(profile.onboardingSkippedAt, null);
    });

    test("does not reopen completed onboarding during profile updates", async () => {
        const response = await trustedRequest(
            "patch",
            "/api/profile/me",
            firstAccessToken
        ).send({
            avatar: "dreamer",
            onboardingStep: 1,
        });

        assert.equal(response.status, 200);
        assert.equal(
            response.body.data.profile.onboardingStatus,
            "completed"
        );
    });

    test("skips onboarding for another user", async () => {
        const response = await trustedRequest(
            "post",
            "/api/profile/onboarding/skip",
            secondAccessToken
        );

        assert.equal(response.status, 200);
        assert.equal(response.body.success, true);

        const profile = response.body.data.profile;

        assert.equal(profile.onboardingStatus, "skipped");
        assert.ok(profile.onboardingSkippedAt);
        assert.equal(profile.onboardingCompletedAt, null);
    });
});
