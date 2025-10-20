"use client";

import { AnimatePresence, motion } from "motion/react";
import { useSelector } from "react-redux";
import { FaIntercom } from "react-icons/fa";
import styles from "./AiMessage.module.css";

const AiMessage = ({ message, isUser }) => {
  const { user } = useSelector((state) => state.isAuth);
  const loggedUserId = user?._id;

  return (
    <motion.div
      initial={{ y: 15 }}
      animate={{ y: 0 }}
      transition={{ type: "spring", stiffness: 100, damping: 15 }}
      className={`${styles.message__container} ${isUser ? styles.sender : styles.receiver}`}
    >
      <AnimatePresence>{!isUser && <FaIntercom className={styles.profilePic__ai} />}</AnimatePresence>

      <p
        className={`${styles.message} ${
          message.sender?._id == loggedUserId ? styles.message__loggedUser : ""
        } ${!isUser && styles.message__ai} ${message.name === "AI" ? styles.message__ai : ""}`}
      >
        {String(message.message ?? "")}
      </p>
    </motion.div>
  );
};

export default AiMessage;
