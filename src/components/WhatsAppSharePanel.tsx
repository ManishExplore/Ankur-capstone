import { useEffect, useState } from "react";
import { Check, Copy, ExternalLink, MessageCircle, Send } from "lucide-react";
import {
  buildWhatsAppShareUrl,
  getWhatsAppStatus,
  sendWhatsAppCloudMessage,
} from "../services/whatsappClient";

interface WhatsAppSharePanelProps {
  recipientName: string;
  defaultPhone: string;
  initialMessage: string;
  onSent?: (mode: "cloud" | "link", phone: string) => void;
}

export function WhatsAppSharePanel({
  recipientName,
  defaultPhone,
  initialMessage,
  onSent,
}: WhatsAppSharePanelProps) {
  const [phone, setPhone] = useState(defaultPhone);
  const [message, setMessage] = useState(initialMessage);
  const [cloudConfigured, setCloudConfigured] = useState<boolean>(false);
  const [sending, setSending] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setPhone(defaultPhone);
  }, [defaultPhone]);

  useEffect(() => {
    setMessage(initialMessage);
  }, [initialMessage]);

  useEffect(() => {
    getWhatsAppStatus().then((st) => setCloudConfigured(st.cloudApiConfigured));
  }, []);

  const waHref = buildWhatsAppShareUrl(phone, message);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setErrorMsg("Unable to copy automatically — select the text above to copy.");
    }
  };

  const handleCloudSend = async () => {
    setSending(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const res = await sendWhatsAppCloudMessage({
        to: phone,
        message,
        studentName: recipientName,
      });
      setStatusMsg(`Delivered via WhatsApp Cloud API (ID: ${res.messageId}).`);
      onSent?.("cloud", phone);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not send WhatsApp message.");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="bg-[#F8FAFC] border border-[#0F172A]/10 rounded-xl p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-semibold text-[#0F172A]">
          <MessageCircle className="w-4 h-4 text-[#059669]" />
          <span>Share on WhatsApp · {recipientName}</span>
        </div>
        <span className="text-xs text-[#64748B]">
          {cloudConfigured
            ? "WhatsApp Cloud API ready"
            : "Direct wa.me link active (add Cloud API secrets for 1-click delivery)"}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <label className="block space-y-1">
          <span className="text-xs font-medium text-[#334155]">Parent WhatsApp number</span>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+919800000102"
            className="w-full h-9 px-3 text-xs font-mono bg-white border border-[#0F172A]/12 rounded-lg focus:outline-none focus:border-[#2563EB]"
          />
        </label>
        <div className="sm:col-span-2 flex items-end justify-end gap-2 flex-wrap">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#0F172A] bg-white border border-[#0F172A]/12 hover:bg-[#F1F5F9] rounded-lg cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-[#059669]" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? "Copied" : "Copy text"}</span>
          </button>

          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => onSent?.("link", phone)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#25D366] hover:bg-[#1EB958] rounded-lg whitespace-nowrap shrink-0"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Open in WhatsApp</span>
          </a>

          {cloudConfigured && (
            <button
              type="button"
              onClick={handleCloudSend}
              disabled={sending || !message.trim()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-50 rounded-lg cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{sending ? "Sending…" : "Send via Cloud API"}</span>
            </button>
          )}
        </div>
      </div>

      <textarea
        rows={5}
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        aria-label="WhatsApp message preview"
        className="w-full p-3 text-xs leading-relaxed bg-white border border-[#0F172A]/12 rounded-lg focus:outline-none focus:border-[#2563EB]"
      />

      {statusMsg && (
        <div className="text-xs text-[#047857] font-medium">{statusMsg}</div>
      )}
      {errorMsg && (
        <div role="alert" className="text-xs text-[#991B1B]">{errorMsg}</div>
      )}
    </div>
  );
}
