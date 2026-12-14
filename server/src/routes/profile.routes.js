
import express from "express";

import {
    getMyProfile,
    updateMyProfile,
    completeOnboarding,
    skipOnboarding,
} from "../controllers/profile.controller.js";

import { authenticate } from "../middleware/authenticate.js";
import { validateRequest } from "../middleware/validateRequest.js";
import { requireTrustedOrigin } from "../middleware/requireTrustedOrigin.js";

import {
    updateProfileSchema,
} from "../modules/identity/profiles/profile.validator.js";

const router = express.Router();

router.get(
    "/me",
    authenticate,
    getMyProfile
);

router.patch(
    "/me",
    requireTrustedOrigin,
    authenticate,
    validateRequest(updateProfileSchema),
    updateMyProfile
);

router.post(
    "/onboarding/complete",
    requireTrustedOrigin,
    authenticate,
    completeOnboarding
);

router.post(
    "/onboarding/skip",
    requireTrustedOrigin,
    authenticate,
    skipOnboarding
);

export default router;
