
import test, { describe, before, after } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import mongoose from "mongoose";
import { randomUUID } from "node:crypto";

import app from "../src/app.js";
import User from "../src/modules/identity/users/user.model.js";
import EmailVerificationToken from "../src/modules/identity/verification/email-verification-token.model.js";

import {
    getDevelopmentMailboxMessages,
} from "../src/modules/identity/notifications/email/providers/development-mailbox.provider.js";

import {
    connectTestDatabase,
    disconnectTestDatabase,
} from "./helpers/testDatabase.js";

const runId = randomUUID().replaceAll("-", "").slice(0, 12);

const createdUserIds = [];

describe("Email delivery integration", () => {
    before(async () => {
        await connectTestDatabase();
        await User.init();
        await EmailVerificationToken.init();
    });

    after(async () => {
        if (mongoose.connection.readyState === 1 && createdUserIds.length) {
            await EmailVerificationToken.deleteMany({
                userId: { $in: createdUserIds },
            });

            await User.deleteMany({
                _id: { $in: createdUserIds },
            });
        }

        await disconnectTestDatabase();
    });

    test("registration captures a complete verification email", async () => {
        const email = `emailtest.${runId}@example.com`;

        const response = await request(app)
            .post("/api/auth/register")
            .send({
                email,
                username: `ew_email_${runId}`,
                displayName: "Email Delivery Test",
                password: "SecurePassword123",
                confirmPassword: "SecurePassword123",
                accountType: "personal",
            });

        assert.equal(response.status, 201);
        assert.equal(response.body.success, true);

        const userId = response.body.data.user.id;
        createdUserIds.push(new mongoose.Types.ObjectId(userId));

        assert.equal(response.body.data.user.status, "pending");

        const messages = getDevelopmentMailboxMessages();

        const message = messages.find(
            (item) => item.to === email
        );

        assert.ok(message, "Verification email should be captured.");

        assert.equal(
            message.subject,
            "Verify your E-WORLD account"
        );

        assert.ok(
            message.text.includes("Welcome to E-WORLD")
        );

        assert.ok(
            message.html.includes("Verify Email Address")
        );

        const tokenMatch = message.text.match(
            /verify-email\?token=([A-Za-z0-9_-]{64})/
        );

        assert.ok(
            tokenMatch,
            "Email should contain a valid verification token."
        );

        assert.ok(
            message.html.includes(tokenMatch[1]),
            "HTML email should contain the same verification token."
        );

        const mailboxResponse = await request(app)
            .get("/api/dev/mailbox");

        assert.equal(mailboxResponse.status, 200);
        assert.equal(mailboxResponse.body.success, true);

        assert.ok(
            mailboxResponse.body.data.messages.some(
                (item) => item.to === email
            )
        );
    });
});
