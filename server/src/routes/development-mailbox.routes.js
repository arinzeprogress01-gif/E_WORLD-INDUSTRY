
import express from "express";
import { getMailbox } from "../controllers/development-mailbox.controller.js";

const router = express.Router();

router.get("/", getMailbox);

export default router;
