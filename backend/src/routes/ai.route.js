// src/routes/ai.routes.js
import express from "express";
import { protectRoute } from "../middleware/auth.middleware.js";
import {
  checkMessageFlag,
  getAIResponse,
  getAnswersFromDoc,
  getSummaryForChat,
  getSummaryForMessage,
  getTranslatedMessage,
} from "../controllers/ai.controller.js";

const router = express.Router();

// Use POST for body payloads
// router.post("/ask-ai", protectRoute, getAIResponse);
router.post("/ask-ai", getAIResponse);
router.post("/summarize-ai", protectRoute, getSummaryForChat);
router.post("/summarize-message", protectRoute, getSummaryForMessage);
router.post("/translate-message", protectRoute, getTranslatedMessage);
router.post("/flag-message", protectRoute, checkMessageFlag);
router.post("/ask-doc", protectRoute, getAnswersFromDoc);

export default router;
