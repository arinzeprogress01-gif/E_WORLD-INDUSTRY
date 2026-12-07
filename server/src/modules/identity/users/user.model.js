
import mongoose from "mongoose";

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
