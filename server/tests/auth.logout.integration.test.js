import { describe, test, before, after } from "node:test";
import assert from "node:assert/strict";
import { randomUUID, createHash } from "node:crypto";
import mongoose from "mongoose";
import request from "supertest";

import app from "../src/app.js";
import { config } from "../src/config/app.config.js";

import User from "../src/modules/identity/users/user.model.js";
import Session from "../src/modules/identity/sessions/session.model.js";

import { hashPassword } from "../src/modules/identity/auth/password.service.js";

import {
    connectTestDatabase,
    disconnectTestDatabase,
} from "./helpers/testDatabase.js";

const runId = randomUUID().replaceAll("-", "").slice(0, 12);
const password = "SecurePassword123";
const trustedOrigin = config.clientOrigins[0];

let user;

describe("Logout authentication integration", () => {
    before(async () => {
        await connectTestDatabase();

        await User.init();
        await Session.init();

        const passwordHash = await hashPassword(password);

        user = await User.create({
            email: `logout.${runId}@example.com`,
            username: `ew_${runId}_logout`,
            displayName: "E-WORLD Logout Test",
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
            refreshToken: refreshCookie
                .split(";")[0]
                .slice("eworld_refresh=".length),
        };
    }

    test("logs out and revokes the current session", async () => {
        const original = await loginAndGetCookie();

        const tokenHash = createHash("sha256")
            .update(original.refreshToken)
            .digest("hex");

        const response = await request(app)
            .post("/api/auth/logout")
            .set("Origin", trustedOrigin)
            .set("Cookie", original.cookie);

        assert.equal(response.status, 200);
        assert.equal(response.body.success, true);

        const clearedCookie = response.headers["set-cookie"].find(
            (cookie) => cookie.startsWith("eworld_refresh=")
        );

        assert.ok(clearedCookie);
        assert.match(clearedCookie, /eworld_refresh=;/);
        assert.match(clearedCookie, /Expires=/i);

        const session = await Session.findOne({
            refreshTokenHash: tokenHash,
        });

        assert.ok(session);
        assert.ok(session.revokedAt);

        const refreshResponse = await request(app)
            .post("/api/auth/refresh")
            .set("Origin", trustedOrigin)
            .set("Cookie", original.cookie);

        assert.equal(refreshResponse.status, 401);
        assert.equal(
            refreshResponse.body.error.code,
            "INVALID_REFRESH_TOKEN"
        );
    });

    test("logs out successfully without a refresh cookie", async () => {
        const response = await request(app)
            .post("/api/auth/logout")
            .set("Origin", trustedOrigin);

        assert.equal(response.status, 200);
        assert.equal(response.body.success, true);

        const clearedCookie = response.headers["set-cookie"].find(
            (cookie) => cookie.startsWith("eworld_refresh=")
        );

        assert.ok(clearedCookie);
        assert.match(clearedCookie, /eworld_refresh=;/);
    });

    test("rejects logout from an untrusted origin", async () => {
        const original = await loginAndGetCookie();

        const tokenHash = createHash("sha256")
            .update(original.refreshToken)
            .digest("hex");

        const response = await request(app)
            .post("/api/auth/logout")
            .set("Origin", "https://untrusted.example")
            .set("Cookie", original.cookie);

        assert.equal(response.status, 403);
        assert.equal(
            response.body.error.code,
            "UNTRUSTED_ORIGIN"
        );

        const session = await Session.findOne({
            refreshTokenHash: tokenHash,
        });

        assert.ok(session);
        assert.equal(session.revokedAt, null);
    });
});
