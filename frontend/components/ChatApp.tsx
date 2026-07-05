"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  type AuthUser,
  type ChatMessage,
  type ConversationSummary,
  deleteConversation,
  getConversation,
  getToken,
  getUser,
  listConversations,
  logout,
  renameConversation,
  streamChat,
} from "@/lib/api";
import Composer from "./Composer";
import Messages from "./Messages";
import Sidebar from "./Sidebar";

const SUGGESTIONS = [
  "I keep procrastinating on an important project",
  "My team keeps missing deadlines and I don't know why",
  "I can't decide between two job offers",
];

export default function ChatApp() {
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const refreshConversations = useCallback(async () => {
    try {
      setConversations(await listConversations());
    } catch {
      // The sidebar list is non-critical; leave it as-is on failure.
    }
  }, []);

  useEffect(() => {
    if (!getToken()) {
      router.replace("/login");
      return;
    }
    getUser().then(setUser).catch(() => {});
    refreshConversations();
  }, [router, refreshConversations]);

  async function handleLogout() {
    abortRef.current?.abort();
    try {
      await logout();
    } finally {
      router.replace("/login");
    }
  }

  async function selectConversation(id: string) {
    abortRef.current?.abort();
    setSidebarOpen(false);
    setActiveId(id);
    setError(null);
    try {
      const detail = await getConversation(id);
      setMessages(detail.messages);
    } catch {
      setError("Could not load that conversation.");
      setMessages([]);
    }
  }

  function newChat() {
    abortRef.current?.abort();
    setSidebarOpen(false);
    setActiveId(null);
    setMessages([]);
    setError(null);
  }

  async function handleRename(id: string, title: string) {
    try {
      const updated = await renameConversation(id, title);
      setConversations((current) =>
        current.map((c) => (c.id === id ? { ...c, title: updated.title } : c)),
      );
    } catch {
      setError("Could not rename that conversation.");
    }
  }

  async function removeConversation(id: string) {
    try {
      await deleteConversation(id);
      setConversations((current) => current.filter((c) => c.id !== id));
      if (id === activeId) newChat();
    } catch {
      setError("Could not delete that conversation.");
    }
  }

  async function send(text: string, files: File[] = []) {
    setError(null);
    setStreaming(true);

    const attachmentNote =
      files.length > 0
        ? `\n\n📎 ${files.map((f) => f.name).join(", ")}`
        : "";
    const userMessage: ChatMessage = {
      id: `local-user-${Date.now()}`,
      role: "user",
      content: text + attachmentNote,
    };
    const assistantMessage: ChatMessage = {
      id: `local-assistant-${Date.now()}`,
      role: "assistant",
      content: "",
    };
    setMessages((current) => [...current, userMessage, assistantMessage]);

    const controller = new AbortController();
    abortRef.current = controller;
    const isNewConversation = activeId === null;

    try {
      await streamChat({
        message: text,
        conversationId: activeId ?? undefined,
        files,
        signal: controller.signal,
        onConversationId: (id) => setActiveId(id),
        onDelta: (delta) =>
          setMessages((current) =>
            current.map((message) =>
              message.id === assistantMessage.id
                ? { ...message, content: message.content + delta }
                : message,
            ),
          ),
      });

      if (isNewConversation) refreshConversations();
    } catch (caught) {
      if (!controller.signal.aborted) {
        setError(
          caught instanceof Error
            ? caught.message
            : "Something went wrong. Please try again.",
        );
        // Drop the empty assistant placeholder if nothing arrived.
        setMessages((current) =>
          current.filter(
            (message) =>
              message.id !== assistantMessage.id || message.content !== "",
          ),
        );
      }
    } finally {
      setStreaming(false);
      abortRef.current = null;
    }
  }

  function stop() {
    abortRef.current?.abort();
    setStreaming(false);
  }

  const activeTitle =
    conversations.find((c) => c.id === activeId)?.title ?? "New conversation";

  return (
    <div className="flex h-dvh">
      <Sidebar
        conversations={conversations}
        activeId={activeId}
        open={sidebarOpen}
        user={user}
        onClose={() => setSidebarOpen(false)}
        onNewChat={newChat}
        onSelect={selectConversation}
        onDelete={removeConversation}
        onRename={handleRename}
        onLogout={handleLogout}
      />

      <main className="flex min-w-0 flex-1 flex-col">
        {/* Header */}
        <header className="flex items-center gap-3 border-b border-edge bg-surface/80 px-4 py-3 backdrop-blur">
          <button
            onClick={() => setSidebarOpen(true)}
            className="rounded-lg p-1.5 text-muted hover:bg-accent-soft hover:text-foreground md:hidden"
            aria-label="Open sidebar"
          >
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M3 6h18M3 12h18M3 18h18" />
            </svg>
          </button>
          <h1 className="truncate text-sm font-medium text-foreground/90">
            {activeTitle}
          </h1>
        </header>

        {/* Messages / empty state */}
        <div className="flex-1 overflow-y-auto">
          {messages.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-6 px-6 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-lg shadow-indigo-500/30">
                <svg className="h-7 w-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10" />
                  <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" />
                </svg>
              </div>
              <div>
                <h2 className="text-xl font-semibold tracking-tight">
                  What problem can I help you untangle?
                </h2>
                <p className="mt-1.5 text-sm text-muted">
                  Describe what you&apos;re facing and I&apos;ll help you find a way
                  to approach it — step by step.
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-2">
                {SUGGESTIONS.map((suggestion) => (
                  <button
                    key={suggestion}
                    onClick={() => send(suggestion)}
                    className="rounded-full border border-edge bg-surface px-4 py-2 text-sm text-foreground/80 transition-colors hover:border-accent/40 hover:bg-accent-soft hover:text-accent"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <Messages messages={messages} streaming={streaming} error={error} />
          )}
        </div>

        <Composer streaming={streaming} onSend={send} onStop={stop} />
      </main>
    </div>
  );
}
