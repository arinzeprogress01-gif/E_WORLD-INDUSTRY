
import { randomUUID } from "node:crypto";

const MAX_MESSAGES = 100;
const messages = [];

export async function sendDevelopmentEmail(email) {
    const message = {
        id: randomUUID(),
        to: email.to,
        subject: email.subject,
        text: email.text,
        html: email.html,
        createdAt: new Date().toISOString(),
    };

    messages.unshift(message);

    if (messages.length > MAX_MESSAGES) {
        messages.length = MAX_MESSAGES;
    }

    return {
        id: message.id,
        accepted: true,
    };
}

export function getDevelopmentMailboxMessages() {
    return messages.map((message) => ({ ...message }));
}
