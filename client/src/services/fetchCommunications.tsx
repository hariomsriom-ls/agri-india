"use client";

import { useCallback, useEffect } from "react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  fetchConversationMessages,
  fetchUserCommunications,
  type CommunicationRole,
} from "@/features/landowner-Worker-authority/communicationsdata";

export function useFetchCommunications(requiredRole?: CommunicationRole) {
  const dispatch = useAppDispatch();
  const role = useAppSelector((state) => state.auth.role);
  const communicationState = useAppSelector((state) => state.communications);
  const { data: communications, status, error, messagesByConversation, messageStatusByConversation, messageErrorByConversation } = communicationState;

  useEffect(() => {
    if (role && (!requiredRole || role === requiredRole) && status === "idle") {
      void dispatch(fetchUserCommunications(role));
    }
  }, [dispatch, role, status, requiredRole]);

  const retry = useCallback(() => {
    if (role && (!requiredRole || role === requiredRole) && status !== "loading") {
      void dispatch(fetchUserCommunications(role));
    }
  }, [dispatch, role, requiredRole, status]);

  const fetchMessages = useCallback((conversationId: string) => {
    if (role && (!requiredRole || role === requiredRole)) {
      return dispatch(fetchConversationMessages({ role, conversationId }));
    }
    return undefined;
  }, [dispatch, role, requiredRole]);

  return {
    role,
    communications,
    messagesByConversation,
    messageStatusByConversation,
    messageErrorByConversation,
    fetchMessages,
    error,
    status,
    retry,
    hasCommunications: status === "success" && communications.length > 0,
    totalCommunications: communications.length,
  };
}
