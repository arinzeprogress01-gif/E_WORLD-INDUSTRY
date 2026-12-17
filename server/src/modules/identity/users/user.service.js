import AppError from "../../../utils/AppError.js";

import {
    createUser,
    findUserByEmail,
    findUserByUsername,
} from "./user.repository.js";

import { hashPassword } from "../auth/password.service.js";

import {
    assertEmailDeliveryReady,
} from "../notifications/email/email-delivery.service.js";

import {
    resendUserVerificationEmail,
} from "../verification/email-verification.service.js";

export async function registerUser(userData) {
    assertEmailDeliveryReady();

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

    const legalAcceptance = {
        accepted: true,
        termsVersion: userData.legalAcceptance.termsVersion,
        privacyVersion: userData.legalAcceptance.privacyVersion,
        acceptedAt: new Date(),
    };

    try {
        const user = await createUser({
            email: userData.email,
            username: userData.username,
            displayName: userData.displayName,
            passwordHash,
            accountType: userData.accountType,
            status: "pending",
            legalAcceptance,
        });

        await resendUserVerificationEmail(user.email);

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