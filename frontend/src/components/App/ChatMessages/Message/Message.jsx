import { BsThreeDotsVertical } from "react-icons/bs";
import { AnimatePresence, motion } from "motion/react";
import { useDispatch, useSelector } from "react-redux";
import styles from "./Message.module.css";
import MessageOptions from "./MessageOptions/MessageOptions";
import { useState, useCallback } from "react";
import { setAiChatMessage } from "../../../../store/slices/aiSlice";

const Message = ({ message, isUserSender, showAvatar }) => {
  const { user } = useSelector((state) => state.isAuth);
  const dispatch = useDispatch();

  const [isThreeDotClicked, setIsThreeDotClicked] = useState(false);
  const [isFlagged, setIsFlagged] = useState(false);        // 👈 NEW

  const loggedUserId = user?._id;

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

  const handleSendMessageToAi = useCallback((e, content, feature) => {
    e.preventDefault();
    dispatch(setAiChatMessage({ message: content, feature }));
  }, [dispatch]);

  // 👇 NEW: when user clicks "Flag as bad word" in options
  const handleFlagBadWord = useCallback(() => {
    setIsFlagged(true);                     // turn on red bg
    setIsThreeDotClicked(false);
  }, []);

  return (
    <motion.div
      initial={{ y: 15 }}
      animate={{ y: 0 }}
      transition={{ type: "spring", stiffness: 100, damping: 15 }}
      className={`${styles.message__container} ${
        isUserSender ? styles.sender : styles.receiver
      }`}
    >
      <AnimatePresence>
        {showAvatar && message.sender?._id !== loggedUserId ? (
          <motion.img
            initial={{ y: 15, opacity: 0 }}
            animate={{ y: 0, opacity: 1, transition: { duration: 0.51 } }}
            exit={{ y: -15, opacity: 0 }}
            src={message.sender?.profilePic}
            alt=""
            className={`${styles.message__profile__pic}`}
          />
        ) : (
          <div className={`${styles.message__profile__pic}`}></div>
        )}
      </AnimatePresence>

      <div
        className={`${styles.message__icon__container}`}
        onClick={handleClickOpenOptions}
        onMouseEnter={handleClickShowThreeDots}
        onMouseLeave={handleClickHideThreeDots}
      >
        <span
          className={`${styles.message} ${
            message.sender?._id == loggedUserId ? styles.message__loggedUser : ""
          } ${isFlagged ? styles.message__flagged : ""}`}  
        >
          <p className={`${styles.message__chat}`}>{message.content}</p>
        </span>

        <div>
          <BsThreeDotsVertical
            className={`${styles.message__options__container} ${
              isThreeDotClicked ? styles.show__threedots : styles.hide__threedots
            }`}
            onClick={handleClickOpenOptions}
          />
          <MessageOptions
            isSender={message.sender?._id == loggedUserId}
            isThreeDotClicked={isThreeDotClicked}
            setIsThreeDotClicked={setIsThreeDotClicked}
            onSendToAi={handleSendMessageToAi}
            onFlagBadWord={handleFlagBadWord}       // 👈 pass callback
            messageContent={message.content}
          />
        </div>
      </div>
    </motion.div>
  );
};

export default Message;
