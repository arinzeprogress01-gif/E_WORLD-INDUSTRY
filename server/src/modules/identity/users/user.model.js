import mongoose from "mongoose";
import {
    TERMS_VERSION,
    PRIVACY_POLICY_VERSION,
} from "../../legal/legal-versions.js";

const legalAcceptanceSchema = new mongoose.Schema(
    {
        accepted: {
            type: Boolean,
            required: true,
            enum: [true],
        },
        termsVersion: {
            type: String,
            required: true,
            enum: [TERMS_VERSION],
        },
        privacyVersion: {
            type: String,
            required: true,
            enum: [PRIVACY_POLICY_VERSION],
        },
        acceptedAt: {
            type: Date,
            required: true,
        },
    },
    {
        _id: false,
        versionKey: false,
    }
);

const userSchema = new mongoose.Schema(
    {
        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true,
            maxlength: 254,
        },

        username: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true,
            minlength: 3,
            maxlength: 30,
            match: /^[a-z0-9_]+$/,
        },

        displayName: {
            type: String,
            required: true,
            trim: true,
            minlength: 2,
            maxlength: 60,
        },

        passwordHash: {
            type: String,
            required: true,
            select: false,
        },

        accountType: {
            type: String,
            enum: ["personal", "organization"],
            default: "personal",
            required: true,
        },

        status: {
            type: String,
            enum: ["pending", "active", "suspended", "deleted"],
            default: "pending",
            required: true,
        },

        legalAcceptance: {
            type: legalAcceptanceSchema,
            default: undefined,
        },

        emailVerifiedAt: {
            type: Date,
            default: null,
        },

        lastLoginAt: {
            type: Date,
            default: null,
        },
    },
    {
        timestamps: true,
        versionKey: false,
    }
);

userSchema.index({ status: 1, createdAt: -1 });

userSchema.set("toJSON", {
    transform(document, result) {
        delete result.passwordHash;
        delete result.__v;
        return result;
    },
});

const User = mongoose.model("User", userSchema);

export default User;