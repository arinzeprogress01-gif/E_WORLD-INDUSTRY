import { registerUser } from "../modules/identity/users/user.service.js";

export async function register(req, res) {
    const user = await registerUser(req.validatedBody);

    return res.status(201).json({
        success: true,
        message: "Your E-WORLD account has been created. Please verify your email.",
        data: {
            user: {
                id: user._id,
                email: user.email,
                username: user.username,
                displayName: user.displayName,
                accountType: user.accountType,
                status: user.status,
                emailVerifiedAt: user.emailVerifiedAt,
                createdAt: user.createdAt,
            },
        },
        requestId: req.requestId,
    });
}