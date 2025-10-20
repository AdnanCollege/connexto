import Message from "../models/message.model.js";
import User from "../models/user.model.js";
import Chat from "../models/chat.model.js";

export const getMessages = async (req, res, next) => {
  const chatId = req.params.chatId;

  try {
    const messages = await Message.find({ chat: chatId })
      .populate("sender", "name email profilePic")
      .populate("chat");

    res.status(200).json(messages);
  } catch (err) {
    const error = new Error("Creating Chat Failed");
    error.status = 500;
    res.status(error.status).json({ message: error.message });
  }
};

export const sendMessage = async (req, res, next) => {
  try {
    const { chatId, content } = req.body;
    const file = req.file || null; // single upload: field name "document"

    if (!chatId) {
      return res.status(400).json({ message: "chatId is required." });
    }
    // Allow: either non-empty content OR a file
    if (!file && content === "") {
      return res
        .status(400)
        .json({ message: "Provide message content or a document." });
    }

    console.log("file", file);
    
    const documentUrl = file ? `/temp/uploads/${file.filename}` : undefined;

    const newMessage = new Message({
      sender: req.user._id,
      chat: chatId,
      content,                 // may be empty string
      ...(documentUrl ? { documents: documentUrl } : {}),
    });



    let result = await newMessage.save();

    result = await result.populate([
      { path: "sender", select: "email name profilePic" },
      { path: "chat" }
    ]);

    result = await User.populate(result, {
      path: "chat.users",
      select: "name email profilePic",
    });

    await Chat.findByIdAndUpdate(chatId, {
      latestMessage: newMessage._id,
    });

    res.status(201).json({
      message: "Message Created Successfully!",
      result
    });
  } catch (err) {
    const error = new Error(err.message + "Creating Chat Failed");
    error.status = 500;
    res.status(error.status).json({ message: error.message });
  }
};
