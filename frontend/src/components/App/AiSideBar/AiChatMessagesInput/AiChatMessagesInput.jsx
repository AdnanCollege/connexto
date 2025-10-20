"use client";

import { useSelector } from "react-redux";
import { useState, useEffect } from "react";
import { BsSend } from "react-icons/bs";
import styles from "./AiChatMessagesInput.module.css";
import { ENDPOINT_API } from "../../../../lib/utils";

/* -------- same normalizer (smaller surface) -------- */
const stripFences = (s = "") =>
  s.trim().replace(/^```json\s*/i, "").replace(/^```\s*/i, "").replace(/\s*```$/i, "");

const scrubToPlain = (s = "") =>
  s
    .replace(/[{}\[\]]/g, " ")
    .replace(/"\w+"\s*:\s*/g, "")
    .replace(/\s+/g, " ")
    .replace(/^"+|"+$/g, "")
    .trim();

const joinValues = (arr) =>
  arr
    .map((x) => (typeof x === "string" ? x.trim() : ""))
    .filter(Boolean)
    .join(" ");

const objectToPlain = (obj) => {
  if (!obj || typeof obj !== "object") return "";
  const parts = [];
  if (typeof obj.gist === "string" && obj.gist.trim()) parts.push(obj.gist.trim());
  if (Array.isArray(obj.bullets)) parts.push(...obj.bullets.filter((x) => typeof x === "string"));
  if (Array.isArray(obj.action_items))
    parts.push(...obj.action_items.filter((x) => typeof x === "string"));
  if (parts.length) return joinValues(parts);
  try {
    return scrubToPlain(JSON.stringify(obj));
  } catch {
    return "";
  }
};

const parseStructuredText = (s) => {
  const clean = stripFences(s);
  try {
    const obj = JSON.parse(clean);
    return objectToPlain(obj);
  } catch {
    // fall through
  }
  return scrubToPlain(clean);
};

const toPlain = (payload) => {
  if (payload == null) return "";
  if (typeof payload === "string") return parseStructuredText(payload);
  if (typeof payload === "object") {
    if ("content" in payload) {
      const c = payload.content;
      return typeof c === "string" ? parseStructuredText(c) : objectToPlain(c);
    }
    return objectToPlain(payload);
  }
  return String(payload);
};
/* --------------------------------------------------- */

const AiChatMessagesInput = ({ onSend }) => {
  const [aiChatInput, setAiChatInput] = useState("");
  const [loading, setLoading] = useState(false);

  const { message, feature, version } = useSelector((state) => state.ai || {});

  useEffect(() => {
    if (message !== undefined && message !== null) {
      setAiChatInput(typeof message === "string" ? message : toPlain(message));
    }
  }, [version]);

  const handleSubmitMessage = async (e) => {
    e.preventDefault();
    const text = (aiChatInput || "").trim();
    if (!text) return;

    onSend?.({ role: "user", content: text, feature });
    setAiChatInput("");

    setLoading(true);
    try {
      const res = await fetch(`${ENDPOINT_API}/ai/ask-ai`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ feature, message: text }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.message || `Request failed (${res.status})`);

      // Whatever backend sends (object or string) -> force to plain text
      const aiTextRaw = data?.content ?? data;
      const aiTextPlain = toPlain(aiTextRaw);

      onSend?.({ role: "assistant", content: aiTextPlain, feature });
    } catch (err) {
      onSend?.({
        role: "assistant",
        content: `Sorry — I couldn't complete that. ${err?.message || ""}`.trim(),
        feature,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmitMessage} className={styles.chat__messages__input__container}>
      {feature && (
        <div className={styles.container__label}>
          <span className={styles.label__feature}>{feature}</span>
          <span></span>
        </div>
      )}

      <div className={styles.input__ai}>
        <input
          value={aiChatInput}
          placeholder="Type a message.."
          onChange={(e) => setAiChatInput(e.target.value)}
          type="text"
          name="message"
          disabled={loading}
        />
        <button type="submit" disabled={loading}>
          <BsSend className={styles.btn__send} />
        </button>
      </div>

      {loading && <div className={styles.hint__row}>Thinking…</div>}
    </form>
  );
};

export default AiChatMessagesInput;
