import { isReported, STRENGTH_BY_ID } from "../data/seedData";
import type { GeneratedStory, Observation, Student } from "../types";
import { filterReportedObservations } from "../utils/ruleEngine";

export interface WhatsAppStatus {
  cloudApiConfigured: boolean;
  webhookPath: string;
  inboundCount?: number;
}

export interface InboundWhatsAppMessage {
  id: string;
  from: string;
  text: string;
  receivedAt: string;
}

export async function getWhatsAppStatus(): Promise<WhatsAppStatus> {
  const resp = await fetch("/api/whatsapp/status");
  const raw = await resp.text();
  try {
    return JSON.parse(raw) as WhatsAppStatus;
  } catch {
    return { cloudApiConfigured: false, webhookPath: "/api/whatsapp/webhook", inboundCount: 0 };
  }
}

export async function getInboundWhatsAppMessages(): Promise<InboundWhatsAppMessage[]> {
  const resp = await fetch("/api/whatsapp/inbound");
  const raw = await resp.text();
  try {
    const parsed = JSON.parse(raw) as { messages?: InboundWhatsAppMessage[] };
    return Array.isArray(parsed.messages) ? parsed.messages : [];
  } catch {
    return [];
  }
}

export async function sendWhatsAppCloudMessage(params: {
  to: string;
  message: string;
  studentName?: string;
}): Promise<{ messageId: string }> {
  const resp = await fetch("/api/whatsapp/send", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params),
  });
  const raw = await resp.text();
  let data: { messageId?: string; error?: string };
  try {
    data = JSON.parse(raw);
  } catch {
    throw new Error(`Unexpected response from WhatsApp service (HTTP ${resp.status}).`);
  }
  if (!resp.ok) {
    throw new Error(data.error || "WhatsApp Cloud API send failed.");
  }
  return { messageId: String(data.messageId || "sent") };
}

export function formatWhatsAppPhoneDigits(phone: string): string {
  return phone.replace(/[^\d]/g, "");
}

export function buildWhatsAppShareUrl(phone: string, message: string): string {
  const digits = formatWhatsAppPhoneDigits(phone);
  const encoded = encodeURIComponent(message);
  return digits
    ? `https://wa.me/${digits}?text=${encoded}`
    : `https://wa.me/?text=${encoded}`;
}

export function formatParentCardWhatsAppMessage(params: {
  student: Student;
  schoolName: string;
  observations: Observation[];
  story?: GeneratedStory;
}): string {
  const { student, schoolName, observations, story } = params;
  const reportedObs = filterReportedObservations(observations);
  const topStrengthNames = Array.from(
    new Set(
      reportedObs
        .flatMap((o) => o.c)
        .filter((cid) => isReported(cid))
        .map((cid) => STRENGTH_BY_ID[cid]?.name)
        .filter(Boolean),
    ),
  ).slice(0, 3);

  const lines: string[] = [
    `*Ankur · ${schoolName}*`,
    `${student.name} (Class ${student.classLabel})`,
    "",
  ];

  if (story) {
    lines.push(`*${story.headline}*`);
    for (const p of story.paragraphs) {
      lines.push(p);
    }
    if (story.homePrompt) {
      lines.push("");
      lines.push(`_${story.homePrompt}_`);
    }
  } else {
    lines.push(
      `Natural strengths spotted (${reportedObs.length} moments): ${
        topStrengthNames.join(", ") || "Curiosity & Inquiry"
      }.`,
    );
    const recent = reportedObs.slice(0, 2);
    for (const o of recent) {
      lines.push(`• (${o.ctx}) ${o.text}`);
    }
  }

  lines.push("");
  lines.push("Shared with zero marks or rankings. Reply with a moment you noticed at home!");
  return lines.join("\n");
}
