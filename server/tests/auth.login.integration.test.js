
import test, { describe, before, after } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import mongoose from "mongoose";
import request from "supertest";

import app from "../src/app.js";
import User from "../src/modules/identity/users/user.model.js";
import Session from "../src/modules/identity/sessions/session.model.js";

import { hashPassword } from "../src/modules/identity/auth/password.service.js";
import { verifyAccessToken } from "../src/modules/identity/tokens/access-token.service.js";

import {
    connectTestDatabase,
    disconnectTestDatabase,
} from "./helpers/testDatabase.js";

const runId = randomUUID().replaceAll("-", "").slice(0, 12);
const createdUserIds = [];

const TEST_PASSWORD = "SecurePassword123";

let passwordHash;
let activeUser;
let pendingUser;
let unverifiedUser;

async function createTestUser(label, options = {}) {
    const user = await User.create({
        email: `${label}.${runId}@example.com`,
        username: `ew_${runId}_${label}`,
        displayName: "E-WORLD Login Test",
        passwordHash,
        accountType: "personal",
        status: options.status ?? "active",
        emailVerifiedAt: options.verified === false
            ? null
            : new Date(),
    });

    createdUserIds.push(user._id);

    return user;
}

function login(email, password = TEST_PASSWORD) {
    return request(app)
        .post("/api/auth/login")
        .send({ email, password });
}

describe("Login authentication integration", () => {
    before(async () => {
        await connectTestDatabase();

        await User.init();
        await Session.init();

        passwordHash = await hashPassword(TEST_PASSWORD);

        activeUser = await createTestUser("active");
        pendingUser = await createTestUser("pending", {
            status: "pending",
        });
        unverifiedUser = await createTestUser("unverified", {
            verified: false,
        });
    });

    after(async () => {
        if (
            mongoose.connection.readyState === 1 &&
            createdUserIds.length
        ) {
            await Session.deleteMany({
                userId: { $in: createdUserIds },
            });

            await User.deleteMany({
                _id: { $in: createdUserIds },
            });
        }

        await disconnectTestDatabase();
    });

    test("logs in an active verified user", async () => {
        const response = await login(activeUser.email);

        assert.equal(response.status, 200);
        assert.equal(response.body.success, true);

        assert.equal(
            response.body.data.user.id,
            activeUser._id.toString()
        );

        assert.equal(
            response.body.data.user.email,
            activeUser.email
        );

        assert.equal(
            response.body.data.tokenType,
            "Bearer"
        );

        const accessToken = response.body.data.accessToken;

        assert.ok(accessToken);

        const claims = await verifyAccessToken(accessToken);

        assert.equal(
            claims.sub,
            activeUser._id.toString()
        );

        assert.equal(
            claims.accountType,
            activeUser.accountType
        );

        assert.ok(claims.sid);

        const cookies = response.headers["set-cookie"];

        assert.ok(cookies);

        const refreshCookie = cookies.find((cookie) =>
            cookie.startsWith("eworld_refresh=")
        );

        assert.ok(refreshCookie);
        assert.match(refreshCookie, /HttpOnly/i);

        const sessions = await Session.find({
            userId: activeUser._id,
        }).select("+refreshTokenHash");

        assert.equal(sessions.length, 1);

        assert.match(
            sessions[0].refreshTokenHash,
            /^[a-f0-9]{64}$/
        );

        assert.ok(sessions[0].expiresAt > new Date());

        const updatedUser = await User.findById(activeUser._id);

        assert.ok(updatedUser.lastLoginAt);
    });

    test("rejects an incorrect password", async () => {
        const response = await login(
            activeUser.email,
            "WrongPassword123"
        );

        assert.equal(response.status, 401);

        assert.equal(
            response.body.error.code,
            "INVALID_CREDENTIALS"
        );
    });

    test("rejects an unknown email", async () => {
        const response = await login(
            `unknown.${runId}@example.com`
        );

        assert.equal(response.status, 401);

        assert.equal(
            response.body.error.code,
            "INVALID_CREDENTIALS"
        );
    });

    test("rejects a pending account", async () => {
        const response = await login(pendingUser.email);

        assert.equal(response.status, 403);

        assert.equal(
            response.body.error.code,
            "ACCOUNT_NOT_ACTIVE"
        );
    });

    test("rejects an account without verified email", async () => {
        const response = await login(unverifiedUser.email);

        assert.equal(response.status, 403);

        assert.equal(
            response.body.error.code,
            "ACCOUNT_NOT_ACTIVE"
        );
    });
});
