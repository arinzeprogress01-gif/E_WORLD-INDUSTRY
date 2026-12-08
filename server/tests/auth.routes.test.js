
import test, { describe } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";

import app from "../src/app.js";

describe("Authentication registration endpoint", () => {
    test("Rejects registration with missing fields", async () => {
        const response = await request(app)
            .post("/api/auth/register")
            .send({});

        assert.equal(response.status, 400);
        assert.equal(response.body.success, false);
        assert.equal(response.body.error.code, "VALIDATION_ERROR");
    });

    test("Rejects registration with mismatched passwords", async () => {
        const response = await request(app)
            .post("/api/auth/register")
            .send({
                email: "test@example.com",
                username: "testuser",
                displayName: "Test User",
                password: "SecurePassword123",
                confirmPassword: "DifferentPassword123",
                accountType: "personal",
            });

        assert.equal(response.status, 400);
        assert.equal(response.body.success, false);
        assert.equal(response.body.error.code, "VALIDATION_ERROR");
    });

    test("Rejects registration with an invalid username", async () => {
        const response = await request(app)
            .post("/api/auth/register")
            .send({
                email: "test@example.com",
                username: "invalid username!",
                displayName: "Test User",
                password: "SecurePassword123",
                confirmPassword: "SecurePassword123",
                accountType: "personal",
            });

        assert.equal(response.status, 400);
        assert.equal(response.body.success, false);
        assert.equal(response.body.error.code, "VALIDATION_ERROR");
    });

    test("Rejects registration with an invalid account type", async () => {
        const response = await request(app)
            .post("/api/auth/register")
            .send({
                email: "test@example.com",
                username: "testuser",
                displayName: "Test User",
                password: "SecurePassword123",
                confirmPassword: "SecurePassword123",
                accountType: "administrator",
            });

        assert.equal(response.status, 400);
        assert.equal(response.body.success, false);
        assert.equal(response.body.error.code, "VALIDATION_ERROR");
    });
});