import express from "express";

import { register } from "../controllers/auth.controller.js";
import { validateRequest } from "../middleware/validateRequest.js";
import { registerUserSchema } from "../modules/identity/users/user.validator.js";

const router = express.Router();

router.post(
    "/register",
    validateRequest(registerUserSchema),
    register
);

export default router;