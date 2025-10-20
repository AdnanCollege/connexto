"use client";

import AiChatMessagesInput from "./AiChatMessagesInput/AiChatMessagesInput";
import AiMessage from "./AiMessage/AiMessage";
import { IoIosCloseCircle } from "react-icons/io";
import styles from "./AiSideBar.module.css";
import { useState, useCallback, useEffect, useRef } from "react";

/* ------------------ PLAIN TEXT NORMALIZER ------------------ */
const stripFences = (s = "") =>
  s.trim().replace(/^```json\s*/i, "").replace(/^```\s*/i, "").replace(/\s*```$/i, "");

const scrubToPlain = (s = "") =>
  s
    .replace(/[{}\[\]]/g, " ")
    .replace(/"\w+"\s*:\s*/g, "") // drop keys like "gist":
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
  const pieces = [];

  if (typeof obj.gist === "string" && obj.gist.trim()) pieces.push(obj.gist.trim());
  if (Array.isArray(obj.bullets)) pieces.push(...obj.bullets.filter((x) => typeof x === "string"));
  if (Array.isArray(obj.action_items))
    pieces.push(...obj.action_items.filter((x) => typeof x === "string"));
  // sentiment intentionally ignored

  if (pieces.length) return joinValues(pieces);
  try {
    return scrubToPlain(JSON.stringify(obj));
  } catch {
    return "";
  }
};

const parseStructuredText = (s) => {
  const clean = stripFences(s);

  // If already plain prose, return as is
  if (!/[{\[\]]/.test(clean) && !/"gist"|gist:|bullets|action_items|sentiment/i.test(clean)) {
    return clean.trim();
  }

  // Try JSON
  try {
    const obj = JSON.parse(clean);
    return objectToPlain(obj);
  } catch {
    // fall through
  }

  // Harvest from broken JSON
  const lines = [];
  const gist = clean.match(/["']?gist["']?\s*:\s*["']([^"']+)["']/i)?.[1];
  if (gist) lines.push(gist);

  const pickList = (label) => {
    const m = clean.match(new RegExp(`["']?${label}["']?\\s*:\\s*\\[(.*?)\\]`, "is"));
    if (!m) return [];
    return (
      m[1]
        .match(/"([^"]+)"|'([^']+)'/g)
        ?.map((t) => t.replace(/^["']|["']$/g, "")) || []
    );
  };
  lines.push(...pickList("bullets"), ...pickList("action_items"));

  if (lines.length) return joinValues(lines);
  return scrubToPlain(clean);
};

const toPlain = (payload) => {
  if (payload == null) return "";
  if (typeof payload === "string") return parseStructuredText(payload);
  if (typeof payload === "object") {
    // If shape is { content: ... }
    if ("content" in payload) {
      const c = payload.content;
      return typeof c === "string" ? parseStructuredText(c) : objectToPlain(c);
    }
    return objectToPlain(payload);
  }
  return String(payload);
};
/* ----------------------------------------------------------- */

const AiSideBar = ({ isMenuClicked, setIsMenuClicked }) => {
  const [aiAndUserChat, setAiAndUserChat] = useState([
    { id: 1, name: "Guest", message: "When was Newton Born?", isUser: true },
    { id: 2, name: "AI", message: "4 January 1643", isUser: false },
  ]);

  // NEW: bottom anchor to auto-scroll
  const endRef = useRef(null);
  useEffect(() => {
    // scroll after each render that changes the list (and when sidebar opens)
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [aiAndUserChat, isMenuClicked]);

  // Convert whatever child sends into your bubble shape — ALWAYS PLAIN TEXT
  const normalizeToBubble = useCallback((payload, idHint) => {
    const role = typeof payload === "object" && payload ? payload.role : undefined;
    const isUser = role ? role !== "assistant" : typeof payload === "string";
    const name = isUser ? "Guest" : "AI";
    const content = toPlain(payload); // <- THE FIX

    return {
      id: idHint,
      name,
      message: content, // plain string only
      isUser,
    };
  }, []);

  const handleSendMessageToAI = useCallback(
    (payload) => {
      const last = aiAndUserChat[aiAndUserChat.length - 1];
      const nextId = last ? last.id + 1 : 1;
      const bubble = normalizeToBubble(payload, nextId);
      setAiAndUserChat((prev) => [...prev, bubble]);
    },
    [aiAndUserChat, normalizeToBubble]
  );

  return (
    <section
      className={`${styles.container__aisidebar} ${
        isMenuClicked ? styles.show__aisidebar : styles.hide__aisidebar
      }`}
    >
      <div className={`${styles.wrapper__aisidebar}`}>
        <IoIosCloseCircle onClick={() => setIsMenuClicked(false)} className={`${styles.menu__close}`} />
        <h3>Your AI Partner</h3>

        <div className={`${styles.ai__chatmessages__container}`}>
          {aiAndUserChat.length > 0 &&
            aiAndUserChat.map((m) => <AiMessage key={m.id} message={m} isUser={m.isUser} />)}
          {/* anchor for auto-scroll */}
          <div ref={endRef} />
        </div>

        <AiChatMessagesInput onSend={handleSendMessageToAI} />
      </div>
    </section>
  );
};

export default AiSideBar;
