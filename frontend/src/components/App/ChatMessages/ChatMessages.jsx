"use client";

import { MdMenuOpen } from "react-icons/md";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { useDispatch, useSelector } from "react-redux";
import { IoEye, IoArrowBackOutline } from "react-icons/io5";
import io from "socket.io-client";

const Message = lazy(() => import("./Message/Message.jsx"));
const EmptyChatMessages = lazy(() =>
  import("./EmptyChatMessages/EmptyChatMessages.jsx")
);
const ModalPortal = lazy(() => import("../../../ui/Modal/Modal.jsx"));
const GroupChatForm = lazy(() => import("../GroupChatForm/GroupChatForm.jsx"));
const ChatMessageInput = lazy(() =>
  import("./ChatMessageInput/ChatMessageInput.jsx")
);
import SpinnerOverlay from "../../../ui/Spinner/SpinnerOverlay/SpinnerOverlay.jsx";

import styles from "./ChatMessages.module.css";

import { myChatThunk } from "../../../store/thunks/myChatThunk .js";
import {
  handleGoToChats,
  handlePushLatestMessage,
} from "../../../store/slices/chatSlice.js";
import { useFetch } from "../../../hooks/useFetch.js";
import { handleAddNotification } from "../../../store/slices/notificationSlice.js";
import { ENDPOINT, ENDPOINT_API } from "../../../lib/utils.js";

import { setAiChatMessage } from "../../../store/slices/aiSlice.js";

const ChatMessages = ({ setIsMenuClicked }) => {
  const [isThreeDotClicked, setIsThreeDotClicked] = useState(false);
  const [summarizeLoading, setSummarizeLoading] = useState(false);
  const [summarizeError, setSummarizeError] = useState("");

  // --- NEW: toast state ---
  const [toast, setToast] = useState({ show: false, text: "" });
  const toastTimerRef = useRef(null);
  const showToast = (text, ms = 3000) => {
    // clear any running timer
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ show: true, text });
    toastTimerRef.current = setTimeout(() => {
      setToast({ show: false, text: "" });
      toastTimerRef.current = null;
    }, ms);
  };
  useEffect(() => () => toastTimerRef.current && clearTimeout(toastTimerRef.current), []);

  const socketRef = useRef();
  const { activeChat, goToChat } = useSelector((state) => state.chats);
  const { notifications } = useSelector((state) => state.notifications);
  const { user } = useSelector((state) => state.isAuth);

  const [socketConnected, setSocketConnected] = useState(false);

  const [draft, setDraft] = useState({});
  const [messages, setMessages] = useState({});

  const [showModal, setShowModal] = useState(false);
  const [selectedChat, setSelectedChat] = useState("");

  const currentChatMessages = messages[activeChat?._id] || [];

  const bottomRef = useRef();

  const dispatch = useDispatch();
  const { fetchData } = useFetch();

  const loggedUserId = user?._id;
  const chatPartner =
    activeChat &&
    activeChat.users &&
    activeChat?.users?.find((u) => u._id !== loggedUserId);

  const [selectedDoc, setSelectedDoc] = useState(null);

  useEffect(() => {
    socketRef.current = io(ENDPOINT);
    socketRef.current.emit("setup", user);
    socketRef.current.on("connected", () => setSocketConnected(true));
    return () => socketRef.current.disconnect();
  }, []);

  const handleClickShowThreeDots = (e) => {
    e.stopPropagation();
    setIsThreeDotClicked(true);
  };
  const handleClickHideThreeDots = (e) => {
    e.stopPropagation();
    setIsThreeDotClicked(false);
  };
  const handleClickOpenOptions = (e) => {
    e.stopPropagation();
    setIsThreeDotClicked(true);
  };

  useEffect(() => {
    if (!activeChat) return;
    fetchMessages();
  }, [activeChat]);

  useEffect(() => {
    const handleMessageReceived = (newMessage) => {
      if (!activeChat || activeChat._id !== newMessage.chat._id) {
        const notificationAlreadyExists = notifications.some(
          (n) => n.chat._id == newMessage.chat._id
        );
        if (!notificationAlreadyExists) {
          dispatch(handleAddNotification(newMessage));
        }
      } else {
        setMessages((prev) => ({
          ...prev,
          [newMessage.chat._id]: [
            ...(prev[newMessage.chat._id] || []),
            newMessage,
          ],
        }));
        dispatch(
          handlePushLatestMessage({
            chatId: activeChat._id,
            latestMessage: newMessage,
          })
        );
      }
    };

    socketRef.current.on("message received", handleMessageReceived);
    return () => socketRef.current.off("message received", handleMessageReceived);
  }, [notifications, messages, activeChat?._id]);

  useEffect(() => {
    const el = bottomRef.current;
    if (el) el.scrollIntoView({ behavior: "smooth" });
  }, [messages[activeChat?._id]]);

  /* ------------------ Moderation helper ------------------ */

  const stripFences = (s = "") =>
    s
      .trim()
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/\s*```$/i, "");

  // call backend to flag bad words; returns {allowed:boolean, badWords:string[]}
  const checkMessageAllowed = async (text) => {
    try {
      const res = await fetch(`${ENDPOINT_API}/ai/ask-ai`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ feature: "flag-message", message: text }),
      });

      const data = await res.json().catch(() => ({}));
      let raw = typeof data?.content !== "undefined" ? data.content : data;
      if (typeof raw !== "string") raw = JSON.stringify(raw ?? "");

      const clean = stripFences(raw);
      let parsed;
      try {
        parsed = JSON.parse(clean);
      } catch {
        const bad = /"bad_word_detected"\s*:\s*(true|false)/i.exec(clean)?.[1] === "true";
        const words =
          clean
            .match(/"bad_words"\s*:\s*\[(.*?)\]/i)?.[1]
            ?.match(/"([^"]+)"/g)
            ?.map((t) => t.replace(/"/g, "")) || [];
        return { allowed: !bad, badWords: words };
      }

      const bad = !!parsed?.bad_word_detected;
      const words = Array.isArray(parsed?.bad_words) ? parsed.bad_words : [];
      return { allowed: !bad, badWords: words };
    } catch {
      // Fail-open to not block messaging if AI endpoint hiccups
      return { allowed: true, badWords: [] };
    }
  };

  /* ------------------------------------------------------ */

  const handleSendMessage = async (e) => {
    e.preventDefault();
    const text = (draft[activeChat._id] || "").trim();
    const hasDoc = !!selectedDoc;

    // If there is text, run moderation first
    if (text) {
      const mod = await checkMessageAllowed(text);
      if (!mod.allowed) {
        // --- SHOW TOAST and DO NOT SEND ---
        const flagged = mod.badWords?.length ? ` (${mod.badWords.join(", ")})` : "";
        showToast(`Please keep it respectful${flagged}.`);
        return;
      }
    }

    // If no text and no doc, do nothing
    if (!hasDoc && text === "") return;

    let res;
    if (hasDoc) {
      const form = new FormData();
      form.append("chatId", activeChat._id);
      form.append("content", text);
      form.append("document", selectedDoc);

      const r = await fetch(`${ENDPOINT_API}/message`, {
        method: "POST",
        body: form,
        credentials: "include",
      });
      res = await r.json();
    } else {
      res = await fetchData(`${ENDPOINT_API}/message`, {
        method: "POST",
        body: JSON.stringify({ chatId: activeChat._id, content: text }),
        credentials: "include",
      });
    }

    const newMessage = res?.result ?? res;
    if (newMessage && newMessage._id) {
      socketRef.current.emit("new message", newMessage);
      setMessages((prev) => ({
        ...prev,
        [activeChat._id]: [...(prev[activeChat._id] || []), newMessage],
      }));
      dispatch(
        handlePushLatestMessage({
          chatId: activeChat._id,
          latestMessage: newMessage,
        })
      );
    }

    setDraft((p) => ({ ...p, [activeChat._id]: "" }));
    setSelectedDoc(null);
  };

  const handleDraftChange = (val) =>
    setDraft((p) => ({ ...p, [activeChat._id]: val }));

  const handleChatDetails = () => {
    setShowModal(true);
    setSelectedChat(activeChat?._id);
  };

  const handleGroupChatCreated = () => dispatch(myChatThunk());

  const fetchMessages = async () => {
    const res = await fetchData(`${ENDPOINT_API}/message/${activeChat._id}`, {
      method: "GET",
    });
    socketRef.current.emit("join chat", activeChat._id);
    setMessages((prev) => ({ ...prev, [activeChat._id]: res }));
  };

  /* ==================== Summarizer + normalizer (unchanged) ==================== */

  const stripFencesPlain = (s = "") =>
    s
      .trim()
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/\s*```$/i, "");

  const parseStructuredText = (s) => {
    const clean = stripFencesPlain(s);
    if (!/[{\[\]]/.test(clean) && !/"gist"|gist:|bullets|action_items|sentiment/i.test(clean)) {
      return clean.trim();
    }
    try {
      const obj = JSON.parse(clean);
      return objectToPlain(obj);
    } catch {}
    const lines = [];
    const gist = clean.match(/["']?gist["']?\s*:\s*["']([^"']+)["']/i)?.[1];
    if (gist) lines.push(gist);
    const harvestList = (label) => {
      const m = clean.match(new RegExp(`["']?${label}["']?\\s*:\\s*\\[(.*?)\\]`, "is"));
      if (!m) return;
      const items =
        m[1].match(/"([^"]+)"|'([^']+)'/g)?.map((t) => t.replace(/^["']|["']$/g, "")) || [];
      items.forEach((it) => it && lines.push(it));
    };
    harvestList("bullets");
    harvestList("action_items");
    if (lines.length) return lines.join(", ");
    return scrubToPlain(clean);
  };

  const objectToPlain = (obj) => {
    if (!obj || typeof obj !== "object") return "";
    const parts = [];
    if (typeof obj.gist === "string" && obj.gist.trim()) parts.push(obj.gist.trim());
    const pushStrings = (arr) => {
      if (!Array.isArray(arr)) return;
      arr.forEach((x) => {
        if (typeof x === "string" && x.trim()) parts.push(x.trim());
      });
    };
    pushStrings(obj.bullets);
    pushStrings(obj.action_items);
    if (parts.length) return parts.join(", ");
    try {
      return scrubToPlain(JSON.stringify(obj));
    } catch {
      return "";
    }
  };

  const scrubToPlain = (s = "") =>
    s
      .replace(/[{}\[\]]/g, " ")
      .replace(/"\w+"\s*:\s*/g, "")
      .replace(/\s+/g, " ")
      .replace(/^"+|"+$/g, "")
      .trim();

  const toPlainText = (payload) => {
    if (payload == null) return "";
    if (typeof payload === "string") return parseStructuredText(payload);
    if (typeof payload === "object") return objectToPlain(payload);
    return String(payload);
  };

  const handleSummarizeChat = async () => {
    try {
      setSummarizeError("");
      setSummarizeLoading(true);

      const payload = {
        feature: "summarize-chat",
        message: JSON.stringify(currentChatMessages),
      };

      const res = await fetch(`${ENDPOINT_API}/ai/ask-ai`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.message || `Request failed (${res.status})`);

      const raw = typeof data?.content !== "undefined" ? data.content : data;
      const plain = toPlainText(raw);

      setIsMenuClicked(true);
      dispatch(
        setAiChatMessage({
          message: plain,
          feature: "summarize-chat",
        })
      );
    } catch (err) {
      setSummarizeError(err?.message || "Failed to summarize chat");
      setIsMenuClicked(true);
      dispatch(
        setAiChatMessage({
          message: `Summarize failed: ${err?.message || ""}`.trim(),
          feature: "summarize-chat",
        })
      );
    } finally {
      setSummarizeLoading(false);
    }
  };

  return (
    <>
      {/* TOAST */}
      {toast.show && (
  <div
    style={{
      position: "fixed",
      bottom: 24,
      left: "50%",
      transform: "translateX(-50%)",
      maxWidth: 520,
      width: "calc(100% - 32px)",
      padding: "10px 14px",
      borderRadius: 10,
      background: "#ffffff",            // light background
      color: "#111827",                 // dark text
      border: "1px solid #e5e7eb",      // subtle border (tailwind gray-200)
      boxShadow: "0 8px 24px rgba(0,0,0,.08)", // soft shadow for light theme
      zIndex: 9999,
      textAlign: "center",
      fontSize: 14,
      lineHeight: 1.35,
    }}
    role="status"
    aria-live="polite"
  >
    {toast.text}
  </div>
)}


      {showModal &&
        activeChat?.isGroupChat &&
        selectedChat == activeChat?._id && (
          <Suspense fallback={<SpinnerOverlay />}>
            <ModalPortal onClose={setShowModal} showModal={showModal}>
              <GroupChatForm
                onClose={setShowModal}
                edit={true}
                onSuccess={handleGroupChatCreated}
              />
            </ModalPortal>
          </Suspense>
        )}

      {showModal &&
        selectedChat == activeChat?._id &&
        !activeChat?.isGroupChat && (
          <Suspense fallback={<SpinnerOverlay />}>
            <ModalPortal onClose={setShowModal} showModal={showModal}>
              <div className={`${styles.single__chat__details}`}>
                <img
                  src={chatPartner?.profilePic}
                  className={`${styles.single__chat__profile__pic}`}
                  alt=""
                />
                <h4>{chatPartner?.name}</h4>
                <p>{chatPartner?.email}</p>
              </div>
            </ModalPortal>
          </Suspense>
        )}

      <div
        className={`${styles.chat__messages__container} ${
          goToChat ? styles.visible : styles.not__visible
        }`}
      >
        {activeChat === "" && (
          <Suspense fallback={<SpinnerOverlay />}>
            <EmptyChatMessages />
          </Suspense>
        )}

        {activeChat !== undefined && activeChat !== "" && (
          <>
            <div className={`${styles.chat__message__header}`}>
              <IoArrowBackOutline
                onClick={() => dispatch(handleGoToChats())}
                className={`${styles.btn__back}`}
              />
              <div className={`${styles.chatpartner__name__container}`}>
                {activeChat && !activeChat.isGroupChat && (
                  <img
                    className={`${styles.chat__profile__pic__mobile}`}
                    src={chatPartner?.profilePic}
                    alt=""
                  />
                )}
                <motion.h3
                  initial={{ transform: "translateX(-20px)", opacity: 0 }}
                  animate={{
                    transform: "translateX(0px)",
                    opacity: 1,
                    transition: { duration: 0.5 },
                  }}
                  exit={{ transform: "translateX(-20px)", opacity: 0 }}
                  className="message__receiver"
                >
                  {activeChat.isGroupChat
                    ? activeChat.chatName
                    : chatPartner?.name}
                </motion.h3>
              </div>

              <div className={`${styles.chatmessages__header__icon__container}`}>
                <IoEye
                  className={`${styles.chat__details}`}
                  onClick={handleChatDetails}
                />
                <MdMenuOpen
                  className={`${styles.menu__ai}`}
                  onClick={() => setIsMenuClicked(true)}
                />
              </div>
            </div>

            <div className={`${styles.chat__messages__list}`}>
              {Array.isArray(currentChatMessages) &&
                currentChatMessages.length > 0 &&
                currentChatMessages.map((msg, i) => {
                  const isUserSender = msg.sender?._id == loggedUserId;
                  const currentMessageSender = msg.sender?._id;
                  const nextMessageSender =
                    currentChatMessages[i + 1]?.sender?._id;
                  const streakContinues =
                    currentMessageSender === nextMessageSender;
                  const showAvatar = !streakContinues;

                  return (
                    <Suspense key={msg._id} fallback={<SpinnerOverlay />}>
                      <Message
                        message={msg}
                        isUserSender={isUserSender}
                        showAvatar={showAvatar}
                      />
                    </Suspense>
                  );
                })}
              <div ref={bottomRef} />
            </div>

            {/* Summarize Chat button */}
            <div
              style={{
                display: "flex",
                justifyContent: "center",
                padding: "8px 12px",
              }}
            >
              <button
                type="button"
                onClick={handleSummarizeChat}
                disabled={
                  summarizeLoading || (currentChatMessages?.length ?? 0) === 0
                }
                style={{
                  padding: "8px 14px",
                  borderRadius: "8px",
                  border: "1px solid #d0d7de",
                  background: summarizeLoading ? "#f6f8fa" : "#fff",
                  cursor: summarizeLoading ? "not-allowed" : "pointer",
                  fontSize: "14px",
                }}
                title="Summarize this chat with AI"
              >
                {summarizeLoading ? "Summarizing…" : "Summarize chat"}
              </button>
            </div>
            {summarizeError && (
              <div
                style={{
                  textAlign: "center",
                  color: "#b42318",
                  fontSize: 12,
                  marginTop: 4,
                }}
              >
                {summarizeError}
              </div>
            )}

            <div className={`${styles.chat__messages__footer}`}>
              {socketRef.current && (
                <Suspense fallback={<SpinnerOverlay />}>
                  <ChatMessageInput
                    socket={socketRef?.current}
                    socketConnected={socketConnected}
                    activeChat={activeChat}
                    draft={draft[activeChat?._id] || ""}
                    onDraftChange={handleDraftChange}
                    onSend={handleSendMessage}
                    onDocumentChange={setSelectedDoc}
                  />
                </Suspense>
              )}
            </div>
          </>
        )}
      </div>
    </>
  );
};

export default ChatMessages;
