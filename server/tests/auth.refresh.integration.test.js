import test, { describe, before, after } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import mongoose from "mongoose";
import request from "supertest";

import app from "../src/app.js";
import { config } from "../src/config/app.config.js";

import User from "../src/modules/identity/users/user.model.js";
import Session from "../src/modules/identity/sessions/session.model.js";

import { hashPassword } from "../src/modules/identity/auth/password.service.js";
import { verifyAccessToken } from "../src/modules/identity/tokens/access-token.service.js";

import {
    connectTestDatabase,
    disconnectTestDatabase,
} from "./helpers/testDatabase.js";

const runId = randomUUID().replaceAll("-", "").slice(0, 12);
const password = "SecurePassword123";
const trustedOrigin = config.clientOrigins[0];

let user;
let passwordHash;

describe("Refresh authentication integration", () => {
    before(async () => {
        await connectTestDatabase();

        await User.init();
        await Session.init();

        passwordHash = await hashPassword(password);

        user = await User.create({
            email: `refresh.${runId}@example.com`,
            username: `ew_${runId}_refresh`,
            displayName: "E-WORLD Refresh Test",
            passwordHash,
            accountType: "personal",
            status: "active",
            emailVerifiedAt: new Date(),
        });
    });

    after(async () => {
        if (mongoose.connection.readyState === 1 && user) {
            await Session.deleteMany({ userId: user._id });
            await User.deleteOne({ _id: user._id });
        }

        await disconnectTestDatabase();
    });

    async function loginAndGetCookie() {
        const response = await request(app)
            .post("/api/auth/login")
            .send({
                email: user.email,
                password,
            });

        assert.equal(response.status, 200);

        const cookies = response.headers["set-cookie"];
        assert.ok(cookies);

        const refreshCookie = cookies.find((cookie) =>
            cookie.startsWith("eworld_refresh=")
        );

        assert.ok(refreshCookie);

        return {
            cookie: refreshCookie.split(";")[0],
            accessToken: response.body.data.accessToken,
        };
    }

    test("refreshes access token and rotates refresh cookie", async () => {
        const original = await loginAndGetCookie();

        const response = await request(app)
            .post("/api/auth/refresh")
            .set("Origin", trustedOrigin)
            .set("Cookie", original.cookie);

        assert.equal(response.status, 200);
        assert.equal(response.body.success, true);

        const newAccessToken = response.body.data.accessToken;

        assert.ok(newAccessToken);
        assert.notEqual(newAccessToken, original.accessToken);

        const claims = await verifyAccessToken(newAccessToken);

        assert.equal(claims.sub, user._id.toString());

        const cookies = response.headers["set-cookie"];

        assert.ok(cookies);

        const newCookie = cookies.find((cookie) =>
            cookie.startsWith("eworld_refresh=")
        );

        assert.ok(newCookie);
        assert.notEqual(
            newCookie.split(";")[0],
            original.cookie
        );

        const oldRefreshToken = original.cookie.slice(
            "eworld_refresh=".length
        );

        const sessions = await Session.find({
            userId: user._id,
        }).select("+refreshTokenHash");

        assert.equal(sessions.length, 2);

        const oldSession = sessions.find(
            (session) => session.revokedAt
        );

        assert.ok(oldSession);
        assert.ok(oldSession.replacedBySessionId);

        assert.notEqual(
            oldSession.refreshTokenHash,
            oldRefreshToken
        );
    });

    test("rejects refresh without a cookie", async () => {
        const response = await request(app)
            .post("/api/auth/refresh")
            .set("Origin", trustedOrigin);

        assert.equal(response.status, 401);

        assert.equal(
            response.body.error.code,
            "INVALID_REFRESH_TOKEN"
        );
    });

    test("rejects refresh from an untrusted origin", async () => {
        const original = await loginAndGetCookie();

        const response = await request(app)
            .post("/api/auth/refresh")
            .set("Origin", "https://untrusted.example")
            .set("Cookie", original.cookie);

        assert.equal(response.status, 403);

        assert.equal(
            response.body.error.code,
            "UNTRUSTED_ORIGIN"
        );
    });
});