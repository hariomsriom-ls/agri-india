"use client";

import { createAsyncThunk, createSlice, type PayloadAction } from "@reduxjs/toolkit";
import axios from "axios";
import api from "@/utils/services";
import { clearAuth, setAuth } from "@/features/auth";

export type CommunicationRole = "worker" | "landowner" | "authority";
export type CommunicationStatus = "idle" | "loading" | "success" | "failed";

export interface ConversationMessage {
  _id: string;
  conversation: string;
  sender: string | { _id: string; fullName?: string; image?: string };
  type: "text" | "image" | "video" | "audio" | "document";
  text?: string | null;
  attachment?: { url?: string; publicId?: string; fileName?: string; mimeType?: string; size?: number } | null;
  createdAt: string;
  updatedAt: string;
}

export interface Communication {
  _id: string;
  type: "direct" | "group";
  participants: Array<string | { _id: string; fullName?: string; image?: string }>;
  groupName?: string;
  groupImage?: string;
  lastMessage: ConversationMessage | null;
  createdAt: string;
  updatedAt: string;
}

interface CommunicationState {
  data: Communication[];
  status: CommunicationStatus;
  error: string | null;
  role: CommunicationRole | null;
  currentRequestId: string | null;
  messagesByConversation: Record<string, ConversationMessage[]>;
  messageStatusByConversation: Record<string, CommunicationStatus>;
  messageErrorByConversation: Record<string, string | null>;
}

const initialState: CommunicationState = {
  data: [], status: "idle", error: null, role: null, currentRequestId: null,
  messagesByConversation: {}, messageStatusByConversation: {}, messageErrorByConversation: {},
};

export const fetchUserCommunications = createAsyncThunk<
  Communication[], CommunicationRole, { rejectValue: string; state: { communications: CommunicationState } }
>(
  "Communications/fetchCommunications",
  async (role, { rejectWithValue }) => {
    try {
      const response = await api.get<{ data?: { CommunicationData?: Communication[] } }>(
        "/" + role + "/get-communications", { withCredentials: true },
      );
      return response.data.data?.CommunicationData ?? [];
    } catch (error) {
      if (axios.isAxiosError(error)) return rejectWithValue(error.response?.data?.message || "Failed to fetch communications");
      return rejectWithValue("Unexpected error occurred while fetching communications");
    }
  },
  { condition: (role, { getState }) => { const state = getState().communications; return state.status !== "loading" || state.role !== role; } },
);

export const fetchConversationMessages = createAsyncThunk<
  { conversationId: string; messages: ConversationMessage[] },
  { role: CommunicationRole; conversationId: string },
  { rejectValue: string; state: { communications: CommunicationState } }
>(
  "Communications/fetchMessages",
  async ({ role, conversationId }, { rejectWithValue }) => {
    try {
      const response = await api.get<{ data?: { MessageData?: ConversationMessage[] } }>(
        "/" + role + "/get-communications/" + encodeURIComponent(conversationId) + "/messages",
        { withCredentials: true },
      );
      return { conversationId, messages: response.data.data?.MessageData ?? [] };
    } catch (error) {
      if (axios.isAxiosError(error)) return rejectWithValue(error.response?.data?.message || "Failed to fetch messages");
      return rejectWithValue("Unexpected error occurred while fetching messages");
    }
  },
  {
    condition: ({ conversationId }, { getState }) => getState().communications.messageStatusByConversation[conversationId] !== "loading",
  },
);

const communicationsSlice = createSlice({
  name: "Communications", initialState,
  reducers: {
    setCommunications: (state, action: PayloadAction<Communication[]>) => { state.data = action.payload; },
    setConversationMessages: (state, action: PayloadAction<{ conversationId: string; messages: ConversationMessage[] }>) => {
      state.messagesByConversation[action.payload.conversationId] = action.payload.messages;
      state.messageStatusByConversation[action.payload.conversationId] = "success";
      state.messageErrorByConversation[action.payload.conversationId] = null;
    },
    clearCommunications: () => initialState,
  },
  extraReducers: (builder) => {
    builder
      .addCase(clearAuth, () => initialState)
      .addCase(setAuth, () => initialState)
      .addCase(fetchUserCommunications.pending, (state, action) => {
        if (state.role !== action.meta.arg) {
          state.data = []; state.messagesByConversation = {}; state.messageStatusByConversation = {}; state.messageErrorByConversation = {};
        }
        state.role = action.meta.arg; state.currentRequestId = action.meta.requestId; state.status = "loading"; state.error = null;
      })
      .addCase(fetchUserCommunications.fulfilled, (state, action) => {
        if (state.currentRequestId !== action.meta.requestId) return;
        state.currentRequestId = null; state.status = "success"; state.data = action.payload; state.error = null;
      })
      .addCase(fetchUserCommunications.rejected, (state, action) => {
        if (state.currentRequestId !== action.meta.requestId) return;
        state.currentRequestId = null; state.status = "failed"; state.error = action.payload ?? "Failed to fetch communications";
      })
      .addCase(fetchConversationMessages.pending, (state, action) => {
        const id = action.meta.arg.conversationId;
        state.messageStatusByConversation[id] = "loading"; state.messageErrorByConversation[id] = null;
      })
      .addCase(fetchConversationMessages.fulfilled, (state, action) => {
        const { conversationId, messages } = action.payload;
        state.messagesByConversation[conversationId] = messages; state.messageStatusByConversation[conversationId] = "success"; state.messageErrorByConversation[conversationId] = null;
        const conversation = state.data.find((item) => item._id === conversationId);
        if (conversation && messages.length > 0) conversation.lastMessage = messages[messages.length - 1];
      })
      .addCase(fetchConversationMessages.rejected, (state, action) => {
        const id = action.meta.arg.conversationId;
        state.messageStatusByConversation[id] = "failed"; state.messageErrorByConversation[id] = action.payload ?? "Failed to fetch messages";
      });
  },
});

export const { setCommunications, setConversationMessages, clearCommunications } = communicationsSlice.actions;
export default communicationsSlice.reducer;
