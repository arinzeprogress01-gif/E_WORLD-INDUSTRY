import { Router } from "express";
import { z } from "zod";
import { authenticate } from "../middleware/authenticate.js";
import { requireTrustedOrigin } from "../middleware/requireTrustedOrigin.js";
import { validateRequest } from "../middleware/validateRequest.js";
import { createHistory, deleteHistoryItem, getHistoryItem, listHistory } from "../controllers/safesign.controller.js";

const router = Router();
router.use(authenticate);
const schema = z.object({
  action: z.enum(["transaction_verify", "payment_match", "token_security", "link_scan", "wallet_check", "sign_guard"]),
  title: z.string().trim().min(1).max(180),
  network: z.string().max(40).optional(),
  input: z.record(z.string(), z.unknown()).default({}),
  result: z.record(z.string(), z.unknown()),
});
router.get("/history", listHistory);
router.post("/history", requireTrustedOrigin, validateRequest(schema), createHistory);
router.get("/history/:id", getHistoryItem);
router.delete("/history/:id", requireTrustedOrigin, deleteHistoryItem);
export default router;
