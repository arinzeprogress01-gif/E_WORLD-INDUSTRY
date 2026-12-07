
import test from "node:test";
import assert from "node:assert/strict";

import {
    hashPassword,
    verifyPassword,
} from "../src/modules/identity/auth/password.service.js";

test("Password hashing produces a secure hash", async () => {
    const password = "EWorld-Secure-Password-2026!";
    const passwordHash = await hashPassword(password);

    assert.notEqual(passwordHash, password);
    assert.ok(passwordHash.startsWith("$2"));
});

test("Correct password passes verification", async () => {
    const password = "EWorld-Secure-Password-2026!";
    const passwordHash = await hashPassword(password);

    assert.equal(
        await verifyPassword(password, passwordHash),
        true
    );
});

test("Incorrect password fails verification", async () => {
    const passwordHash = await hashPassword(
        "EWorld-Secure-Password-2026!"
    );

    assert.equal(
        await verifyPassword("Wrong-Password-2026!", passwordHash),
        false
    );
});

test("Passwords shorter than 12 characters are rejected", async () => {
    await assert.rejects(
        hashPassword("short"),
        /at least 12 characters/
    );
});
