
import assert from "node:assert/strict";
import { describe, test, before, after } from "node:test";
import { randomUUID } from "node:crypto";

import mongoose from "mongoose";
import request from "supertest";

import app from "../src/app.js";
import { config } from "../src/config/app.config.js";

import User from "../src/modules/identity/users/user.model.js";
import EmailVerificationToken from "../src/modules/identity/verification/email-verification-token.model.js";

import {
    createEmailVerificationToken,
} from "../src/modules/identity/verification/email-verification-token.service.js";

import {
    getDevelopmentMailboxMessages,
} from "../src/modules/identity/notifications/email/providers/development-mailbox.provider.js";

import {
    connectTestDatabase,
    disconnectTestDatabase,
} from "./helpers/testDatabase.js";

const runId = randomUUID().replaceAll("-", "").slice(0, 12);
const trustedOrigin = config.clientOrigins[0];

const userIds = [];

const GENERIC_MESSAGE =
    "If an eligible account exists for that email, a verification link will be sent.";

async function createUser(label, status = "pending") {
    const user = await User.create({
        email: `resend.${label}.${runId}@example.com`,
        username: `r_${label}_${runId}`,
        displayName: "E-WORLD Resend Test",
        passwordHash: "test-password-hash",
        accountType: "personal",
        status,
        emailVerifiedAt:
            status === "active" ? new Date() : null,
    });

    userIds.push(user._id);

    return user;
}

function resendRequest(email, ip) {
    return request(app)
        .post("/api/auth/resend-verification")
        .set("Origin", trustedOrigin)
        .set("X-Forwarded-For", ip)
        .send({ email });
}

function extractToken(message) {
    const match = message.text.match(
        /verify-email\?token=([A-Za-z0-9_-]{64})/
    );

    return match?.[1] ?? null;
}

describe("Resend verification integration", () => {
    before(async () => {
        // Trust the forwarded test IP so each test can use
        // an independent rate-limit key.
        app.set("trust proxy", 1);

        await connectTestDatabase();
        await User.init();
        await EmailVerificationToken.init();
    });

    after(async () => {
        if (mongoose.connection.readyState === 1) {
            await EmailVerificationToken.deleteMany({
                userId: { $in: userIds },
            });

            await User.deleteMany({
                _id: { $in: userIds },
            });
        }

        await disconnectTestDatabase();
    });

    test("resends verification and invalidates the previous token", async () => {
        const user = await createUser("pending");

        const previousVerification =
            await createEmailVerificationToken(user._id);

        const response = await resendRequest(
            user.email,
            "198.51.100.11"
        );

        assert.equal(response.status, 200);
        assert.equal(response.body.success, true);
        assert.equal(response.body.message, GENERIC_MESSAGE);

        const message = getDevelopmentMailboxMessages().find(
            (item) => item.to === user.email
        );

        assert.ok(message, "A new verification email should be captured.");

        const newToken = extractToken(message);

        assert.ok(newToken, "The email should contain a valid token.");

        assert.notEqual(
            newToken,
            previousVerification.token,
            "The new token should differ from the previous token."
        );

        const oldTokenResponse = await request(app)
            .post("/api/auth/verify-email")
            .set("Origin", trustedOrigin)
            .send({ token: previousVerification.token });

        assert.equal(oldTokenResponse.status, 400);
        assert.equal(
            oldTokenResponse.body.error.code,
            "INVALID_VERIFICATION_TOKEN"
        );

        const newTokenResponse = await request(app)
            .post("/api/auth/verify-email")
            .set("Origin", trustedOrigin)
            .send({ token: newToken });

        assert.equal(newTokenResponse.status, 200);
        assert.equal(newTokenResponse.body.data.user.status, "active");
    });

    test("returns the generic response for an unknown email", async () => {
        const email = `unknown.${runId}@example.com`;

        const response = await resendRequest(
            email,
            "198.51.100.12"
        );

        assert.equal(response.status, 200);
        assert.equal(response.body.success, true);
        assert.equal(response.body.message, GENERIC_MESSAGE);

        assert.equal(
            getDevelopmentMailboxMessages().some(
                (item) => item.to === email
            ),
            false
        );
    });

    test("does not send another email for an already verified account", async () => {
        const user = await createUser("verified", "active");

        const response = await resendRequest(
            user.email,
            "198.51.100.13"
        );

        assert.equal(response.status, 200);
        assert.equal(response.body.success, true);
        assert.equal(response.body.message, GENERIC_MESSAGE);

        assert.equal(
            getDevelopmentMailboxMessages().some(
                (item) => item.to === user.email
            ),
            false
        );
    });

    test("rejects an invalid email address", async () => {
        const response = await resendRequest(
            "not-an-email",
            "198.51.100.14"
        );

        assert.equal(response.status, 400);
        assert.equal(response.body.success, false);
    });

    test("limits excessive resend requests", async () => {
        const email = `limited.${runId}@example.com`;
        const ip = "198.51.100.15";

        for (let attempt = 1; attempt <= 3; attempt += 1) {
            const response = await resendRequest(email, ip);

            assert.equal(
                response.status,
                200,
                `Request ${attempt} should be allowed.`
            );
        }

        const limitedResponse = await resendRequest(email, ip);

        assert.equal(limitedResponse.status, 429);
        assert.equal(
            limitedResponse.body.error.code,
            "TOO_MANY_REQUESTS"
        );
    });
});
