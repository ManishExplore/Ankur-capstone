import type { GuidedChallengeAssessment } from "../types";
import { redactStudentNames, ruleBasedTagNote, runGuardrailCheck } from "./ruleEngine";

export const CREATIVE_MEDIA_TYPES = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
export const PERFORMANCE_MEDIA_TYPES = ["video/webm", "video/mp4"];
export const MAX_CREATIVE_BYTES = 4 * 1024 * 1024;
export const MAX_PERFORMANCE_BYTES = 1024 * 1024;
export const PERFORMANCE_SEGMENT_MS = 6000;
export const MAX_PERFORMANCE_SEGMENTS = 6;

export function assessGuidedText(text: string): GuidedChallengeAssessment | null {
  const answer = redactStudentNames(text.trim().replace(/\s+/g, " ")).slice(0, 700);
  if (answer.split(" ").length < 6 || !runGuardrailCheck(answer).passed) return null;

  const { ids } = ruleBasedTagNote(answer, { defaultToCuriosity: false });
  // A description of an intended retry is different from a retry the child actually performed.
  const strengths = ids.filter((id) => id !== "per");
  if (!strengths.length) return null;

  return { evidence: answer, strengths, signal: "can", source: "rules" };
}
