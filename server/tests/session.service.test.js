
import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";

import mongoose from "mongoose";

import {
    createUserSession,
    validateRefreshToken,
    revokeUserSession,
    rotateRefreshToken,
} from "../src/modules/identity/sessions/session.service.js";

import Session from "../src/modules/identity/sessions/session.model.js";
import User from "../src/modules/identity/users/user.model.js";

import {
    connectTestDatabase,
    disconnectTestDatabase,
} from "./helpers/testDatabase.js";

describe("Refresh session service", () => {
    let user;

    before(async () => {
        await connectTestDatabase();

        user = await User.create({
            email: `session-${Date.now()}@example.com`,
            username: `session_${Date.now()}`,
            displayName: "Session Test",
            passwordHash: "test-password-hash",
            accountType: "personal",
            status: "active",
        });
    });

    after(async () => {
        if (user) {
            await mongoose.connection
                .collection("sessions")
                .deleteMany({ userId: user._id });

            await User.deleteOne({ _id: user._id });
        }

        await disconnectTestDatabase();
    });

    it("creates a session and stores only a hashed refresh token", async () => {
        const result = await createUserSession(user._id);

        assert.ok(result.refreshToken);
        assert.equal(typeof result.refreshToken, "string");
        assert.ok(result.session._id);

        assert.equal(
            result.session.userId.toString(),
            user._id.toString()
        );

        assert.match(
            result.session.refreshTokenHash,
            /^[a-f0-9]{64}$/
        );

        assert.notEqual(
            result.session.refreshTokenHash,
            result.refreshToken
        );

        const storedSession = await Session.findById(
            result.session._id
        );

        assert.ok(storedSession);
        assert.equal(
            storedSession.refreshTokenHash,
            undefined
        );
    });

    it("validates a newly created refresh token", async () => {
        const result = await createUserSession(user._id);

        const session = await validateRefreshToken(
            result.refreshToken
        );

        assert.equal(
            session._id.toString(),
            result.session._id.toString()
        );
    });

    it("rejects an invalid refresh token", async () => {
        await assert.rejects(
            () => validateRefreshToken("invalid-token"),
            {
                code: "INVALID_REFRESH_TOKEN",
                statusCode: 401,
            }
        );
    });

    it("rejects a revoked session", async () => {
        const result = await createUserSession(user._id);

        await revokeUserSession(result.session._id);

        await assert.rejects(
            () => validateRefreshToken(result.refreshToken),
            {
                code: "INVALID_REFRESH_TOKEN",
                statusCode: 401,
            }
        );
    });

    it("rotates a refresh token and invalidates the previous token", async () => {
        const original = await createUserSession(user._id);

        const replacement = await rotateRefreshToken(
            original.refreshToken
        );

        assert.ok(replacement.refreshToken);

        assert.notEqual(
            replacement.refreshToken,
            original.refreshToken
        );

        await assert.rejects(
            () => validateRefreshToken(original.refreshToken),
            {
                code: "INVALID_REFRESH_TOKEN",
                statusCode: 401,
            }
        );

        const validSession = await validateRefreshToken(
            replacement.refreshToken
        );

        assert.equal(
            validSession._id.toString(),
            replacement.session._id.toString()
        );
    });

    it("revokes all active sessions when a rotated token is reused", async () => {
        const original = await createUserSession(user._id);

        const replacement = await rotateRefreshToken(
            original.refreshToken
        );

        await assert.rejects(
            () => rotateRefreshToken(original.refreshToken),
            {
                code: "INVALID_REFRESH_TOKEN",
                statusCode: 401,
            }
        );

        await assert.rejects(
            () => validateRefreshToken(replacement.refreshToken),
            {
                code: "INVALID_REFRESH_TOKEN",
                statusCode: 401,
            }
        );
    });
});
