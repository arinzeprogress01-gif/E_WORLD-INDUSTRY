
import express from "express";
import {
  checkHealth,
  checkReadiness,
} from "../controllers/health.controller.js";

const router = express.Router();

router.get("/", checkHealth);
router.get("/ready", checkReadiness);

export default router;