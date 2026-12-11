
import {
    getDevelopmentMailboxMessages,
} from "../modules/identity/notifications/email/providers/development-mailbox.provider.js";

export function getMailbox(req, res) {
    const messages = getDevelopmentMailboxMessages();

    return res.status(200).json({
        success: true,
        message: "Development mailbox retrieved successfully.",
        data: {
            count: messages.length,
            messages,
        },
        requestId: req.requestId,
    });
}
