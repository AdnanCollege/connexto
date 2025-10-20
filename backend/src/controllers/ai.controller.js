// src/controllers/ai.controller.js
import { askAI } from "../lib/gemini-api.js";

/**
 * POST /api/ai/ask-ai
 * body: { feature: string, message: string }
 */
export const getAIResponse = async (req, res, next) => {
  try {
    const { feature, message } = req.body || {};
    if (!feature || !message || !feature.trim() || !message.trim()) {
      return res.status(400).json({ message: "Invalid data: provide 'feature' and 'message'." });
    }

    const content = await askAI(message, feature);
    console.log("content: ", content);
    
    return res.status(200).json({ content });
  } catch (err) {
    console.error("getAIResponse error:", err);
    return res.status(500).json({ message: "AI request failed" });
  }
};

// Convenience endpoints if you want them later (all POST):
export const getSummaryForChat = async (req, res) => {
  const { message } = req.body || {};
  if (!message?.trim()) return res.status(400).json({ message: "message required" });
  const content = await askAI(message, "summarize-chat");
  return res.status(200).json({ content });
};

export const getSummaryForMessage = async (req, res) => {
  const { message } = req.body || {};
  if (!message?.trim()) return res.status(400).json({ message: "message required" });
  const content = await askAI(message, "summarize-message");
  return res.status(200).json({ content });
};

export const getTranslatedMessage = async (req, res) => {
  const { message } = req.body || {};
  if (!message?.trim()) return res.status(400).json({ message: "message required" });
  const content = await askAI(message, "translate");
  return res.status(200).json({ content });
};

export const checkMessageFlag = async (req, res) => {
  const { message } = req.body || {};
  if (!message?.trim()) return res.status(400).json({ message: "message required" });
  const content = await askAI(message, "flag-message");

  // Try to parse JSON result; fall back to raw text if not strict JSON
  try {
    const parsed = JSON.parse(content);
    return res.status(200).json(parsed);
  } catch {
    return res.status(200).json({ raw: content });
  }
};

export const getAnswersFromDoc = async (req, res) => {
  // You can route here later with a doc context; for now this uses ask-qa
  const { message } = req.body || {};
  if (!message?.trim()) return res.status(400).json({ message: "message required" });
  const content = await askAI(message, "ask-qa");
  return res.status(200).json({ content });
};
