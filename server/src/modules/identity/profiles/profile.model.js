
import mongoose from "mongoose";

const AGE_GROUPS = [
    "Under 13",
    "13–17",
    "18+",
];

const INTERESTS = [
    "Technology",
    "Science",
    "Business",
    "Art & Design",
    "Music",
    "Gaming",
    "Sports",
    "Learning",
    "Entertainment",
    "Community",
    "Fashion",
    "Travel",
];

const GOALS = [
    "Learn new skills",
    "Meet people",
    "Find opportunities",
    "Build a business",
    "Create things",
    "Stay informed",
    "Relax and explore",
];

const EXPERIENCE_STYLES = [
    "Calm & minimal",
    "Creative & expressive",
    "Dynamic & exploratory",
    "Focused & productive",
];

const ARCHETYPES = [
    "explorer",
    "creator",
    "thinker",
    "athlete",
    "dreamer",
    "robot",
];

const profileSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            immutable: true,
        },

        ageGroup: {
            type: String,
            enum: AGE_GROUPS,
            default: null,
        },

        interests: {
            type: [{
                type: String,
                enum: INTERESTS,
            }],
            default: [],
        },

        goals: {
            type: [{
                type: String,
                enum: GOALS,
            }],
            default: [],
        },

        experienceStyle: {
            type: String,
            enum: EXPERIENCE_STYLES,
            default: null,
        },

        // Explicit onboarding identity; kept separate from the member's visual avatar preset.
        archetype: {
            type: String,
            enum: ARCHETYPES,
            default: null,
        },

        avatar: {
            type: String,
            enum: ARCHETYPES,
            default: null,
        },

        // Shared member identity image used consistently across E-WORLD worlds.
        avatarAssetId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "SocialMediaAsset",
            default: null,
        },

        onboardingStatus: {
            type: String,
            enum: [
                "not_started",
                "in_progress",
                "completed",
                "skipped",
            ],
            default: "not_started",
        },

        onboardingStep: {
            type: Number,
            min: 0,
            max: 3,
            default: 0,
        },

        onboardingCompletedAt: {
            type: Date,
            default: null,
        },

        onboardingSkippedAt: {
            type: Date,
            default: null,
        },
    },
    {
        timestamps: true,
        versionKey: false,
    }
);

profileSchema.index(
    { userId: 1 },
    { unique: true }
);

const Profile = mongoose.model("Profile", profileSchema);

export default Profile;
