
import assert from "node:assert/strict";
import { describe, test, before, after } from "node:test";
import mongoose from "mongoose";

import EmailVerificationToken from "../src/modules/identity/verification/email-verification-token.model.js";

import {
    createEmailVerificationToken,
    consumeEmailVerificationToken,
} from "../src/modules/identity/verification/email-verification-token.service.js";

import {
    connectTestDatabase,
    disconnectTestDatabase,
} from "./helpers/testDatabase.js";

describe("Email verification token service", () => {
    before(async () => {
        await connectTestDatabase();
        await EmailVerificationToken.init();
    });

    after(async () => {
        if (mongoose.connection.readyState === 1) {
            await EmailVerificationToken.deleteMany({});
        }

        await disconnectTestDatabase();
    });

    test("creates a random token and stores only its hash", async () => {
        const userId = new mongoose.Types.ObjectId();

        const result = await createEmailVerificationToken(userId);

        assert.equal(typeof result.token, "string");
        assert.equal(result.token.length, 64);
        assert.ok(result.expiresAt instanceof Date);
        assert.ok(result.expiresAt.getTime() > Date.now());

        const storedToken = await EmailVerificationToken
            .findOne({ userId })
            .select("+tokenHash");

        assert.ok(storedToken);
        assert.notEqual(storedToken.tokenHash, result.token);
        assert.equal(storedToken.consumedAt, null);
    });

    test("consumes a valid token only once", async () => {
        const userId = new mongoose.Types.ObjectId();

        const result = await createEmailVerificationToken(userId);

        const consumed = await consumeEmailVerificationToken(result.token);

        assert.ok(consumed);
        assert.equal(consumed.userId.toString(), userId.toString());

        const secondAttempt = await consumeEmailVerificationToken(
            result.token
        );

        assert.equal(secondAttempt, null);
    });

    test("rejects an expired token", async () => {
        const userId = new mongoose.Types.ObjectId();

        const result = await createEmailVerificationToken(userId);

        await EmailVerificationToken.updateOne(
            { userId },
            {
                $set: {
                    expiresAt: new Date(Date.now() - 1000),
                },
            }
        );

        const consumed = await consumeEmailVerificationToken(result.token);

        assert.equal(consumed, null);
    });

    test("invalidates an older token when a new one is created", async () => {
        const userId = new mongoose.Types.ObjectId();

        const first = await createEmailVerificationToken(userId);
        const second = await createEmailVerificationToken(userId);

        const firstAttempt = await consumeEmailVerificationToken(first.token);
        const secondAttempt = await consumeEmailVerificationToken(second.token);

        assert.equal(firstAttempt, null);
        assert.ok(secondAttempt);
        assert.equal(secondAttempt.userId.toString(), userId.toString());
    });
});