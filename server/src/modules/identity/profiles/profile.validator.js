
import { z } from "zod";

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

function uniqueValues(value) {
    return new Set(value).size === value.length;
}

export const updateProfileSchema = z.object({
    ageGroup: z.enum(AGE_GROUPS).nullable().optional(),

    interests: z
        .array(z.enum(INTERESTS))
        .max(INTERESTS.length)
        .refine(uniqueValues, {
            message: "Interests must not contain duplicates.",
        })
        .optional(),

    goals: z
        .array(z.enum(GOALS))
        .max(GOALS.length)
        .refine(uniqueValues, {
            message: "Goals must not contain duplicates.",
        })
        .optional(),

    experienceStyle: z.enum(EXPERIENCE_STYLES).nullable().optional(),

    archetype: z.enum(ARCHETYPES).nullable().optional(),

    avatar: z.enum(ARCHETYPES).nullable().optional(),

    onboardingStep: z.number().int().min(0).max(3).optional(),
})
.strict()
.refine(
    (data) => Object.keys(data).length > 0,
    {
        message: "At least one profile field must be provided.",
    }
);
