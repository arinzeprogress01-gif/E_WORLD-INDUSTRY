
import express from "express";

import {
    register,
    login,
    refresh,
    logout,
} from "../controllers/auth.controller.js";

import { validateRequest } from "../middleware/validateRequest.js";
import { requireTrustedOrigin } from "../middleware/requireTrustedOrigin.js";

import { registerUserSchema } from "../modules/identity/users/user.validator.js";
import { loginSchema } from "../modules/identity/auth/login.validator.js";

const router = express.Router();

router.post(
    "/register",
    validateRequest(registerUserSchema),
    register
);

router.post(
    "/login",
    validateRequest(loginSchema),
    login
);

router.post(
    "/refresh",
    requireTrustedOrigin,
    refresh
);

router.post(
    "/logout",
    requireTrustedOrigin,
    logout
);

export default router;
