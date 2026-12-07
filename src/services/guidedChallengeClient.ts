import type { ChallengeLevel } from "../data/guidedChallenges";
import type { ChildLanguage, GuidedChallengeAssessment } from "../types";
import { MAX_CREATIVE_BYTES, MAX_PERFORMANCE_BYTES } from "../utils/guidedChallenge";

type ChallengeRequest =
  | { mode: "voice"; level: ChallengeLevel; promptIndex: number; firstAnswer: string; followUpAnswer: string }
  | ({ mode: "creative"; firstAnswer: string } & ({ file: Blob } | { writtenWork: string }))
  | { mode: "performance"; file: Blob };

function encodeMedia(file: Blob, maxBytes: number) {
  if (!file.size || file.size > maxBytes) {
    throw new Error("This file is too large or empty.");
  }

  return new Promise<{ mimeType: string; data: string }>((resolve, reject) => {
    const reader = new FileReader();
    const mimeType = file.type.split(";")[0];
    reader.onload = () => resolve({
      mimeType,
      data: String(reader.result).split(",")[1],
    });
    reader.onerror = () => reject(new Error("Couldn’t read the file."));
    reader.readAsDataURL(file.slice(0, file.size, mimeType));
  });
}

export async function checkGuidedChallenge(
  request: ChallengeRequest,
  language: ChildLanguage,
  signal: AbortSignal,
): Promise<GuidedChallengeAssessment | null> {
  let body;
  if (request.mode === "voice") {
    body = request;
  } else if ("writtenWork" in request) {
    body = { ...request, mediaPermission: true };
  } else {
    body = {
      mode: request.mode,
      firstAnswer: request.mode === "creative" ? request.firstAnswer : undefined,
      mediaPermission: true,
      media: await encodeMedia(request.file, request.mode === "creative" ? MAX_CREATIVE_BYTES : MAX_PERFORMANCE_BYTES),
    };
  }
  const response = await fetch("/api/ai/guided-challenge", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...body, language }),
    signal,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data || typeof data !== "object" || !("assessment" in data)) {
    throw new Error(data?.error || "The guide couldn’t check this activity. Try again.");
  }
  return data.assessment;
}
