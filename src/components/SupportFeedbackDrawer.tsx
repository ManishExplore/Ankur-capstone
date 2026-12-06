import { useEffect, useState } from "react";
import {
  Bot,
  CheckCircle2,
  LifeBuoy,
  MessageSquarePlus,
  Send,
  Star,
  X,
} from "lucide-react";
import {
  askSupportAgent,
  listFeedback,
  submitFeedback,
  type FeedbackEntry,
  type SupportChatMessage,
} from "../services/supportClient";
import type { UserRole } from "../types";

interface SupportFeedbackDrawerProps {
  role: UserRole;
  isOpen: boolean;
  initialTab?: "support" | "feedback";
  onOpen: (tab?: "support" | "feedback") => void;
  onClose: () => void;
}

const STARTER_PROMPTS = [
  "How does the kid-friendly DISC compass stay non-judgmental?",
  "How does Ankur's rubric decide Emerging vs Consistent?",
  "What uses AI vs local rules in Ankur?",
  "How do I share a Term Story on WhatsApp?",
];

export function SupportFeedbackDrawer({
  role,
  isOpen,
  initialTab = "support",
  onOpen,
  onClose,
}: SupportFeedbackDrawerProps) {
  const [tab, setTab] = useState<"support" | "feedback">(initialTab);
  const [messages, setMessages] = useState<SupportChatMessage[]>([
    {
      role: "assistant",
      text: "Namaste! I am Ankur Guide. Ask me about Play Lab missions, the kid-friendly DISC compass, NEP 2020 rubric rules, Whisper voice notes, or privacy guardrails.",
    },
  ]);
  const [input, setInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);

  // Feedback state
  const [fbCategory, setFbCategory] = useState("Feature Idea");
  const [fbRating, setFbRating] = useState(5);
  const [fbMessage, setFbMessage] = useState("");
  const [fbSubmitting, setFbSubmitting] = useState(false);
  const [fbError, setFbError] = useState<string | null>(null);
  const [fbSuccess, setFbSuccess] = useState<string | null>(null);
  const [feedbackItems, setFeedbackItems] = useState<FeedbackEntry[]>([]);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (isOpen && tab === "feedback") {
      listFeedback()
        .then(setFeedbackItems)
        .catch(() => {
          // Ignore silent fetch error on empty load
        });
    }
  }, [isOpen, tab]);

  const sendSupportQuery = async (text: string) => {
    const clean = text.trim();
    if (!clean || isSending) return;
    const nextMessages: SupportChatMessage[] = [
      ...messages,
      { role: "user", text: clean },
    ];
    setMessages(nextMessages);
    setInput("");
    setChatError(null);
    setIsSending(true);
    try {
      const res = await askSupportAgent(nextMessages, role);
      setMessages((prev) => [...prev, { role: "assistant", text: res.reply }]);
    } catch (err) {
      setChatError(
        err instanceof Error
          ? err.message
          : "Support agent unavailable right now. Please try again.",
      );
    } finally {
      setIsSending(false);
    }
  };

  const handleSubmitFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fbMessage.trim() || fbSubmitting) return;
    setFbSubmitting(true);
    setFbError(null);
    setFbSuccess(null);
    try {
      const created = await submitFeedback({
        role,
        category: fbCategory,
        rating: fbRating,
        message: fbMessage.trim(),
      });
      setFeedbackItems((prev) => [created, ...prev]);
      setFbMessage("");
      setFbSuccess("Thank you! Your feedback has been saved for the Ankur team.");
      window.setTimeout(() => setFbSuccess(null), 4000);
    } catch (err) {
      setFbError(err instanceof Error ? err.message : "Could not save feedback.");
    } finally {
      setFbSubmitting(false);
    }
  };

  return (
    <>
      {/* Compact bottom-right launcher button */}
      {!isOpen && (
        <button
          type="button"
          onClick={() => onOpen("support")}
          className="fixed bottom-4 right-4 z-30 inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#0F1F3D] hover:bg-[#1E293B] border border-white/15 rounded-full shadow-lg transition-transform hover:-translate-y-0.5 cursor-pointer whitespace-nowrap shrink-0"
        >
          <LifeBuoy className="w-4 h-4 text-[#FBBF24]" />
          <span>Support & Feedback</span>
        </button>
      )}

      {/* Drawer overlay */}
      {isOpen && (
        <div className="fixed inset-0 z-50 bg-[#0F172A]/40 flex justify-end">
          <div className="w-full max-w-md bg-white h-full border-l border-[#0F172A]/10 shadow-2xl flex flex-col">
            {/* Header */}
            <div className="p-5 border-b border-[#0F172A]/8 flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-medium text-[#2563EB]">
                  Ankur Help & Pilot Feedback
                </div>
                <h2 className="font-display text-lg font-semibold text-[#0F172A]">
                  {tab === "support" ? "Ask Ankur Support Agent" : "Share School Feedback"}
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close support drawer"
                onClick={onClose}
                className="p-2 text-[#64748B] hover:text-[#0F172A] rounded-lg hover:bg-[#F1F5F9] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Segmented switch */}
            <div className="px-5 pt-4">
              <div className="grid grid-cols-2 gap-1 p-1 bg-[#F1F5F9] rounded-xl">
                <button
                  type="button"
                  onClick={() => setTab("support")}
                  className={`inline-flex items-center justify-center gap-1.5 py-2 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                    tab === "support"
                      ? "bg-white text-[#0F172A] shadow-xs"
                      : "text-[#475569]"
                  }`}
                >
                  <Bot className="w-3.5 h-3.5 text-[#2563EB]" />
                  <span>Support Agent</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTab("feedback")}
                  className={`inline-flex items-center justify-center gap-1.5 py-2 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                    tab === "feedback"
                      ? "bg-white text-[#0F172A] shadow-xs"
                      : "text-[#475569]"
                  }`}
                >
                  <MessageSquarePlus className="w-3.5 h-3.5 text-[#059669]" />
                  <span>Send Feedback</span>
                </button>
              </div>
            </div>

            {tab === "support" ? (
              <div className="flex-1 flex flex-col min-h-0 p-5 gap-3">
                {/* Quick starter chips */}
                <div className="flex flex-wrap gap-1.5">
                  {STARTER_PROMPTS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => sendSupportQuery(q)}
                      className="text-left text-[11px] text-[#1E40AF] bg-[#EFF6FF] hover:bg-[#DBEAFE] px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer"
                    >
                      {q}
                    </button>
                  ))}
                </div>

                {/* Chat history */}
                <div className="flex-1 overflow-y-auto space-y-3 pr-1">
                  {messages.map((m, idx) => (
                    <div
                      key={idx}
                      className={`p-3.5 rounded-2xl text-xs leading-relaxed ${
                        m.role === "user"
                          ? "bg-[#2563EB] text-white ml-8"
                          : "bg-[#F8FAFC] border border-[#0F172A]/8 text-[#0F172A] mr-6"
                      }`}
                    >
                      <div
                        className={`text-[10px] font-semibold mb-1 ${
                          m.role === "user" ? "text-[#DBEAFE]" : "text-[#2563EB]"
                        }`}
                      >
                        {m.role === "user" ? `You (${role})` : "Ankur Guide"}
                      </div>
                      <div className="whitespace-pre-wrap">{m.text}</div>
                    </div>
                  ))}
                  {isSending && (
                    <div className="p-3 rounded-2xl bg-[#F8FAFC] border border-[#0F172A]/8 text-xs text-[#64748B] mr-6">
                      Ankur Guide is thinking…
                    </div>
                  )}
                </div>

                {chatError && (
                  <div
                    role="alert"
                    className="text-xs text-[#991B1B] bg-[#FEF2F2] border border-[#DC2626]/20 rounded-xl px-3.5 py-2.5"
                  >
                    {chatError}
                  </div>
                )}

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    sendSupportQuery(input);
                  }}
                  className="flex items-center gap-2 pt-2 border-t border-[#0F172A]/8"
                >
                  <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="Ask anything about Ankur..."
                    className="flex-1 h-10 px-3 text-xs bg-[#F8FAFC] border border-[#0F172A]/12 rounded-xl focus:outline-none focus:border-[#2563EB]"
                  />
                  <button
                    type="submit"
                    disabled={isSending || !input.trim()}
                    aria-label="Send message to support agent"
                    className="h-10 px-3.5 bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-40 text-white rounded-xl inline-flex items-center justify-center cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </form>
              </div>
            ) : (
              <div className="flex-1 overflow-y-auto p-5 space-y-5">
                <form onSubmit={handleSubmitFeedback} className="space-y-4">
                  <div className="space-y-1.5">
                    <span className="text-xs font-medium text-[#334155] block">
                      Category
                    </span>
                    <div className="grid grid-cols-2 gap-2">
                      {["Feature Idea", "Classroom Story", "Bug Report", "UX Feedback"].map(
                        (cat) => (
                          <button
                            key={cat}
                            type="button"
                            onClick={() => setFbCategory(cat)}
                            className={`py-2 px-3 text-xs font-medium rounded-xl border transition-colors cursor-pointer ${
                              fbCategory === cat
                                ? "bg-[#EFF6FF] border-[#2563EB] text-[#1E40AF]"
                                : "bg-white border-[#0F172A]/10 text-[#475569] hover:bg-[#F8FAFC]"
                            }`}
                          >
                            {cat}
                          </button>
                        ),
                      )}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <span className="text-xs font-medium text-[#334155] block">
                      How helpful is Ankur so far?
                    </span>
                    <div className="flex items-center gap-1.5">
                      {[1, 2, 3, 4, 5].map((num) => (
                        <button
                          key={num}
                          type="button"
                          onClick={() => setFbRating(num)}
                          aria-label={`Rate ${num} out of 5`}
                          className={`p-2 rounded-lg border transition-colors cursor-pointer ${
                            fbRating >= num
                              ? "bg-[#FEF3C7] border-[#FBBF24] text-[#D97706]"
                              : "bg-white border-[#0F172A]/10 text-[#CBD5E1]"
                          }`}
                        >
                          <Star className="w-4 h-4 fill-current" />
                        </button>
                      ))}
                      <span className="text-xs font-mono text-[#64748B] ml-2 tabular-nums">
                        {fbRating} / 5
                      </span>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="feedback-msg" className="text-xs font-medium text-[#334155] block">
                      What worked well or what should we improve?
                    </label>
                    <textarea
                      id="feedback-msg"
                      rows={4}
                      value={fbMessage}
                      onChange={(e) => setFbMessage(e.target.value)}
                      placeholder="Tell us what helped in Class 6B or what felt confusing..."
                      className="w-full p-3 text-xs bg-[#F8FAFC] border border-[#0F172A]/12 rounded-xl focus:outline-none focus:border-[#2563EB]"
                    />
                  </div>

                  {fbError && (
                    <div role="alert" className="text-xs text-[#991B1B] bg-[#FEF2F2] rounded-xl px-3.5 py-2.5">
                      {fbError}
                    </div>
                  )}

                  {fbSuccess && (
                    <div className="text-xs text-[#047857] bg-[#ECFDF5] rounded-xl px-3.5 py-2.5 flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>{fbSuccess}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={fbSubmitting || fbMessage.trim().length < 3}
                    className="w-full py-2.5 px-4 text-xs font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-40 rounded-xl cursor-pointer"
                  >
                    {fbSubmitting ? "Saving feedback…" : "Submit Feedback"}
                  </button>
                </form>

                <div className="pt-4 border-t border-[#0F172A]/8 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-semibold text-[#0F172A]">
                      Recent pilot feedback ({feedbackItems.length})
                    </h3>
                    <span className="text-[11px] text-[#64748B]">Saved on server</span>
                  </div>
                  {feedbackItems.length === 0 ? (
                    <p className="text-xs text-[#64748B]">
                      No feedback notes submitted yet in this session.
                    </p>
                  ) : (
                    <div className="divide-y divide-[#0F172A]/8">
                      {feedbackItems.slice(0, 6).map((item) => (
                        <div key={item.id} className="py-2.5 space-y-1">
                          <div className="flex items-center justify-between text-[11px] text-[#64748B]">
                            <span className="font-medium text-[#0F172A]">
                              {item.category} · <span className="capitalize">{item.role}</span>
                            </span>
                            <span className="font-mono tabular-nums text-[#D97706]">
                              {item.rating}/5 · {item.ts}
                            </span>
                          </div>
                          <p className="text-xs text-[#334155] leading-relaxed">{item.message}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
