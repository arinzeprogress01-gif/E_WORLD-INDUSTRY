
import nodemailer from "nodemailer";

import { config } from "../../../../../config/app.config.js";

let transporter;

function getTransporter() {
    if (!transporter) {
        transporter = nodemailer.createTransport({
            host: config.mailtrapHost,
            port: config.mailtrapPort,
            secure: config.mailtrapPort === 465,
            requireTLS: config.mailtrapPort !== 465,

            auth: {
                user: config.mailtrapUsername,
                pass: config.mailtrapPassword,
            },
        });
    }

    return transporter;
}

export async function sendMailtrapEmail(email) {
    const result = await getTransporter().sendMail({
        from: config.emailFrom,
        to: email.to,
        subject: email.subject,
        text: email.text,
        html: email.html,
    });

    return {
        id: result.messageId,
        accepted: result.accepted.length > 0,
    };
}
