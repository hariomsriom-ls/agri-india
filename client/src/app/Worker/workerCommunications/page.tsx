"use client";

import { useState, type FormEvent, type ReactNode, useEffect } from "react";
import { useRouter } from "next/navigation";
import {LuArrowLeft,LuCheckCheck,LuChevronDown,LuClipboardCheck,LuDownload,
  LuEllipsisVertical,LuPaperclip,LuSearch,LuSend,LuSlidersHorizontal,LuSmile,
} from "@/components/ui/icons";
import { socket } from "@/lib/socket";
import { useAppSelector } from "@/store/hooks";
import { useFetchCommunications } from "@/services/fetchCommunications";
  
type Conversation = {
  conversationId: string;
  initials: string;
  name: string;
  type: "direct" | "group";
  time: string;
  preview: string;
  avatarClass: string;
  participantId: string;
};

function Avatar({
  initials,
  className,
  large = false,
}: {
  initials: string;
  className: string;
  large?: boolean;
}) {
  return (
    <span
      className={`flex shrink-0 items-center justify-center rounded-full font-semibold ${large ? "h-14 w-14 text-base" : "h-9 w-9 text-xs"} ${className}`}
      aria-hidden="true"
    >
      {initials}
    </span>
  );
}

function DateSeparator({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-center justify-center py-1">
      <span className="rounded-full bg-white px-4 py-2 text-[10px] font-semibold text-slate-600 shadow-[0_1px_8px_rgba(15,23,42,0.08)]">
        {children}
      </span>
    </div>
  );
}

function IncomingMessage({ children, time, initials, avatarClass }: { children: ReactNode; time: string; initials: string; avatarClass: string }) {
  return (
    <div className="flex items-start gap-3">
      <Avatar initials={initials} className={avatarClass} />
      <div className="max-w-[72%] rounded-xl rounded-tl-sm border border-slate-200 bg-white px-4 py-3 shadow-[0_2px_8px_rgba(15,23,42,0.03)]">
        <div className="text-[12px] leading-[1.55] text-slate-800">{children}</div>
        <div className="mt-1 text-right text-[9px] text-slate-500">{time}</div>
      </div>
    </div>
  );
}

function OutgoingMessage({ children, time }: { children: ReactNode; time: string }) {
  return (
    <div className="flex justify-end">
      <div className="max-w-[70%] rounded-xl rounded-tr-sm bg-[#e6f5eb] px-4 py-3 shadow-[0_2px_8px_rgba(15,78,49,0.035)]">
        <div className="text-[12px] leading-[1.55] text-slate-800">{children}</div>
        <div className="mt-1 flex items-center justify-end gap-1 text-[9px] text-slate-500">
          {time}
        </div>
      </div>
    </div>
  );
}

export default function WorkerCommunications() {
   useEffect(() => {
    socket.connect();

    return () => {
      socket.disconnect();
    };
  }, []);
  const router = useRouter();
  const currentUserId = useAppSelector((state) => state.user.data?._id ?? null);
  const {
    communications,
    messagesByConversation,
    messageStatusByConversation,
    messageErrorByConversation,
    fetchMessages,
    error: communicationsError,
    status: communicationsStatus,
    retry,
  } = useFetchCommunications("worker");
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [detailsTab, setDetailsTab] = useState<"Details" | "Activity">("Details");
  const [search, setSearch] = useState("");
  const [showAll, setShowAll] = useState(false);
  const [message, setMessage] = useState("");
  const [sentMessages, setSentMessages] = useState<Array<{ text: string; time: string }>>([]);

  const conversations: Conversation[] = communications.map((communication, index) => {
    const peer = communication.participants.find((participant) => {
      const participantId = typeof participant === "string" ? participant : participant._id;
      return participantId !== currentUserId;
    }) ?? communication.participants[0];
    const peerId = typeof peer === "string" ? peer : peer?._id ?? "";
    const peerName = typeof peer === "object" && peer ? peer.fullName : undefined;
    const name = communication.type === "group"
      ? communication.groupName || "Group conversation"
      : peerName || (peerId ? "Conversation " + peerId.slice(-6) : "Conversation");
    const latestMessage = communication.lastMessage;
    const updatedAt = latestMessage?.createdAt || communication.updatedAt;
    const timestamp = updatedAt ? new Date(updatedAt) : null;
    const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase() || "?";
    const avatarClasses = ["bg-emerald-100 text-emerald-800", "bg-emerald-50 text-emerald-800", "bg-slate-100 text-slate-700"];

    return {
      conversationId: communication._id,
      initials,
      name,
      type: communication.type,
      time: timestamp ? new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit" }).format(timestamp) : "",
      preview: latestMessage?.text || latestMessage?.attachment?.fileName || (latestMessage ? "Attachment" : "No messages yet"),
      avatarClass: avatarClasses[index % avatarClasses.length],
      participantId: peerId || "—",
    };
  });

  useEffect(() => {
    if (communications.length === 0) {
      setActiveConversationId(null);
      return;
    }
    if (!activeConversationId || !communications.some((conversation) => conversation._id === activeConversationId)) {
      setActiveConversationId(communications[0]._id);
    }
  }, [communications, activeConversationId]);

  useEffect(() => {
    if (activeConversationId) void fetchMessages(activeConversationId);
  }, [activeConversationId, fetchMessages]);

  const selected = conversations.find((conversation) => conversation.conversationId === activeConversationId) ?? {
    conversationId: "", initials: "?", name: "Select a conversation", type: "direct" as const,
    time: "", preview: "", avatarClass: "bg-slate-100 text-slate-700", participantId: "—",
  };
  const selectedCommunication = communications.find((item) => item._id === activeConversationId) ?? null;
  const activeMessages = activeConversationId ? messagesByConversation[activeConversationId] ?? [] : [];
  const sharedFiles = activeMessages.filter((item) => item.attachment?.url || item.attachment?.fileName);
  const activeMessageStatus = activeConversationId ? messageStatusByConversation[activeConversationId] ?? "idle" : "idle";
  const activeMessageError = activeConversationId ? messageErrorByConversation[activeConversationId] : null;

  const filteredConversations = conversations.filter((conversation) =>
    (conversation.name + " " + conversation.preview).toLowerCase().includes(search.toLowerCase()),
  );

  const visibleConversations = showAll ? filteredConversations : filteredConversations.slice(0, 8);

  function handleSend(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedMessage = message.trim();

    if (!trimmedMessage) return;

    setSentMessages((current) => [
      ...current,
      {
        text: trimmedMessage,
        time: new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit" }).format(new Date()),
      },
    ]);
    setMessage("");
  }

  return (
    <div className="h-[87.5dvh] min-h-[720px] overflow-x-auto bg-[#f8faf9] text-slate-800">
      <div className="grid h-full min-w-[1030px] grid-cols-[260px_minmax(440px,1fr)_320px] overflow-hidden border-y border-slate-200 bg-white">
        <aside className="flex min-h-0 flex-col border-r border-slate-200 bg-[#fbfcfc]" aria-label="Conversations">
          <div className="flex h-[48px] shrink-0 items-center justify-between border-b border-slate-100 px-3">
            <h1 className="text-[15px] font-bold text-slate-900">Conversations</h1>
            <button type="button" aria-label="Conversation filters" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-800">
              <LuSlidersHorizontal aria-hidden="true" />
            </button>
          </div>

          <div className="shrink-0 space-y-3 px-2.5 py-3">
            <label className="relative block">
              <span className="sr-only">Search conversations</span>
              <LuSearch className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-slate-400" aria-hidden="true" />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search conversations..."
                className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-9 text-[11px] outline-none transition placeholder:text-slate-400 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
              />
              <LuSearch className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-slate-500" aria-hidden="true" />
            </label>

            <div className="flex h-8 items-center justify-between rounded-lg border border-emerald-700 bg-emerald-50 px-3 text-[10px] font-semibold text-emerald-800">
              <span>All conversations</span>
              <span>{communications.length}</span>
            </div>
          </div>

          <div className="min-h-0 flex-1 space-y-1.5 overflow-y-auto px-1.5 pb-2 [scrollbar-color:#cbd5e1_transparent] [scrollbar-width:thin]">
            {communicationsStatus === "loading" && communications.length === 0 && (
              <p className="px-4 py-8 text-center text-[11px] text-slate-500">Loading conversations...</p>
            )}
            {communicationsError && (
              <div className="px-4 py-6 text-center text-[11px] text-rose-600">
                <p>{communicationsError}</p>
                <button type="button" onClick={retry} className="mt-2 font-semibold underline">Try again</button>
              </div>
            )}
            {visibleConversations.map((conversation) => {
              const active = conversation.conversationId === activeConversationId;

              return (
                <button
                  key={conversation.conversationId}
                  type="button"
                  onClick={() => { setActiveConversationId(conversation.conversationId); setSentMessages([]); }}
                  className={`grid w-full grid-cols-[36px_minmax(0,1fr)] gap-2 rounded-xl border px-2 py-2.5 text-left transition-colors ${
                    active
                      ? "border-emerald-600 bg-emerald-50/70 shadow-sm"
                      : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50"
                  }`}
                >
                  <Avatar initials={conversation.initials} className={conversation.avatarClass} />
                  <span className="min-w-0">
                    <span className="flex items-center justify-between gap-1">
                      <span className="flex min-w-0 items-center gap-1.5">
                        <span className="truncate text-[11px] font-bold text-slate-900">{conversation.name}</span>
                        <span className="rounded-full bg-slate-100 px-1.5 py-0.5 text-[8px] text-slate-600">{conversation.type === "group" ? "Group" : "Direct"}</span>
                      </span>
                      <span className="shrink-0 text-[9px] text-slate-500">{conversation.time}</span>
                    </span>
                    <span className="mt-1.5 flex items-center justify-between gap-2">
                      <span className="truncate text-[10px] text-slate-600">{conversation.preview}</span>

                    </span>
                  </span>
                </button>
              );
            })}

            {communicationsStatus === "success" && visibleConversations.length === 0 && (
              <div className="px-4 py-10 text-center text-[11px] text-slate-500">No conversations found.</div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setShowAll((current) => !current)}
            className="flex h-12 shrink-0 items-center justify-center gap-2 border-t border-slate-100 text-[10px] font-medium text-slate-600 hover:bg-slate-50"
          >
            {showAll ? "Show fewer conversations" : "Load more conversations"}
            <LuChevronDown className={`transition-transform ${showAll ? "rotate-180" : ""}`} aria-hidden="true" />
          </button>
        </aside>

        <main className="flex min-h-0 min-w-0 flex-col bg-white">
          <header className="flex h-[58px] shrink-0 items-center gap-3 border-b border-slate-200 px-3">
            <button type="button" onClick={() => router.back()} aria-label="Go back" className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100">
              <LuArrowLeft aria-hidden="true" />
            </button>
            <Avatar initials={selected.initials} className={selected.avatarClass} />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <h2 className="truncate text-[13px] font-bold text-slate-900">{selected.name}</h2>
                <span className="text-[10px] text-slate-500">{selected.type === "group" ? "Group conversation" : "Direct conversation"}</span>
              </div>
              <p className="mt-1 truncate text-[10px] text-slate-600">
                Participant ID: {selected.participantId}
              </p>
            </div>
            <button type="button" aria-label="More conversation options" className="rounded-lg p-2 text-slate-600 hover:bg-slate-100">
              <LuEllipsisVertical aria-hidden="true" />
            </button>
          </header>

          <div className="min-h-0 flex-1 overflow-y-auto bg-[#fcfdfc] px-3 py-3 [scrollbar-color:#cbd5e1_transparent] [scrollbar-width:thin]">
            <div className="mx-auto max-w-[610px] space-y-3">
                {!activeConversationId && communicationsStatus === "success" && (
                  <p className="py-10 text-center text-[11px] text-slate-500">No conversations available.</p>
                )}
                {activeMessageStatus === "loading" && activeMessages.length === 0 && (
                  <p className="py-8 text-center text-[11px] text-slate-500">Loading messages...</p>
                )}
                {activeMessageError && (
                  <div className="py-6 text-center text-[11px] text-rose-600">
                    <p>{activeMessageError}</p>
                    {activeConversationId && <button type="button" onClick={() => void fetchMessages(activeConversationId)} className="mt-2 font-semibold underline">Try again</button>}
                  </div>
                )}
                {activeMessages.map((chatMessage, index) => {
                  const sentByCurrentUser = (typeof chatMessage.sender === "string" ? chatMessage.sender : chatMessage.sender._id) === currentUserId;
                  const sentAt = new Date(chatMessage.createdAt);
                  const previousAt = index > 0 ? new Date(activeMessages[index - 1].createdAt) : null;
                  const startsNewDay = !previousAt || sentAt.toDateString() !== previousAt.toDateString();
                  const time = new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit" }).format(sentAt);
                  const date = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" }).format(sentAt);
                  const messageText = chatMessage.text || chatMessage.attachment?.fileName || "Shared attachment";

                  return (
                    <div key={chatMessage._id}>
                      {startsNewDay && <DateSeparator>{date}</DateSeparator>}
                      {sentByCurrentUser ? (
                        <OutgoingMessage time={time}>{messageText}</OutgoingMessage>
                      ) : (
                        <IncomingMessage time={time} initials={selected.initials} avatarClass={selected.avatarClass}>{messageText}</IncomingMessage>
                      )}
                    </div>
                  );
                })}
                {activeMessageStatus === "success" && activeMessages.length === 0 && (
                  <p className="py-10 text-center text-[11px] text-slate-500">No messages in this conversation yet.</p>
                )}
                {sentMessages.map((sentMessage, index) => (
                  <OutgoingMessage key={sentMessage.time + index} time={sentMessage.time}>
                    {sentMessage.text}
                  </OutgoingMessage>
                ))}
              </div>
            </div>

          <form onSubmit={handleSend} className="flex h-[64px] shrink-0 items-center gap-2 border-t border-slate-200 bg-white px-3">
            <label className="cursor-pointer rounded-lg p-2 text-lg text-slate-600 hover:bg-slate-100" aria-label="Attach a file">
              <LuPaperclip aria-hidden="true" />
              <input type="file" className="sr-only" multiple />
            </label>
            <div className="flex h-11 min-w-0 flex-1 items-center rounded-xl border border-slate-200 bg-white px-3 shadow-inner focus-within:border-emerald-600 focus-within:ring-2 focus-within:ring-emerald-100">
              <input
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                placeholder="Type a message..."
                className="min-w-0 flex-1 bg-transparent text-[11px] outline-none placeholder:text-slate-400"
              />
              <button type="button" aria-label="Add emoji" className="rounded-full p-1 text-lg text-slate-500 hover:text-slate-800">
                <LuSmile aria-hidden="true" />
              </button>
            </div>
            <button
              type="submit"
              aria-label="Send message"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-700 text-lg text-white shadow-md shadow-emerald-900/15 transition-colors hover:bg-emerald-800 disabled:cursor-not-allowed disabled:bg-slate-300"
              disabled={!message.trim() || !activeConversationId}
            >
              <LuSend aria-hidden="true" />
            </button>
          </form>
        </main>

        <aside className="min-h-0 overflow-y-auto border-l border-slate-200 bg-[#fbfcfc] [scrollbar-color:#cbd5e1_transparent] [scrollbar-width:thin]" aria-label="Conversation details">
          <div className="sticky top-0 z-10 grid h-[42px] grid-cols-2 border-b border-slate-200 bg-white">
            {(["Details", "Activity"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setDetailsTab(tab)}
                className={`border-b-2 text-[11px] font-semibold transition-colors ${detailsTab === tab ? "border-emerald-700 text-emerald-800" : "border-transparent text-slate-500 hover:text-slate-700"}`}
              >
                {tab}
              </button>
            ))}
          </div>

          {detailsTab === "Details" ? (
            <div className="space-y-3 p-2.5">
              <section className="rounded-xl border border-slate-200 bg-white p-3">
                <div className="flex items-center gap-3 border-b border-slate-100 px-1 pb-3">
                  <Avatar initials={selected.initials} className={selected.avatarClass} large />
                  <div className="min-w-0">
                    <h3 className="truncate text-[13px] font-bold text-slate-900">{selected.name}</h3>
                    <p className="mt-1 text-[10px] text-slate-500">{selected.type === "group" ? "Group conversation" : "Direct conversation"}</p>
                  </div>
                </div>
                <dl className="pt-2 text-[10px]">
                  {[
                    ["Conversation ID", selected.participantId === "—" ? "—" : activeConversationId || "—"],
                    ["Participants", String(selectedCommunication?.participants.length ?? 0)],
                    ["Participant ID", selected.participantId],
                    ["Last activity", selected.time || "—"],
                  ].map(([label, value]) => (
                    <div key={label} className="grid grid-cols-[100px_1fr] border-b border-slate-100 px-1 py-2 last:border-b-0">
                      <dt className="text-slate-500">{label}</dt>
                      <dd className="truncate font-medium text-slate-700">{value}</dd>
                    </div>
                  ))}
                </dl>
              </section>

              <section className="rounded-xl border border-slate-200 bg-white p-3">
                <h3 className="mb-2 flex items-center gap-2 text-[12px] font-bold text-slate-900">
                  <LuPaperclip aria-hidden="true" /> Shared files
                </h3>
                {sharedFiles.length === 0 ? (
                  <p className="py-3 text-[10px] text-slate-500">No files shared in this conversation.</p>
                ) : (
                  <div className="space-y-1.5">
                    {sharedFiles.map((item) => (
                      <div key={item._id} className="flex items-center justify-between gap-2 rounded-lg border border-slate-100 p-2">
                        <span className="min-w-0 truncate text-[10px] font-medium text-slate-700">{item.attachment?.fileName || "Attachment"}</span>
                        {item.attachment?.url && (
                          <a href={item.attachment.url} target="_blank" rel="noreferrer" aria-label="Open shared file" className="shrink-0 rounded p-1 text-slate-600 hover:bg-slate-100">
                            <LuDownload aria-hidden="true" />
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          ) : (
            <div className="space-y-3 p-3">
              <h3 className="text-[13px] font-bold text-slate-900">Recent Activity</h3>
              {activeMessages.length === 0 ? (
                <p className="py-4 text-[10px] text-slate-500">No message activity yet.</p>
              ) : activeMessages.slice().reverse().map((item) => (
                <div key={item._id} className="relative border-l-2 border-emerald-100 pl-4">
                  <span className="absolute -left-[5px] top-1 h-2 w-2 rounded-full bg-emerald-600" />
                  <p className="text-[10px] text-slate-700">{item.text || item.attachment?.fileName || "Shared attachment"}</p>
                  <p className="mt-1 text-[9px] text-slate-400">{new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" }).format(new Date(item.createdAt))}</p>
                </div>
              ))}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

function BellActionIcon() {
  return (
    <span className="relative">
      <LuClipboardCheck aria-hidden="true" />
      <LuCheckCheck className="absolute -bottom-1 -right-1 text-[9px]" aria-hidden="true" />
    </span>
  );
}
