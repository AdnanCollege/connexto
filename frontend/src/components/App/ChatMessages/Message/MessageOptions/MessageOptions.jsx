import { useEffect } from "react";
import styles from "./MessageOptions.module.css";
import { useRef } from "react";

const MessageOptions = ({
  isSender,
  isThreeDotClicked,
  setIsThreeDotClicked,
  onFlagBadWord,
  onSendToAi,
  messageContent,
}) => {
  const messageOptionsRef = useRef();

  useEffect(() => {
    const handleClickOutsideMessageOption = (e) => {
      if (
        messageOptionsRef.current &&
        !messageOptionsRef.current.contains(e.target)
      ) {
        setIsThreeDotClicked(false);
      }
    };

    document.addEventListener("click", handleClickOutsideMessageOption);

    return () =>
      document.removeEventListener("click", handleClickOutsideMessageOption);
  }, []);

  return (
    <div
      ref={messageOptionsRef}
      className={`${styles.container__message__options} ${
        isSender ? styles.move__right : styles.move__left
      } ${isThreeDotClicked && styles.show__options}`}
    >
      <p onClick={(e) => onSendToAi(e, messageContent, "ask-qa")}>
        Ask Questions
      </p>
      <p onClick={(e) => onSendToAi(e, messageContent, "translate-message")}>
        Translation
      </p>
      <p onClick={(e) => onSendToAi(e, messageContent, "summarize-message")}>
        Summarize
      </p>
      {/* <p onClick={() => onFlagBadWord?.()}>Flag as Bad Word</p> */}
    </div>
  );
};

export default MessageOptions;
