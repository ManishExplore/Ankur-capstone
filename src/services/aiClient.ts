import { STRENGTH_BY_ID, STRENGTHS, STUDENTS } from "../data/seedData";
import type {
  GeneratedStory,
  Language,
  Observation,
  StrengthId,
} from "../types";
import {
  filterReportedObservations,
  buildAnonymizedSchoolSnapshot,
  redactStudentNames,
  ruleBasedAskAnkur,
  ruleBasedCheckExample,
  ruleBasedGenerateStory,
  ruleBasedParseRecall,
  ruleBasedTagNote,
} from "../utils/ruleEngine";

async function parseJsonResponse<T = Record<string, unknown>>(resp: Response): Promise<T> {
  const raw = await resp.text();
  const contentType = resp.headers.get("content-type") || "";
  if (!contentType.includes("application/json") && raw.trim().startsWith("<")) {
    throw new Error(
      `Server returned an HTML page (HTTP ${resp.status}) instead of JSON. Please refresh the page and try again.`,
    );
  }
  try {
    return JSON.parse(raw) as T;
  } catch {
    throw new Error(`Invalid JSON response from server (HTTP ${resp.status}).`);
  }
}

export async function tagObservationNote(
  text: string,
  aiEnabled: boolean,
): Promise<{ ids: StrengthId[]; reason: string; source: "ai" | "rules" }> {
  if (!aiEnabled) {
    const res = ruleBasedTagNote(text);
    return { ...res, source: "rules" };
  }

  const redacted = redactStudentNames(text);
  const resp = await fetch("/api/ai/tag", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      text: redacted,
      strengths: STRENGTHS.map((s) => ({ id: s.id, name: s.name, cue: s.cue })),
    }),
  });
  const data = await parseJsonResponse<{ ids?: StrengthId[]; reason?: string; error?: string }>(resp);
  if (!resp.ok) {
    throw new Error(data.error || "Unable to tag note with Gemini.");
  }
  const ids = Array.isArray(data.ids) ? data.ids : [];
  return {
    ids: ids.length > 0 ? ids : ["cur"],
    reason: String(data.reason || "Matched to visible actions in the observation."),
    source: "ai",
  };
}

export async function checkParentExample(
  text: string,
  strengthId: StrengthId,
  aiEnabled: boolean,
): Promise<{
  specific: boolean;
  issues: string[];
  encouragement: string;
  source: "ai" | "rules";
}> {
  const strengthName = STRENGTH_BY_ID[strengthId].name;
  if (!aiEnabled) {
    return { ...ruleBasedCheckExample(text, strengthName), source: "rules" };
  }

  const redacted = redactStudentNames(text);
  const resp = await fetch("/api/ai/check-example", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text: redacted, strength: strengthName }),
  });
  const data = await parseJsonResponse<{
    specific?: boolean;
    issues?: string[];
    encouragement?: string;
    error?: string;
  }>(resp);
  if (!resp.ok) {
    throw new Error(data.error || "Unable to check example with Gemini.");
  }
  return {
    specific: Boolean(data.specific),
    issues: Array.isArray(data.issues) ? data.issues : [],
    encouragement: String(data.encouragement || ""),
    source: "ai",
  };
}

export async function synthesizeChildStory(
  studentId: string,
  language: Language,
  observations: Observation[],
  aiEnabled: boolean,
): Promise<GeneratedStory> {
  const student = STUDENTS.find((s) => s.id === studentId);
  const childName = student?.name ?? "Your child";
  const childCode = student?.code ?? "Child";
  const mine = filterReportedObservations(observations.filter((o) => o.sid === studentId));

  if (!aiEnabled) {
    return ruleBasedGenerateStory(childName, language, mine);
  }

  const resp = await fetch("/api/ai/story", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      childCode,
      language,
      observations: mine.map((o) => ({
        id: o.id,
        ctx: o.ctx,
        when: o.when,
        text: redactStudentNames(o.text),
        strengths: o.c.map((cid) => STRENGTH_BY_ID[cid].name),
      })),
    }),
  });
  const data = await parseJsonResponse<{
    headline?: string;
    paragraphs?: string[];
    homePrompt?: string;
    citedIds?: string[];
    guardrail?: { passed?: boolean };
    error?: string;
  }>(resp);
  if (!resp.ok) {
    throw new Error(data.error || "Unable to generate story with Gemini.");
  }

  const replaceCode = (str: string) =>
    str
      .replace(new RegExp(childCode, "gi"), childName)
      .replace(/\bthe child\b/gi, childName);

  return {
    headline: replaceCode(String(data.headline || `${childName}'s Term Story`)),
    paragraphs: Array.isArray(data.paragraphs) ? data.paragraphs.map((p: string) => replaceCode(p)) : [],
    homePrompt: replaceCode(String(data.homePrompt || "")),
    citedIds: Array.isArray(data.citedIds) ? data.citedIds : [],
    source: "ai",
    guardrailPassed: Boolean(data.guardrail?.passed ?? true),
    language,
    generatedAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
  };
}

export async function askAnkurSchool(
  question: string,
  observations: Observation[],
  aiEnabled: boolean,
): Promise<{
  answer: string;
  citations: string[];
  nextStep: string;
  guardrailPassed: boolean;
  source: "ai" | "rules";
}> {
  if (!aiEnabled) {
    return { ...ruleBasedAskAnkur(question, observations), source: "rules" };
  }

  const snapshot = buildAnonymizedSchoolSnapshot(observations);
  const resp = await fetch("/api/ai/ask", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question: redactStudentNames(question), summary: snapshot }),
  });
  const data = await parseJsonResponse<{
    answer?: string;
    citations?: string[];
    nextStep?: string;
    guardrail?: { passed?: boolean };
    error?: string;
  }>(resp);
  if (!resp.ok) {
    throw new Error(data.error || "Ask Ankur request failed.");
  }

  return {
    answer: String(data.answer || ""),
    citations: Array.isArray(data.citations) ? data.citations : [],
    nextStep: String(data.nextStep || ""),
    guardrailPassed: Boolean(data.guardrail?.passed ?? true),
    source: "ai",
  };
}

export async function parseMultiChildRecall(
  note: string,
  aiEnabled: boolean,
): Promise<{
  items: { studentId: string; text: string; strengthIds: StrengthId[]; sig: "can" | "persist" | "choose" }[];
  source: "ai" | "rules";
}> {
  if (!aiEnabled) {
    return { items: ruleBasedParseRecall(note), source: "rules" };
  }

  let codedNote = note;
  for (const s of STUDENTS) {
    codedNote = codedNote.replace(new RegExp(`\\b${s.name}\\b`, "gi"), s.code);
  }

  const resp = await fetch("/api/ai/recall", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      note: codedNote,
      students: STUDENTS.map((s) => ({ id: s.id, code: s.code })),
      strengths: STRENGTHS.map((s) => ({ id: s.id, name: s.name })),
    }),
  });
  const data = await parseJsonResponse<{
    items?: { studentId: string; text: string; strengthIds: StrengthId[]; sig: string }[];
    error?: string;
  }>(resp);
  if (!resp.ok) {
    throw new Error(data.error || "Unable to parse recall note with Gemini.");
  }
  const items = Array.isArray(data.items)
    ? data.items.map((item) => {
        const student = STUDENTS.find((s) => s.id === item.studentId);
        let text = String(item.text || "");
        if (student) {
          text = text.replace(new RegExp(student.code, "gi"), student.name);
        }
        return {
          studentId: student ? student.id : STUDENTS[0].id,
          text,
          strengthIds: Array.isArray(item.strengthIds)
            ? (item.strengthIds.slice(0, 2) as StrengthId[])
            : (["cur"] as StrengthId[]),
          sig: (item.sig === "persist" || item.sig === "choose" ? item.sig : "can") as "can" | "persist" | "choose",
        };
      })
    : [];

  return { items, source: "ai" };
}
