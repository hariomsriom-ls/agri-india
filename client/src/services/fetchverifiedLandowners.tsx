"use client";

import { useEffect } from "react";
import { fetchVerifiedLandowners } from "@/features/landowner-Worker-authority/verifiedlandownerdata";
import { useAppDispatch, useAppSelector } from "@/store/hooks";

export function useFetchVerifiedLandowners() {
  const dispatch = useAppDispatch();
  const role = useAppSelector((state) => state.auth.role);
  const stored = useAppSelector((state) => state.verifiedLandowners);
  const canFetch = role === "authority";
  const landowners = canFetch ? stored.data : [];
  const status = canFetch ? stored.status : "idle";
  const error = canFetch ? stored.error : null;

  useEffect(() => {
    if (canFetch && status === "idle") {
      void dispatch(fetchVerifiedLandowners());
    }
  }, [canFetch, dispatch, status]);

  const retry = () => {
    if (canFetch && status !== "loading") {
      void dispatch(fetchVerifiedLandowners());
    }
  };

  return {
    role,
    landowners,
    status,
    error,
    retry,
    totalLandowners: landowners.length,
    hasLandowners: status === "success" && landowners.length > 0,
  };
}