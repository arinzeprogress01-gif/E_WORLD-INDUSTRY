
import test, { describe, before, after } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import mongoose from "mongoose";
import { randomUUID } from "node:crypto";

import app from "../src/app.js";
import User from "../src/modules/identity/users/user.model.js";
import { verifyPassword } from "../src/modules/identity/auth/password.service.js";
import {
    connectTestDatabase,
    disconnectTestDatabase,
} from "./helpers/testDatabase.js";

const runId = randomUUID().replaceAll("-", "").slice(0, 12);

const createdEmails = [];
const createdUsernames = [];

function makeUser(label) {
    const email = `${label}.${runId}@example.com`;

    const safeLabel = label
        .replace(/[^a-z0-9_]/gi, "")
        .slice(0, 8);

    const username = `ew_${runId}_${safeLabel}`;

    return {
        email,
        username,
        displayName: "E-WORLD Test User",
        password: "SecurePassword123",
        confirmPassword: "SecurePassword123",
        accountType: "personal",
        legalAcceptance: {
    accepted: true,
    termsVersion: "1.0.0",
    privacyVersion: "1.0.0",
},
    };
}

async function registerUser(payload) {
    createdEmails.push(payload.email);
    createdUsernames.push(payload.username);

    return request(app)
        .post("/api/auth/register")
        .send(payload);
}

describe("Registration database integration", () => {
    before(async () => {
        await connectTestDatabase();
        await User.init();
    });

    after(async () => {
        if (mongoose.connection.readyState === 1) {
            if (createdEmails.length || createdUsernames.length) {
                await User.deleteMany({
                    $or: [
                        { email: { $in: createdEmails } },
                        { username: { $in: createdUsernames } },
                    ],
                });
            }
        }

        await disconnectTestDatabase();
    });

    test("Creates a personal account with pending status", async () => {
        const payload = makeUser("personal");
        delete payload.accountType;

        const response = await registerUser(payload);

        assert.equal(response.status, 201);
        assert.equal(response.body.success, true);
        assert.equal(response.body.data.user.accountType, "personal");
        assert.equal(response.body.data.user.status, "pending");
        assert.equal(response.body.data.user.email, payload.email);
    });

    test("Creates an organization account", async () => {
        const payload = {
            ...makeUser("organization"),
            accountType: "organization",
        };

        const response = await registerUser(payload);

        assert.equal(response.status, 201);
        assert.equal(response.body.data.user.accountType, "organization");
        assert.equal(response.body.data.user.status, "pending");
    });

    test("Stores a password hash instead of the original password", async () => {
        const payload = makeUser("passwordcheck");

        const response = await registerUser(payload);

        assert.equal(response.status, 201);

        const storedUser = await User.findById(
            response.body.data.user.id
        ).select("+passwordHash");

        assert.ok(storedUser);
        assert.notEqual(storedUser.passwordHash, payload.password);

        assert.equal(
            await verifyPassword(payload.password, storedUser.passwordHash),
            true
        );
    });

    test("Rejects an email address already registered", async () => {
        const first = makeUser("duplicateemail");

        const second = {
            ...makeUser("differentuser"),
            email: first.email,
        };

        const firstResponse = await registerUser(first);
        const secondResponse = await registerUser(second);

        assert.equal(firstResponse.status, 201);
        assert.equal(secondResponse.status, 409);
        assert.equal(secondResponse.body.error.code, "ACCOUNT_ALREADY_EXISTS");
    });

    test("Rejects a username already registered", async () => {
        const first = makeUser("dupeuser");

        const second = {
            ...makeUser("differentemail"),
            username: first.username,
        };

        const firstResponse = await registerUser(first);
        const secondResponse = await registerUser(second);

        assert.equal(firstResponse.status, 201);
        assert.equal(secondResponse.status, 409);
        assert.equal(secondResponse.body.error.code, "ACCOUNT_ALREADY_EXISTS");
    });

    test("Normalizes email and username before saving", async () => {
        const payload = makeUser("normalization");

        payload.email = `  ${payload.email.toUpperCase()}  `;
        payload.username = `  ${payload.username.toUpperCase()}  `;

        const response = await registerUser(payload);

        assert.equal(response.status, 201);

        assert.equal(
            response.body.data.user.email,
            payload.email.trim().toLowerCase()
        );

        assert.equal(
            response.body.data.user.username,
            payload.username.trim().toLowerCase()
        );
    });
});