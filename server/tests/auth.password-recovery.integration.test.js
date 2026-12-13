
import test, { describe, before, after } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import mongoose from "mongoose";
import request from "supertest";

import app from "../src/app.js";
import { config } from "../src/config/app.config.js";

import User from "../src/modules/identity/users/user.model.js";
import Session from "../src/modules/identity/sessions/session.model.js";
import PasswordResetToken from "../src/modules/identity/password-recovery/password-reset-token.model.js";

import {
    hashPassword,
    verifyPassword,
} from "../src/modules/identity/auth/password.service.js";

import {
    getDevelopmentMailboxMessages,
} from "../src/modules/identity/notifications/email/providers/development-mailbox.provider.js";

import {
    connectTestDatabase,
    disconnectTestDatabase,
} from "./helpers/testDatabase.js";

const runId = randomUUID().replaceAll("-", "").slice(0, 12);
const trustedOrigin = config.clientOrigins[0];

const createdUserIds = [];

const ORIGINAL_PASSWORD = "OriginalPassword123";
const NEW_PASSWORD = "NewSecurePassword456";

let originalPasswordHash;
let ipCounter = 10;

function nextIp() {
    ipCounter += 1;
    return `198.51.100.${ipCounter}`;
}

function withOrigin(requestBuilder, ip = nextIp()) {
    return requestBuilder
        .set("Origin", trustedOrigin)
        .set("X-Forwarded-For", ip);
}

async function createTestUser(label, options = {}) {
    const user = await User.create({
        email: `${label}.${runId}@example.com`,
        username: `pr_${label}_${runId}`,
        displayName: "E-WORLD Recovery Test",
        passwordHash: originalPasswordHash,
        accountType: "personal",
        status: options.status ?? "active",
        emailVerifiedAt: options.verified === false
            ? null
            : new Date(),
    });

    createdUserIds.push(user._id);

    return user;
}

async function requestReset(email, ip) {
    return withOrigin(
        request(app)
            .post("/api/auth/forgot-password")
            .send({ email }),
        ip
    );
}

function findResetEmail(email) {
    return getDevelopmentMailboxMessages().find(
        (message) =>
            message.to === email &&
            message.subject === "Reset your E-WORLD password"
    );
}

function extractResetToken(message) {
    assert.ok(message, "Password reset email should exist.");

    const match = message.text.match(
        /reset-password\?token=([A-Za-z0-9_-]{64})/
    );

    assert.ok(match, "Email should contain a valid reset token.");

    return match[1];
}

async function submitPasswordReset(
    token,
    password = NEW_PASSWORD,
    confirmPassword = password,
    ip = nextIp()
) {
    return withOrigin(
        request(app)
            .post("/api/auth/reset-password")
            .send({
                token,
                password,
                confirmPassword,
            }),
        ip
    );
}

describe("Password recovery integration", () => {
    before(async () => {
        // Test-only proxy configuration for independent rate-limit IPs.
        app.set("trust proxy", 1);

        await connectTestDatabase();

        await User.init();
        await Session.init();
        await PasswordResetToken.init();

        originalPasswordHash = await hashPassword(
            ORIGINAL_PASSWORD
        );
    });

    after(async () => {
        if (
            mongoose.connection.readyState === 1 &&
            createdUserIds.length
        ) {
            await PasswordResetToken.deleteMany({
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

    test("returns the same generic response for unknown and ineligible accounts", async () => {
        const pendingUser = await createTestUser("pending", {
            status: "pending",
        });

        const unverifiedUser = await createTestUser("unverified", {
            verified: false,
        });

        const unknownResponse = await requestReset(
            `unknown.${runId}@example.com`
        );

        const pendingResponse = await requestReset(
            pendingUser.email
        );

        const unverifiedResponse = await requestReset(
            unverifiedUser.email
        );

        for (const response of [
            unknownResponse,
            pendingResponse,
            unverifiedResponse,
        ]) {
            assert.equal(response.status, 200);
            assert.equal(response.body.success, true);

            assert.equal(
                response.body.message,
                "If an eligible account exists for that email, password reset instructions will be sent."
            );
        }

        assert.equal(
            findResetEmail(pendingUser.email),
            undefined
        );

        assert.equal(
            findResetEmail(unverifiedUser.email),
            undefined
        );
    });

    test("sends a password reset email containing a valid token", async () => {
        const user = await createTestUser("email");

        const response = await requestReset(user.email);

        assert.equal(response.status, 200);
        assert.equal(response.body.success, true);

        const message = findResetEmail(user.email);

        assert.ok(message);
        assert.equal(
            message.subject,
            "Reset your E-WORLD password"
        );

        assert.ok(message.text.includes("expires in 1 hour"));
        assert.ok(message.html.includes("Reset Password"));

        const token = extractResetToken(message);

        assert.ok(message.html.includes(token));

        const storedToken = await PasswordResetToken.findOne({
            userId: user._id,
        }).select("+tokenHash");

        assert.ok(storedToken);
        assert.notEqual(storedToken.tokenHash, token);
        assert.match(storedToken.tokenHash, /^[a-f0-9]{64}$/);
    });

    test("resets the password and allows login with the new password", async () => {
        const user = await createTestUser("success");

        await requestReset(user.email);

        const message = findResetEmail(user.email);
        const token = extractResetToken(message);

        const response = await submitPasswordReset(token);

        assert.equal(response.status, 200);
        assert.equal(response.body.success, true);

        const updatedUser = await User.findById(user._id)
            .select("+passwordHash");

        assert.ok(
            await verifyPassword(
                NEW_PASSWORD,
                updatedUser.passwordHash
            )
        );

        assert.equal(
            await verifyPassword(
                ORIGINAL_PASSWORD,
                updatedUser.passwordHash
            ),
            false
        );

        const loginResponse = await request(app)
            .post("/api/auth/login")
            .send({
                email: user.email,
                password: NEW_PASSWORD,
            });

        assert.equal(loginResponse.status, 200);
        assert.equal(loginResponse.body.success, true);

        const oldPasswordResponse = await request(app)
            .post("/api/auth/login")
            .send({
                email: user.email,
                password: ORIGINAL_PASSWORD,
            });

        assert.equal(oldPasswordResponse.status, 401);
        assert.equal(
            oldPasswordResponse.body.error.code,
            "INVALID_CREDENTIALS"
        );
    });

    test("rejects a previously consumed reset token", async () => {
        const user = await createTestUser("reused");

        await requestReset(user.email);

        const token = extractResetToken(
            findResetEmail(user.email)
        );

        const firstResponse = await submitPasswordReset(token);

        assert.equal(firstResponse.status, 200);

        const secondResponse = await submitPasswordReset(token);

        assert.equal(secondResponse.status, 400);

        assert.equal(
            secondResponse.body.error.code,
            "INVALID_PASSWORD_RESET_TOKEN"
        );
    });

    test("rejects an expired reset token", async () => {
        const user = await createTestUser("expired");

        await requestReset(user.email);

        const token = extractResetToken(
            findResetEmail(user.email)
        );

        await PasswordResetToken.updateOne(
            { userId: user._id },
            {
                $set: {
                    expiresAt: new Date(Date.now() - 1000),
                },
            }
        );

        const response = await submitPasswordReset(token);

        assert.equal(response.status, 400);

        assert.equal(
            response.body.error.code,
            "INVALID_PASSWORD_RESET_TOKEN"
        );

        const unchangedUser = await User.findById(user._id)
            .select("+passwordHash");

        assert.equal(
            await verifyPassword(
                ORIGINAL_PASSWORD,
                unchangedUser.passwordHash
            ),
            true
        );
    });

    test("revokes all existing sessions and clears the refresh cookie", async () => {
        const user = await createTestUser("sessions");

        const firstLogin = await request(app)
            .post("/api/auth/login")
            .send({
                email: user.email,
                password: ORIGINAL_PASSWORD,
            });

        const secondLogin = await request(app)
            .post("/api/auth/login")
            .send({
                email: user.email,
                password: ORIGINAL_PASSWORD,
            });

        assert.equal(firstLogin.status, 200);
        assert.equal(secondLogin.status, 200);

        const firstCookie = firstLogin.headers["set-cookie"]
            .find((cookie) => cookie.startsWith("eworld_refresh="))
            .split(";")[0];

        const secondCookie = secondLogin.headers["set-cookie"]
            .find((cookie) => cookie.startsWith("eworld_refresh="))
            .split(";")[0];

        await requestReset(user.email);

        const token = extractResetToken(
            findResetEmail(user.email)
        );

        const resetResponse = await submitPasswordReset(token);

        assert.equal(resetResponse.status, 200);

        const clearCookie = resetResponse.headers["set-cookie"]
            ?.find((cookie) => cookie.startsWith("eworld_refresh="));

        assert.ok(clearCookie);
        assert.match(
            clearCookie,
            /Expires=Thu, 01 Jan 1970 00:00:00 GMT/i
        );

        const sessions = await Session.find({
            userId: user._id,
        });

        assert.equal(sessions.length, 2);

        for (const session of sessions) {
            assert.ok(session.revokedAt);
        }

        for (const cookie of [firstCookie, secondCookie]) {
            const refreshResponse = await withOrigin(
                request(app)
                    .post("/api/auth/refresh")
                    .set("Cookie", cookie)
            );

            assert.equal(refreshResponse.status, 401);

            assert.equal(
                refreshResponse.body.error.code,
                "INVALID_REFRESH_TOKEN"
            );
        }
    });

    test("rejects mismatched password confirmation", async () => {
        const user = await createTestUser("mismatch");

        await requestReset(user.email);

        const token = extractResetToken(
            findResetEmail(user.email)
        );

        const response = await submitPasswordReset(
            token,
            NEW_PASSWORD,
            "DifferentPassword789"
        );

        assert.equal(response.status, 400);

        const unchangedUser = await User.findById(user._id)
            .select("+passwordHash");

        assert.equal(
            await verifyPassword(
                ORIGINAL_PASSWORD,
                unchangedUser.passwordHash
            ),
            true
        );
    });

    test("rate limits repeated password recovery requests", async () => {
        const ip = nextIp();
        const email = `limited.${runId}@example.com`;

        const responses = [];

        for (let index = 0; index < 4; index += 1) {
            responses.push(
                await requestReset(email, ip)
            );
        }

        assert.deepEqual(
            responses.map((response) => response.status),
            [200, 200, 200, 429]
        );

        assert.equal(
            responses[3].body.error.code,
            "TOO_MANY_REQUESTS"
        );
    });

    test("rate limits repeated password reset attempts", async () => {
        const ip = nextIp();

        const responses = [];

        for (let index = 0; index < 6; index += 1) {
            responses.push(
                await submitPasswordReset(
                    "A".repeat(64),
                    NEW_PASSWORD,
                    NEW_PASSWORD,
                    ip
                )
            );
        }

        assert.deepEqual(
            responses.map((response) => response.status),
            [400, 400, 400, 400, 400, 429]
        );

        assert.equal(
            responses[5].body.error.code,
            "TOO_MANY_REQUESTS"
        );
    });
});
