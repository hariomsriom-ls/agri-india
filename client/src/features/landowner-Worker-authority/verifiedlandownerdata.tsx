"use client";

import { createAsyncThunk, createSlice, type PayloadAction } from "@reduxjs/toolkit";
import axios from "axios";
import api from "@/utils/services";

export interface VerifiedLandowner {
  _id: string;
  fullName: string;
  email?: string;
  mobileNumber?: number;
  image?: string;
  governmentId?: string;
  address?: {
    city?: string;
    state?: string;
    country?: string;
    district?: string;
    pincode?: string;
  };
}

type VerifiedLandownersState = {
  data: VerifiedLandowner[];
  status: "idle" | "loading" | "success" | "failed";
  error: string | null;
};

const initialState: VerifiedLandownersState = {
  data: [],
  status: "idle",
  error: null,
};

export const fetchVerifiedLandowners = createAsyncThunk<
  VerifiedLandowner[],
  void,
  { rejectValue: string }
>("verifiedLandowners/fetch", async (_, { rejectWithValue }) => {
  try {
    const response = await api.get<{
      data?: { landowners?: VerifiedLandowner[] };
      message?: string;
    }>("/authority/get-verified-landowners", { withCredentials: true });
    return response.data.data?.landowners ?? [];
  } catch (error) {
    if (axios.isAxiosError(error)) {
      return rejectWithValue(error.response?.data?.message || "Failed to fetch verified landowners");
    }
    return rejectWithValue("An unexpected error occurred");
  }
});

const verifiedLandownersSlice = createSlice({
  name: "verifiedLandowners",
  initialState,
  reducers: {
    setVerifiedLandowners: (state, action: PayloadAction<VerifiedLandowner[]>) => {
      state.data = action.payload;
      state.status = "success";
      state.error = null;
    },
    clearVerifiedLandowners: () => initialState,
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchVerifiedLandowners.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(fetchVerifiedLandowners.fulfilled, (state, action) => {
        state.status = "success";
        state.data = action.payload;
      })
      .addCase(fetchVerifiedLandowners.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.payload ?? "Failed to fetch verified landowners";
      });
  },
});

export const { setVerifiedLandowners, clearVerifiedLandowners } = verifiedLandownersSlice.actions;
export default verifiedLandownersSlice.reducer;
