import { configureStore } from "@reduxjs/toolkit";

import authSliceReducer from "./slices/authSlice";
import chatsReducer from "./slices/chatSlice";
import notificationReducer from "./slices/notificationSlice";
import aiReducer from "./slices/aiSlice";

export const store = configureStore({
  reducer: {
    isAuth: authSliceReducer,
    chats: chatsReducer,
    notifications: notificationReducer,
    ai: aiReducer
  },
});
