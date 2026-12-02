"use client";

import { createAsyncThunk, createSlice, type PayloadAction } from "@reduxjs/toolkit";
import axios from "axios";
import api from "@/utils/services";

export interface VerifiedWorker {
  _id: string;
  fullName: string;
  email?: string;
  mobileNumber?: number;
  image?: string;
  governmentid?: string;
  DOB?: string;
  workingZone?: string;
  workerSalary?: number;
  workingTime?: number;
  bonus?: number;
  address?: {
    city?: string;
    state?: string;
    country?: string;
    pincode?: string;
  };
}

type VerifiedWorkersState = {
  data: VerifiedWorker[];
  status: "idle" | "loading" | "success" | "failed";
  error: string | null;
};

const initialState: VerifiedWorkersState = {
  data: [],
  status: "idle",
  error: null,
};

export const fetchVerifiedWorkers = createAsyncThunk<
  VerifiedWorker[],
  void,
  { rejectValue: string }
>("verifiedWorkers/fetch", async (_, { rejectWithValue }) => {
  try {
    const response = await api.get<{
      data?: VerifiedWorker[];
      message?: string;
    }>("/authority/get-verified-Workers", { withCredentials: true });
    return response.data.data ?? [];
  } catch (error) {
    if (axios.isAxiosError(error)) {
      return rejectWithValue(error.response?.data?.message || "Failed to fetch verified workers");
    }
    return rejectWithValue("An unexpected error occurred");
  }
});

const verifiedWorkersSlice = createSlice({
  name: "verifiedWorkers",
  initialState,
  reducers: {
    setVerifiedWorkers: (state, action: PayloadAction<VerifiedWorker[]>) => {
      state.data = action.payload;
      state.status = "success";
      state.error = null;
    },
    clearVerifiedWorkers: () => initialState,
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchVerifiedWorkers.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(fetchVerifiedWorkers.fulfilled, (state, action) => {
        state.status = "success";
        state.data = action.payload;
      })
      .addCase(fetchVerifiedWorkers.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.payload ?? "Failed to fetch verified workers";
      });
  },
});

export const { setVerifiedWorkers, clearVerifiedWorkers } = verifiedWorkersSlice.actions;
export default verifiedWorkersSlice.reducer;