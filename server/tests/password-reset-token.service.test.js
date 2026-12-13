
import test, { describe, before, after } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";

import User from "../src/modules/identity/users/user.model.js";
import PasswordResetToken from "../src/modules/identity/password-recovery/password-reset-token.model.js";

import {
    createPasswordResetTokenForUser,
    consumePasswordResetTokenForUser,
} from "../src/modules/identity/password-recovery/password-reset-token.service.js";

import {
    connectTestDatabase,
    disconnectTestDatabase,
} from "./helpers/testDatabase.js";

describe("Password reset token service", () => {
    let user;

    before(async () => {
        await connectTestDatabase();

        await User.init();
        await PasswordResetToken.init();

        user = await User.create({
            email: `password-reset-${Date.now()}@example.com`,
            username: `reset_${Date.now()}`,
            displayName: "Password Reset Test",
            passwordHash: "test-password-hash",
            accountType: "personal",
            status: "active",
            emailVerifiedAt: new Date(),
        });
    });

    after(async () => {
        if (
            mongoose.connection.readyState === 1 &&
            user
        ) {
            await PasswordResetToken.deleteMany({
                userId: user._id,
            });

            await User.deleteOne({
                _id: user._id,
            });
        }

        await disconnectTestDatabase();
    });

    test("creates a secure token and stores only its hash", async () => {
        const result = await createPasswordResetTokenForUser(
            user._id
        );

        assert.equal(result.token.length, 64);
        assert.ok(result.expiresAt > new Date());

        const storedToken = await PasswordResetToken.findOne({
            userId: user._id,
        }).select("+tokenHash");

        assert.ok(storedToken);
        assert.notEqual(storedToken.tokenHash, result.token);

        assert.match(
            storedToken.tokenHash,
            /^[a-f0-9]{64}$/
        );
    });

    test("consumes a valid token exactly once", async () => {
        const result = await createPasswordResetTokenForUser(
            user._id
        );

        const firstUse = await consumePasswordResetTokenForUser(
            result.token
        );

        assert.equal(
            firstUse.toString(),
            user._id.toString()
        );

        const secondUse = await consumePasswordResetTokenForUser(
            result.token
        );

        assert.equal(secondUse, null);
    });

    test("invalidates an older token when a new one is created", async () => {
        const first = await createPasswordResetTokenForUser(
            user._id
        );

        const second = await createPasswordResetTokenForUser(
            user._id
        );

        assert.equal(
            await consumePasswordResetTokenForUser(first.token),
            null
        );

        const userId = await consumePasswordResetTokenForUser(
            second.token
        );

        assert.equal(
            userId.toString(),
            user._id.toString()
        );
    });

    test("rejects malformed tokens", async () => {
        assert.equal(
            await consumePasswordResetTokenForUser("invalid-token"),
            null
        );
    });

    test("rejects expired tokens", async () => {
        const result = await createPasswordResetTokenForUser(
            user._id
        );

        await PasswordResetToken.updateOne(
            { userId: user._id },
            {
                $set: {
                    expiresAt: new Date(Date.now() - 1000),
                },
            }
        );

        assert.equal(
            await consumePasswordResetTokenForUser(result.token),
            null
        );
    });
});
