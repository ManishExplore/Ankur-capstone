export interface SupportChatMessage {
  role: "user" | "assistant";
  text: string;
}

export interface FeedbackEntry {
  id: string;
  ts: string;
  role: string;
  category: string;
  rating: number;
  message: string;
}

async function parseJson<T>(resp: Response): Promise<T> {
  const raw = await resp.text();
  try {
    return JSON.parse(raw) as T;
  } catch {
    throw new Error(`Unexpected server response (HTTP ${resp.status}).`);
  }
}

export async function askSupportAgent(
  messages: SupportChatMessage[],
  contextRole: string,
): Promise<{ reply: string; source: "ai" }> {
  const resp = await fetch("/api/support/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ messages, contextRole }),
  });
  const data = await parseJson<{ reply?: string; error?: string }>(resp);
  if (!resp.ok) {
    throw new Error(data.error || "Support agent could not respond.");
  }
  return {
    reply: String(data.reply || ""),
    source: "ai",
  };
}

export async function listFeedback(): Promise<FeedbackEntry[]> {
  const resp = await fetch("/api/feedback");
  const data = await parseJson<{ items?: FeedbackEntry[]; error?: string }>(resp);
  if (!resp.ok) {
    throw new Error(data.error || "Could not load feedback.");
  }
  return Array.isArray(data.items) ? data.items : [];
}

export async function submitFeedback(payload: {
  role: string;
  category: string;
  rating: number;
  message: string;
}): Promise<FeedbackEntry> {
  const resp = await fetch("/api/feedback", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await parseJson<{ item?: FeedbackEntry; error?: string }>(resp);
  if (!resp.ok || !data.item) {
    throw new Error(data.error || "Could not save feedback.");
  }
  return data.item;
}
