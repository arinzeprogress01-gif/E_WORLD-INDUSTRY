
import bcrypt from "bcrypt";

const SALT_ROUNDS = 12;
const MAX_PASSWORD_BYTES = 72;

export async function hashPassword(password) {
    if (typeof password !== "string" || password.length < 12) {
        throw new Error("Password must contain at least 12 characters.");
    }

    if (Buffer.byteLength(password, "utf8") > MAX_PASSWORD_BYTES) {
        throw new Error("Password must not exceed 72 bytes.");
    }

    return bcrypt.hash(password, SALT_ROUNDS);
}

export async function verifyPassword(password, passwordHash) {
    if (
        typeof password !== "string" ||
        typeof passwordHash !== "string" ||
        !passwordHash ||
        Buffer.byteLength(password, "utf8") > MAX_PASSWORD_BYTES
    ) {
        return false;
    }

    return bcrypt.compare(password, passwordHash);
}
