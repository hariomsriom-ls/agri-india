"use client";

import { useEffect } from "react";
import { fetchVerifiedWorkers } from "@/features/landowner-Worker-authority/verifiedworkerdata";
import { useAppDispatch, useAppSelector } from "@/store/hooks";

export function useFetchVerifiedWorkers() {
  const dispatch = useAppDispatch();
  const role = useAppSelector((state) => state.auth.role);
  const stored = useAppSelector((state) => state.verifiedWorkers);
  const canFetch = role === "authority";
  const workers = canFetch ? stored.data : [];
  const status = canFetch ? stored.status : "idle";
  const error = canFetch ? stored.error : null;

  useEffect(() => {
    if (canFetch && status === "idle") {
      void dispatch(fetchVerifiedWorkers());
    }
  }, [canFetch, dispatch, status]);

  const retry = () => {
    if (canFetch && status !== "loading") {
      void dispatch(fetchVerifiedWorkers());
    }
  };

  return {
    role,
    workers,
    status,
    error,
    retry,
    totalWorkers: workers.length,
    hasWorkers: status === "success" && workers.length > 0,
  };
}
