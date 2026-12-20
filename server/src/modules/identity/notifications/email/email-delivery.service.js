
import AppError from "../../../../utils/AppError.js";
import { config } from "../../../../config/app.config.js";

import {
    sendDevelopmentEmail,
} from "./providers/development-mailbox.provider.js";

import {
    sendMailtrapEmail,
} from "./providers/mailtrap.provider.js";

export function assertEmailDeliveryReady() {
    // Integration tests always use the in-memory development mailbox.
    if (config.nodeEnv === "test") {
        return;
    }

    if (config.emailProvider === "development-mailbox") {
        if (config.isProduction) {
            throw new AppError(
                "The development mailbox cannot be used in production.",
                503,
                "EMAIL_DELIVERY_NOT_CONFIGURED"
            );
        }

        return;
    }

    if (config.emailProvider === "mailtrap") {
        if (
            !config.mailtrapHost ||
            !config.mailtrapUsername ||
            !config.mailtrapPassword ||
            !config.emailFrom
        ) {
            throw new AppError(
                "Mailtrap email configuration is incomplete.",
                503,
                "EMAIL_DELIVERY_NOT_CONFIGURED"
            );
        }

        return;
    }

    if (config.emailProvider === "resend") {
        if (!config.resendApiKey || !config.emailFrom) {
            throw new AppError(
                "Resend email configuration is incomplete.",
                503,
                "EMAIL_DELIVERY_NOT_CONFIGURED"
            );
        }

        throw new AppError(
            "Resend delivery has not been connected yet.",
            503,
            "EMAIL_PROVIDER_NOT_CONNECTED"
        );
    }

    throw new AppError(
        "No supported email provider is configured.",
        503,
        "EMAIL_DELIVERY_NOT_AVAILABLE"
    );
}

export async function sendEmail(email) {
    assertEmailDeliveryReady();

    // Never send real emails during automated tests.
    if (config.nodeEnv === "test") {
        return sendDevelopmentEmail(email);
    }

    if (config.emailProvider === "development-mailbox") {
        return sendDevelopmentEmail(email);
    }

    if (config.emailProvider === "mailtrap") {
        try {
            return await sendMailtrapEmail(email);
        } catch (error) {
            console.error("Mailtrap delivery diagnostic:", {
                code: error.code,
                command: error.command,
                responseCode: error.responseCode,
                response: error.response,
            });

            throw new AppError(
                "Email delivery failed. Please try again later.",
                502,
                "EMAIL_DELIVERY_FAILED"
            );
        }
    }

    throw new AppError(
        "No email delivery provider is available.",
        503,
        "EMAIL_DELIVERY_NOT_AVAILABLE"
    );
}
