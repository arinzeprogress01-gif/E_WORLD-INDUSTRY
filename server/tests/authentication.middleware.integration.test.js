
import test, { describe, before, after } from "node:test";
import assert from "node:assert/strict";
import express from "express";
import request from "supertest";
import mongoose from "mongoose";
import { randomUUID } from "node:crypto";
import { SignJWT } from "jose";

import { config } from "../src/config/app.config.js";
import { authenticate } from "../src/middleware/authenticate.js";
import { errorHandler } from "../src/middleware/errorHandler.js";
import { requestId } from "../src/middleware/requestId.js";

import { createUserSession } from "../src/modules/identity/sessions/session.service.js";
import { createAccessToken } from "../src/modules/identity/tokens/access-token.service.js";

import User from "../src/modules/identity/users/user.model.js";
import Session from "../src/modules/identity/sessions/session.model.js";

import {
    connectTestDatabase,
    disconnectTestDatabase,
} from "./helpers/testDatabase.js";

const runId = randomUUID().replaceAll("-", "").slice(0, 12);
const createdUserIds = [];

let app;

function createTestApp() {
    const testApp = express();

    testApp.use(requestId);

    testApp.get(
        "/protected",
        authenticate,
        (req, res) => {
            return res.status(200).json({
                success: true,
                data: {
                    auth: req.auth,
                    user: {
                        id: req.user._id.toString(),
                        email: req.user.email,
                    },
                },
                requestId: req.requestId,
            });
        }
    );

    testApp.use(errorHandler);

    return testApp;
}

async function createTestUser(label, options = {}) {
    const user = await User.create({
        email: `${label}.${runId}@example.com`,
        username: `ew_${runId}_${label.slice(0, 12)}`,
        displayName: "Authentication Middleware Test",
        passwordHash: "test-password-hash",
        accountType: options.accountType ?? "personal",
        status: options.status ?? "active",
        emailVerifiedAt: options.verified === false
            ? null
            : new Date(),
    });

    createdUserIds.push(user._id);

    return user;
}

async function createAuthenticatedContext(label, options = {}) {
    const user = await createTestUser(label, options);

    const { session } = await createUserSession(user._id);

    const accessToken = await createAccessToken({
        userId: user._id,
        accountType: user.accountType,
        sessionId: session._id,
    });

    return {
        user,
        session,
        accessToken,
    };
}

async function createExpiredAccessToken({
    userId,
    sessionId,
    accountType,
}) {
    const now = Math.floor(Date.now() / 1000);

    return new SignJWT({
        accountType,
        sid: sessionId.toString(),
    })
        .setProtectedHeader({
            alg: "HS256",
            typ: "JWT",
        })
        .setSubject(userId.toString())
        .setIssuer("e-world-api")
        .setAudience("e-world-client")
        .setIssuedAt(now - 60)
        .setExpirationTime(now - 30)
        .sign(config.accessTokenSecret);
}

describe("Access-token authentication middleware integration", () => {
    before(async () => {
        await connectTestDatabase();

        await User.init();
        await Session.init();

        app = createTestApp();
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

    test("rejects a request without an access token", async () => {
        const response = await request(app)
            .get("/protected");

        assert.equal(response.status, 401);

        assert.equal(
            response.body.error.code,
            "INVALID_ACCESS_TOKEN"
        );
    });

    test("rejects a malformed access token", async () => {
        const response = await request(app)
            .get("/protected")
            .set("Authorization", "Bearer invalid-token");

        assert.equal(response.status, 401);

        assert.equal(
            response.body.error.code,
            "INVALID_ACCESS_TOKEN"
        );
    });

    test("rejects an expired access token", async () => {
        const context = await createAuthenticatedContext(
            "expiredtoken"
        );

        const expiredToken = await createExpiredAccessToken({
            userId: context.user._id,
            sessionId: context.session._id,
            accountType: context.user.accountType,
        });

        const response = await request(app)
            .get("/protected")
            .set("Authorization", `Bearer ${expiredToken}`);

        assert.equal(response.status, 401);

        assert.equal(
            response.body.error.code,
            "INVALID_ACCESS_TOKEN"
        );
    });

    test("accepts a valid token with an active session", async () => {
        const context = await createAuthenticatedContext(
            "validuser"
        );

        const response = await request(app)
            .get("/protected")
            .set(
                "Authorization",
                `Bearer ${context.accessToken}`
            );

        assert.equal(response.status, 200);
        assert.equal(response.body.success, true);

        assert.equal(
            response.body.data.auth.userId,
            context.user._id.toString()
        );

        assert.equal(
            response.body.data.auth.sessionId,
            context.session._id.toString()
        );

        assert.equal(
            response.body.data.auth.accountType,
            "personal"
        );

        assert.equal(
            response.body.data.user.id,
            context.user._id.toString()
        );
    });

    test("rejects a token belonging to a revoked session", async () => {
        const context = await createAuthenticatedContext(
            "revokeduser"
        );

        await Session.findByIdAndUpdate(
            context.session._id,
            {
                $set: {
                    revokedAt: new Date(),
                },
            }
        );

        const response = await request(app)
            .get("/protected")
            .set(
                "Authorization",
                `Bearer ${context.accessToken}`
            );

        assert.equal(response.status, 401);

        assert.equal(
            response.body.error.code,
            "INVALID_ACCESS_TOKEN"
        );
    });

    test("rejects a token belonging to an expired session", async () => {
        const context = await createAuthenticatedContext(
            "expiredsession"
        );

        await Session.findByIdAndUpdate(
            context.session._id,
            {
                $set: {
                    expiresAt: new Date(Date.now() - 60000),
                },
            }
        );

        const response = await request(app)
            .get("/protected")
            .set(
                "Authorization",
                `Bearer ${context.accessToken}`
            );

        assert.equal(response.status, 401);

        assert.equal(
            response.body.error.code,
            "INVALID_ACCESS_TOKEN"
        );
    });

    test("rejects a token paired with another user's session", async () => {
        const first = await createAuthenticatedContext(
            "firstuser"
        );

        const second = await createAuthenticatedContext(
            "seconduser"
        );

        const mismatchedToken = await createAccessToken({
            userId: first.user._id,
            accountType: first.user.accountType,
            sessionId: second.session._id,
        });

        const response = await request(app)
            .get("/protected")
            .set(
                "Authorization",
                `Bearer ${mismatchedToken}`
            );

        assert.equal(response.status, 401);

        assert.equal(
            response.body.error.code,
            "INVALID_ACCESS_TOKEN"
        );
    });

    test("rejects a suspended account", async () => {
        const context = await createAuthenticatedContext(
            "suspendeduser",
            {
                status: "suspended",
            }
        );

        const response = await request(app)
            .get("/protected")
            .set(
                "Authorization",
                `Bearer ${context.accessToken}`
            );

        assert.equal(response.status, 403);

        assert.equal(
            response.body.error.code,
            "ACCOUNT_NOT_ACTIVE"
        );
    });

    test("rejects an account without verified email", async () => {
        const context = await createAuthenticatedContext(
            "unverifieduser",
            {
                verified: false,
            }
        );

        const response = await request(app)
            .get("/protected")
            .set(
                "Authorization",
                `Bearer ${context.accessToken}`
            );

        assert.equal(response.status, 403);

        assert.equal(
            response.body.error.code,
            "ACCOUNT_NOT_ACTIVE"
        );
    });

    test("rejects a token with an incorrect account type", async () => {
        const context = await createAuthenticatedContext(
            "accounttypemismatch"
        );

        const mismatchedToken = await createAccessToken({
            userId: context.user._id,
            accountType: "organization",
            sessionId: context.session._id,
        });

        const response = await request(app)
            .get("/protected")
            .set(
                "Authorization",
                `Bearer ${mismatchedToken}`
            );

        assert.equal(response.status, 401);

        assert.equal(
            response.body.error.code,
            "INVALID_ACCESS_TOKEN"
        );
    });
});