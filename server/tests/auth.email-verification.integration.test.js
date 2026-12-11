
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
    connectTestDatabase,
    disconnectTestDatabase,
} from "./helpers/testDatabase.js";

const runId = randomUUID().replaceAll("-", "").slice(0, 12);
const trustedOrigin = config.clientOrigins[0];

const userIds = [];

async function createPendingUser(label) {
    const user = await User.create({
        email: `verify.${label}.${runId}@example.com`,
        username: `v_${label}_${runId}`,
        displayName: "E-WORLD Verification Test",
        passwordHash: "test-password-hash",
        accountType: "personal",
        status: "pending",
        emailVerifiedAt: null,
    });

    userIds.push(user._id);

    return user;
}

describe("Email verification integration", () => {
    before(async () => {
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

    test("verifies email and activates a pending account", async () => {
        const user = await createPendingUser("valid");
        const verification = await createEmailVerificationToken(user._id);

        const response = await request(app)
            .post("/api/auth/verify-email")
            .set("Origin", trustedOrigin)
            .send({ token: verification.token });

        assert.equal(response.status, 200);
        assert.equal(response.body.success, true);
        assert.equal(response.body.data.user.status, "active");
        assert.ok(response.body.data.user.emailVerifiedAt);

        const updatedUser = await User.findById(user._id);

        assert.equal(updatedUser.status, "active");
        assert.ok(updatedUser.emailVerifiedAt);
    });

    test("rejects a verification token that has already been used", async () => {
        const user = await createPendingUser("reused");
        const verification = await createEmailVerificationToken(user._id);

        const firstResponse = await request(app)
            .post("/api/auth/verify-email")
            .set("Origin", trustedOrigin)
            .send({ token: verification.token });

        assert.equal(firstResponse.status, 200);

        const secondResponse = await request(app)
            .post("/api/auth/verify-email")
            .set("Origin", trustedOrigin)
            .send({ token: verification.token });

        assert.equal(secondResponse.status, 400);
        assert.equal(
            secondResponse.body.error.code,
            "INVALID_VERIFICATION_TOKEN"
        );
    });

    test("rejects an expired verification token", async () => {
        const user = await createPendingUser("expired");
        const verification = await createEmailVerificationToken(user._id);

        await EmailVerificationToken.updateOne(
            { userId: user._id },
            {
                $set: {
                    expiresAt: new Date(Date.now() - 1000),
                },
            }
        );

        const response = await request(app)
            .post("/api/auth/verify-email")
            .set("Origin", trustedOrigin)
            .send({ token: verification.token });

        assert.equal(response.status, 400);
        assert.equal(
            response.body.error.code,
            "INVALID_VERIFICATION_TOKEN"
        );

        const unchangedUser = await User.findById(user._id);

        assert.equal(unchangedUser.status, "pending");
        assert.equal(unchangedUser.emailVerifiedAt, null);
    });
});