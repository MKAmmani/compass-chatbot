"use client";

import { useState } from "react";
import type { AuthUser, ConversationSummary } from "@/lib/api";
import ThemeToggle from "./ThemeToggle";

type SidebarProps = {
  conversations: ConversationSummary[];
  activeId: string | null;
  open: boolean;
  user: AuthUser | null;
  onClose: () => void;
  onNewChat: () => void;
  onSelect: (id: string) => void;
  onDelete: (id: string) => void;
  onRename: (id: string, title: string) => void;
  onLogout: () => void;
};

export default function Sidebar({
  conversations,
  activeId,
  open,
  user,
  onClose,
  onNewChat,
  onSelect,
  onDelete,
  onRename,
  onLogout,
}: SidebarProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState("");

  function startEditing(conversation: ConversationSummary) {
    setEditingId(conversation.id);
    setDraft(conversation.title);
  }

  function commitEdit() {
    const title = draft.trim();
    if (editingId && title) {
      onRename(editingId, title);
    }
    setEditingId(null);
  }
  return (
    <>
      {/* Mobile overlay */}
      {open && (
        <div
          className="fixed inset-0 z-30 bg-black/40 backdrop-blur-sm md:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-72 flex-col border-r border-edge bg-surface transition-transform duration-200 md:static md:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Brand */}
        <div className="flex items-center gap-2.5 px-5 pb-2 pt-5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/30">
            <svg className="h-4.5 w-4.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" />
            </svg>
          </div>
          <span className="text-[15px] font-semibold tracking-tight">Compass</span>
        </div>

        {/* New chat */}
        <div className="px-4 pb-2 pt-3">
          <button
            onClick={onNewChat}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 px-4 py-2.5 text-sm font-medium text-white shadow-md shadow-indigo-500/25 transition-transform hover:scale-[1.02] active:scale-[0.98]"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              <path d="M12 5v14M5 12h14" />
            </svg>
            New chat
          </button>
        </div>

        {/* Conversation list */}
        <nav className="flex-1 overflow-y-auto px-3 py-3">
          {conversations.length === 0 ? (
            <p className="px-3 py-6 text-center text-xs text-muted">
              No conversations yet.
              <br />
              Start by describing a problem.
            </p>
          ) : (
            <ul className="space-y-0.5">
              {conversations.map((conversation) => (
                <li key={conversation.id} className="group relative">
                  {editingId === conversation.id ? (
                    <input
                      autoFocus
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                      onBlur={commitEdit}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") commitEdit();
                        if (e.key === "Escape") setEditingId(null);
                      }}
                      className="w-full rounded-lg border border-accent/50 bg-background px-3 py-2 text-sm outline-none"
                      maxLength={100}
                    />
                  ) : (
                    <>
                      <button
                        onClick={() => onSelect(conversation.id)}
                        className={`w-full truncate rounded-lg py-2.5 pl-3 pr-14 text-left text-sm transition-colors ${
                          conversation.id === activeId
                            ? "bg-accent-soft font-medium text-accent"
                            : "text-foreground/80 hover:bg-accent-soft/60"
                        }`}
                        title={conversation.title}
                      >
                        {conversation.title}
                      </button>
                      <span className="absolute right-1.5 top-1/2 hidden -translate-y-1/2 items-center group-hover:flex">
                        <button
                          onClick={() => startEditing(conversation)}
                          className="rounded-md p-1.5 text-muted hover:bg-accent-soft hover:text-accent"
                          aria-label={`Rename "${conversation.title}"`}
                        >
                          <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
                          </svg>
                        </button>
                        <button
                          onClick={() => onDelete(conversation.id)}
                          className="rounded-md p-1.5 text-muted hover:bg-red-500/10 hover:text-red-500"
                          aria-label={`Delete "${conversation.title}"`}
                        >
                          <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                            <path d="M3 6h18M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2m3 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
                          </svg>
                        </button>
                      </span>
                    </>
                  )}
                </li>
              ))}
            </ul>
          )}
        </nav>

        {/* Footer */}
        <div className="space-y-1 border-t border-edge p-3">
          <ThemeToggle />
          <div className="flex items-center gap-3 rounded-xl px-3 py-2">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent-soft text-xs font-semibold text-accent">
              {user?.name?.charAt(0).toUpperCase() ?? "?"}
            </div>
            <span className="min-w-0 flex-1 truncate text-sm text-foreground/90">
              {user?.name ?? "…"}
            </span>
            <button
              onClick={onLogout}
              className="rounded-md p-1.5 text-muted transition-colors hover:bg-red-500/10 hover:text-red-500"
              aria-label="Sign out"
              title="Sign out"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" />
              </svg>
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
