import { createSlice } from "@reduxjs/toolkit";

const initialState = {
    message: "",
    feature: "",
    version: 0, // <- bump every time we update message/feature
  };

const aiSlice = createSlice({
    name: "ai",
    initialState,
    reducers: {
        setAiChatMessage: function (state, action) {
            const { message, feature } = action.payload;
            state.message = message ?? state.message;
            state.feature = feature ?? state.feature;
            state.version += 1; // <- force subscribers to update even if message text is same
          },
    }
});

export const { setAiChatMessage } = aiSlice.actions;

export default aiSlice.reducer;