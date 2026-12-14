
import {
    findOrCreateProfile,
    updateProfileByUserId,
} from "./profile.repository.js";

export async function getMyProfile(userId) {
    return findOrCreateProfile(userId);
}

export async function updateMyProfile(userId, updates) {
    const profile = await findOrCreateProfile(userId);

    const profileUpdates = { ...updates };

    // Save onboarding progress without reopening completed or skipped onboarding.
    if (
        profileUpdates.onboardingStep !== undefined &&
        !["completed", "skipped"].includes(profile.onboardingStatus)
    ) {
        profileUpdates.onboardingStatus = "in_progress";
    }

    return updateProfileByUserId(userId, profileUpdates);
}

export async function completeOnboarding(userId) {
    await findOrCreateProfile(userId);

    return updateProfileByUserId(userId, {
        onboardingStatus: "completed",
        onboardingStep: 3,
        onboardingCompletedAt: new Date(),
        onboardingSkippedAt: null,
    });
}

export async function skipOnboarding(userId) {
    await findOrCreateProfile(userId);

    return updateProfileByUserId(userId, {
        onboardingStatus: "skipped",
        onboardingSkippedAt: new Date(),
        onboardingCompletedAt: null,
    });
}
