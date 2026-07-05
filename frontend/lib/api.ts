const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";
const TOKEN_KEY = "compass_token";

// --- Auth token handling ---

export function getToken(): string | null {
  return typeof window === "undefined" ? null : localStorage.getItem(TOKEN_KEY);
}

export function clearToken(): void {
  localStorage.removeItem(TOKEN_KEY);
}

function authHeaders(): Record<string, string> {
  const token = getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

/** Session expired or token revoked: clear it and send the user to login. */
function handleUnauthorized(): never {
  clearToken();
  window.location.href = "/login";
  throw new Error("Your session has expired. Please sign in again.");
}

// --- Types ---

export type AuthUser = {
  id: number;
  name: string;
  email: string;
};

export type ConversationSummary = {
  id: string;
  title: string;
  updated_at: string;
};

export type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
};

export type ConversationDetail = {
  id: string;
  title: string;
  messages: ChatMessage[];
};

// --- Core request helper ---

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      ...init,
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        ...authHeaders(),
        ...init?.headers,
      },
    });
  } catch {
    throw new Error("Cannot reach the server. Check your connection and that the backend is running.");
  }

  if (response.status === 401) handleUnauthorized();

  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.message ?? `Request failed (${response.status})`);
  }

  return response.status === 204 ? (undefined as T) : response.json();
}

// --- Auth ---

export async function register(data: {
  name: string;
  email: string;
  password: string;
  password_confirmation: string;
}): Promise<AuthUser> {
  const result = await request<{ token: string; user: AuthUser }>(
    "/api/auth/register",
    { method: "POST", body: JSON.stringify(data) },
  );
  localStorage.setItem(TOKEN_KEY, result.token);
  return result.user;
}

export async function login(email: string, password: string): Promise<AuthUser> {
  const result = await request<{ token: string; user: AuthUser }>(
    "/api/auth/login",
    { method: "POST", body: JSON.stringify({ email, password }) },
  );
  localStorage.setItem(TOKEN_KEY, result.token);
  return result.user;
}

export async function logout(): Promise<void> {
  try {
    await request("/api/auth/logout", { method: "POST" });
  } finally {
    clearToken();
  }
}

export function getUser(): Promise<AuthUser> {
  return request("/api/user");
}

// --- Conversations ---

export function listConversations(): Promise<ConversationSummary[]> {
  return request("/api/conversations");
}

export function getConversation(id: string): Promise<ConversationDetail> {
  return request(`/api/conversations/${id}`);
}

export function deleteConversation(id: string): Promise<void> {
  return request(`/api/conversations/${id}`, { method: "DELETE" });
}

export function renameConversation(
  id: string,
  title: string,
): Promise<ConversationSummary> {
  return request(`/api/conversations/${id}`, {
    method: "PATCH",
    body: JSON.stringify({ title }),
  });
}

// --- Chat streaming ---

type StreamChatOptions = {
  message: string;
  conversationId?: string;
  files?: File[];
  onConversationId?: (id: string) => void;
  onDelta: (text: string) => void;
  signal?: AbortSignal;
};

/**
 * Send a message and consume the SSE stream emitted by the Laravel backend.
 * Events arrive as `data: {"type":"text_delta","delta":"..."}` lines,
 * terminated by `data: [DONE]`.
 */
export async function streamChat({
  message,
  conversationId,
  files,
  onConversationId,
  onDelta,
  signal,
}: StreamChatOptions): Promise<void> {
  // Use multipart when files are attached, JSON otherwise. With FormData the
  // browser sets the Content-Type (with boundary) itself.
  let body: BodyInit;
  const headers: Record<string, string> = {
    Accept: "text/event-stream",
    ...authHeaders(),
  };

  if (files && files.length > 0) {
    const form = new FormData();
    form.append("message", message);
    if (conversationId) form.append("conversation_id", conversationId);
    for (const file of files) form.append("files[]", file);
    body = form;
  } else {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify({ message, conversation_id: conversationId });
  }

  let response: Response;
  try {
    response = await fetch(`${API_URL}/api/chat`, {
      method: "POST",
      headers,
      body,
      signal,
    });
  } catch (caught) {
    if (caught instanceof DOMException && caught.name === "AbortError") throw caught;
    throw new Error("Cannot reach the server. Check your connection and that the backend is running.");
  }

  if (response.status === 401) handleUnauthorized();

  if (response.status === 429) {
    throw new Error("You're sending messages too quickly. Wait a moment and try again.");
  }

  if (!response.ok || !response.body) {
    throw new Error(
      response.status === 422
        ? "Your message could not be sent. Please try again."
        : `The assistant is unavailable right now (${response.status}).`,
    );
  }

  const newConversationId = response.headers.get("X-Conversation-Id");
  if (newConversationId) {
    onConversationId?.(newConversationId);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });

    // SSE messages are separated by a blank line.
    const chunks = buffer.split("\n\n");
    buffer = chunks.pop() ?? "";

    for (const chunk of chunks) {
      for (const line of chunk.split("\n")) {
        if (!line.startsWith("data: ")) continue;

        const payload = line.slice(6).trim();
        if (payload === "[DONE]") return;

        let event: { type?: string; delta?: string; message?: string };
        try {
          event = JSON.parse(payload);
        } catch {
          continue;
        }

        if (event.type === "text_delta" && event.delta) {
          onDelta(event.delta);
        } else if (event.type?.includes("error")) {
          throw new Error(event.message ?? "The assistant hit an error.");
        }
      }
    }
  }
}
