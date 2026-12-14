
import {
    getMyProfile as getMyProfileService,
    updateMyProfile as updateMyProfileService,
    completeOnboarding as completeOnboardingService,
    skipOnboarding as skipOnboardingService,
} from "../modules/identity/profiles/profile.service.js";

export async function getMyProfile(req, res) {
    const profile = await getMyProfileService(req.auth.userId);

    return res.status(200).json({
        success: true,
        message: "Profile retrieved successfully.",
        data: { profile },
        requestId: req.requestId,
    });
}

export async function updateMyProfile(req, res) {
    const profile = await updateMyProfileService(
        req.auth.userId,
        req.validatedBody
    );

    return res.status(200).json({
        success: true,
        message: "Profile updated successfully.",
        data: { profile },
        requestId: req.requestId,
    });
}

export async function completeOnboarding(req, res) {
    const profile = await completeOnboardingService(req.auth.userId);

    return res.status(200).json({
        success: true,
        message: "Onboarding completed successfully.",
        data: { profile },
        requestId: req.requestId,
    });
}

export async function skipOnboarding(req, res) {
    const profile = await skipOnboardingService(req.auth.userId);

    return res.status(200).json({
        success: true,
        message: "Onboarding skipped successfully.",
        data: { profile },
        requestId: req.requestId,
    });
}
