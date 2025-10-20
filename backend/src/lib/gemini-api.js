// src/lib/gemini-api.js
import { GoogleGenerativeAI } from "@google/generative-ai";

const geminiApiKey = process.env.GEMINI_API_KEY;
if (!geminiApiKey) {
  throw new Error("GEMINI_API_KEY is not set");
}

const googleAI = new GoogleGenerativeAI(geminiApiKey);
const geminiModel = googleAI.getGenerativeModel({
  model: "gemini-2.0-flash-001",
});

/**
 * Build a prompt for Gemini based on the feature and user message.
 * @param {string} feature - one of:
 *   "summarize-chat" | "summarize-message" | "translate" | "flag-message" | "ask-qa"
 * @param {string} message - user input text
 * @returns {string} prompt
 */
function buildPrompt(feature, message) {
  switch (feature) {
    case "summarize-chat":
      return [
        "You are Chat Summarizer.",
        "Input is a JSON array of chat messages. Each item can include: _id, sender, content, chat, createdAt, updatedAt.",
        "Process the array in chronological order (ascending by createdAt).",
        "Use ONLY the `content` field for the transcript text. You may use `sender` for light attribution if it helps the summary; ignore other fields.",
        "Return STRICT JSON with the EXACT schema:",
        `{
  "gist": "one-sentence overall takeaway",
  "bullets": ["3-8 crisp points"],
  "action_items": ["0-5 actionable next steps (if any)"],
  "sentiment": "positive|neutral|mixed|negative"
}`,
        "Rules:",
        "- Do not include any text outside the JSON.",
        "- If there are no action items, return an empty array for action_items.",
        "- Be concise and faithful to the conversation.",
        "Messages JSON:",
        "```json",
        message,
        "```",
      ].join("\n");

    case "summarize-message":
      return [
        "Summarize the single message below.",
        "Output: one concise sentence followed by 3 short bullets.",
        "No preamble or closing text.",
        "Message:",
        "```",
        message,
        "```",
      ].join("\n");

    /* -------------------- UPDATED: translate-message -------------------- */
    case "translate-message": {
      return [
        "You are a bilingual translator and transliterator.",
        "First, detect the source language of the text.",
        "- If the source language is English: translate the meaning into Hindi but WRITE IT USING THE ENGLISH ALPHABET (Hinglish). Avoid diacritics/IPA; keep it readable (e.g., 'Main theek hoon').",
        "- If the source language is NOT English: translate the text into natural English.",
        "Preserve tone and meaning. Keep code blocks, inline code, names, emojis, and URLs unchanged.",
        "Output ONLY the translation (no notes, no labels, no language names).",
        "Text:",
        "```",
        message,
        "```",
      ].join("\n");
    }

    /* -------------------- UPDATED: flag-message -------------------- */
    case "flag-message":
      return [
        "You are a profanity and slur detector.",
        "Task: analyze the text and determine if it contains any bad words (profanity, obscene terms, or slurs).",
        "Consider simple obfuscations (e.g., extra spaces, punctuation, leetspeak like 'a55', 'sh!t', 'f u c k').",
        "Respond ONLY with STRICT JSON using this schema:",
        `{
  "bad_word_detected": true|false,
  "bad_words": ["list the exact matched terms in lowercase, unique, may be empty if none"]
}`,
        "No explanations, no extra text.",
        "Text:",
        "```",
        message,
        "```",
      ].join("\n");

    /* -------------------- UPDATED: ask-qa (now: generate questions) -------------------- */
    case "ask-qa":
      return [
        "You are a question generator.",
        "Analyze the user's message and produce helpful clarifying/follow-up questions that you would ask next.",
        "Prefer concrete, specific questions. Avoid yes/no when a more precise question helps.",
        "Return ONLY STRICT JSON with this schema:",
        `{
  "questions": [
    "question 1",
    "question 2",
    "question 3"
  ]
}`,
        "Generate 3–6 questions based on the content; fewer if the message is very short.",
        "Do not include any text outside the JSON.",
        "User message:",
        "```",
        message,
        "```",
      ].join("\n");

    default:
      return [
        "You are a helpful assistant. Answer briefly and clearly.",
        "Input:",
        "```",
        message,
        "```",
      ].join("\n");
  }
}

/**
 * Ask Gemini with a prompt derived from (message, feature)
 * @param {string} message
 * @param {string} feature
 * @returns {Promise<string>} raw text response from Gemini
 */
export async function askAI(message, feature) {
  const prompt = buildPrompt(feature, message);
  const result = await geminiModel.generateContent(prompt);
  let text = result.response?.text?.() ?? "";

  // Remove common Markdown fences the model might add
  if (feature === "summarize-chat" || feature === "flag-message" || feature === "ask-qa") {
    text = text.replace(/^```json\s*/i, "").replace(/^```\s*/i, "").replace(/\s*```$/i, "");
  }

  return text;
}
export { buildPrompt };
