
import AppError from "../../../utils/AppError.js";

import {
    createUser,
    findUserByEmail,
    findUserByUsername,
} from "./user.repository.js";

import { hashPassword } from "../auth/password.service.js";

export async function registerUser(userData) {
    const existingEmail = await findUserByEmail(userData.email);

    if (existingEmail) {
        throw new AppError(
            "Email or username is already in use.",
            409,
            "ACCOUNT_ALREADY_EXISTS"
        );
    }

    const existingUsername = await findUserByUsername(userData.username);

    if (existingUsername) {
        throw new AppError(
            "Email or username is already in use.",
            409,
            "ACCOUNT_ALREADY_EXISTS"
        );
    }

    const passwordHash = await hashPassword(userData.password);

    try {
        const user = await createUser({
            email: userData.email,
            username: userData.username,
            displayName: userData.displayName,
            passwordHash,
            accountType: userData.accountType,
            status: "pending",
        });

        return user;
    } catch (error) {
        if (error.code === 11000) {
            throw new AppError(
                "Email or username is already in use.",
                409,
                "ACCOUNT_ALREADY_EXISTS"
            );
        }

        throw error;
    }
}
