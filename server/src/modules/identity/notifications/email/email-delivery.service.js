
import AppError from "../../../../utils/AppError.js";
import { config } from "../../../../config/app.config.js";

import {
    sendDevelopmentEmail,
} from "./providers/development-mailbox.provider.js";

export function assertEmailDeliveryReady() {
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
}

export async function sendEmail(email) {
    assertEmailDeliveryReady();

    if (config.emailProvider === "development-mailbox") {
        return sendDevelopmentEmail(email);
    }

    throw new AppError(
        "No email delivery provider is available.",
        503,
        "EMAIL_DELIVERY_NOT_AVAILABLE"
    );
}
