
import mongoose from "mongoose";

const emailVerificationTokenSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },

        tokenHash: {
            type: String,
            required: true,
            unique: true,
            select: false,
        },

        expiresAt: {
            type: Date,
            required: true,
        },

        consumedAt: {
            type: Date,
            default: null,
        },
    },
    {
        timestamps: true,
        versionKey: false,
    }
);

emailVerificationTokenSchema.index({
    userId: 1,
    consumedAt: 1,
});

emailVerificationTokenSchema.index(
    { expiresAt: 1 },
    { expireAfterSeconds: 0 }
);

const EmailVerificationToken = mongoose.model(
    "EmailVerificationToken",
    emailVerificationTokenSchema
);

export default EmailVerificationToken;