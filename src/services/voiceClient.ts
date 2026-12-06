import { STUDENTS } from "../data/seedData";
import type {
  Language,
  ObservationContext,
  ObservationSignal,
  StrengthId,
  UserRole,
} from "../types";
import { ruleBasedTagNote } from "../utils/ruleEngine";

export interface ParsedVoiceCommand {
  action: "navigate" | "log_observation" | "open_story" | "ask_ankur" | "unknown";
  role?: UserRole;
  tab?: string;
  studentId?: string;
  language?: Language;
  ctx?: ObservationContext;
  sig?: ObservationSignal;
  strengthIds?: StrengthId[];
  observationText?: string;
  question?: string;
  summary: string;
}

export interface VoiceCommandResult {
  transcript: string;
  engine: "whisper" | "text";
  command: ParsedVoiceCommand;
}

type WorkerOutMsg =
  | { type: "progress"; progress: number | null; statusText: string }
  | { type: "ready" }
  | { type: "status"; id?: number; statusText: string }
  | { type: "result"; id: number; text: string }
  | { type: "error"; id?: number; message: string };

let sharedWorker: Worker | null = null;
let workerReady = false;
let nextRequestId = 1;
const pendingJobs = new Map<
  number,
  {
    resolve: (text: string) => void;
    reject: (err: Error) => void;
    onStatus?: (statusText: string) => void;
  }
>();
const statusListeners = new Set<(statusText: string) => void>();

function getWhisperWorker(): Worker {
  if (!sharedWorker) {
    sharedWorker = new Worker(new URL("../workers/whisperWorker.ts", import.meta.url), {
      type: "module",
    });
    sharedWorker.addEventListener("message", (event: MessageEvent<WorkerOutMsg>) => {
      const msg = event.data;
      if (msg.type === "progress") {
        statusListeners.forEach((fn) => fn(msg.statusText));
        pendingJobs.forEach((job) => job.onStatus?.(msg.statusText));
        return;
      }
      if (msg.type === "ready") {
        workerReady = true;
        statusListeners.forEach((fn) => fn("Whisper ready"));
        return;
      }
      if (msg.type === "status" && typeof msg.id === "number") {
        pendingJobs.get(msg.id)?.onStatus?.(msg.statusText);
        return;
      }
      if (msg.type === "result" && typeof msg.id === "number") {
        workerReady = true;
        const job = pendingJobs.get(msg.id);
        if (job) {
          pendingJobs.delete(msg.id);
          job.resolve(msg.text);
        }
        return;
      }
      if (msg.type === "error") {
        if (typeof msg.id === "number") {
          const job = pendingJobs.get(msg.id);
          if (job) {
            pendingJobs.delete(msg.id);
            job.reject(new Error(msg.message || "Whisper transcription failed."));
          }
        } else {
          pendingJobs.forEach((job, id) => {
            pendingJobs.delete(id);
            job.reject(new Error(msg.message || "Whisper model failed to load."));
          });
        }
      }
    });
  }
  return sharedWorker;
}

export function isWhisperReady(): boolean {
  return workerReady;
}

export function preloadWhisperModel(onStatus?: (statusText: string) => void): () => void {
  if (typeof window === "undefined" || typeof Worker === "undefined") {
    return () => {};
  }
  if (onStatus) {
    statusListeners.add(onStatus);
    if (workerReady) onStatus("Whisper ready");
  }
  const worker = getWhisperWorker();
  if (!workerReady) {
    worker.postMessage({ type: "preload" });
  }
  return () => {
    if (onStatus) statusListeners.delete(onStatus);
  };
}

export function isWhisperRecordingSupported(): boolean {
  if (typeof window === "undefined") return false;
  return Boolean(
    navigator.mediaDevices &&
      typeof MediaRecorder !== "undefined" &&
      typeof AudioContext !== "undefined" &&
      typeof Worker !== "undefined",
  );
}

async function decodeBlobTo16kMonoFloat32(blob: Blob): Promise<Float32Array> {
  const arrayBuffer = await blob.arrayBuffer();
  const audioCtx = new AudioContext();
  try {
    const decoded = await audioCtx.decodeAudioData(arrayBuffer);
    const targetRate = 16000;
    const frameCount = Math.max(1, Math.ceil(decoded.duration * targetRate));
    const offline = new OfflineAudioContext(1, frameCount, targetRate);
    const source = offline.createBufferSource();

    // Mix all channels down to mono before resampling
    if (decoded.numberOfChannels > 1) {
      const mono = offline.createBuffer(1, decoded.length, decoded.sampleRate);
      const out = mono.getChannelData(0);
      for (let c = 0; c < decoded.numberOfChannels; c++) {
        const ch = decoded.getChannelData(c);
        for (let i = 0; i < decoded.length; i++) {
          out[i] += ch[i] / decoded.numberOfChannels;
        }
      }
      source.buffer = mono;
    } else {
      source.buffer = decoded;
    }

    source.connect(offline.destination);
    source.start(0);
    const rendered = await offline.startRendering();
    return rendered.getChannelData(0);
  } finally {
    await audioCtx.close().catch(() => {});
  }
}

export async function transcribeAudioBlobWithWhisper(
  blob: Blob,
  options?: { language?: string; onStatus?: (statusText: string) => void },
): Promise<string> {
  options?.onStatus?.("Preparing audio…");
  const audio = await decodeBlobTo16kMonoFloat32(blob);
  const worker = getWhisperWorker();
  const id = nextRequestId++;

  return new Promise<string>((resolve, reject) => {
    pendingJobs.set(id, {
      resolve,
      reject,
      onStatus: options?.onStatus,
    });
    worker.postMessage(
      {
        type: "transcribe",
        id,
        audio,
        language: options?.language || "english",
      },
      [audio.buffer],
    );
  });
}

export async function createWhisperRecorder(options?: {
  language?: string;
  onStatus?: (statusText: string) => void;
}): Promise<{
  stop: () => Promise<{ transcript: string }>;
  cancel: () => void;
}> {
  if (!isWhisperRecordingSupported()) {
    throw new Error("Microphone recording is not supported in this browser.");
  }

  // Start loading Whisper model in background while the user speaks
  const unsub = preloadWhisperModel(options?.onStatus);

  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  } catch (err) {
    unsub();
    if (err instanceof Error && (err.name === "NotAllowedError" || err.name === "PermissionDeniedError")) {
      throw new Error("Microphone permission blocked. Allow mic access in your browser bar.");
    }
    throw new Error("Could not access microphone. Check your mic connection and try again.");
  }

  const preferredMimes = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg"];
  const mimeType = preferredMimes.find((m) => MediaRecorder.isTypeSupported(m)) || "";
  const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
  const chunks: BlobPart[] = [];

  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) {
      chunks.push(e.data);
    }
  };

  recorder.start(250);

  return {
    stop: () =>
      new Promise<{ transcript: string }>((resolve, reject) => {
        recorder.onstop = async () => {
          stream.getTracks().forEach((t) => t.stop());
          try {
            const blob = new Blob(chunks, { type: recorder.mimeType || "audio/webm" });
            if (blob.size < 400) {
              unsub();
              reject(new Error("Recording was too short. Please speak for a moment and tap stop."));
              return;
            }
            const transcript = await transcribeAudioBlobWithWhisper(blob, {
              language: options?.language,
              onStatus: options?.onStatus,
            });
            unsub();
            resolve({ transcript });
          } catch (err) {
            unsub();
            reject(err instanceof Error ? err : new Error("Whisper transcription failed."));
          }
        };
        recorder.stop();
      }),
    cancel: () => {
      unsub();
      if (recorder.state !== "inactive") {
        recorder.stop();
      }
      stream.getTracks().forEach((t) => t.stop());
    },
  };
}

export function parseVoiceCommandLocal(transcript: string): ParsedVoiceCommand {
  const clean = transcript.trim();
  const lower = clean.toLowerCase();
  const matchedStudent = STUDENTS.find((s) => lower.includes(s.name.toLowerCase()));
  const lang: Language | undefined =
    lower.includes("hindi") || lower.includes("हिन्दी")
      ? "hi"
      : lower.includes("kannada") || lower.includes("ಕನ್ನಡ")
      ? "kn"
      : lower.includes("english")
      ? "en"
      : undefined;

  if (lower.includes("story") || lower.includes("कहानी") || lower.includes("ಕಥೆ")) {
    return {
      action: "open_story",
      role: "parent",
      tab: "story",
      studentId: matchedStudent?.id ?? "mee",
      language: lang ?? matchedStudent?.homeLanguage ?? "en",
      summary: `Opened ${matchedStudent?.name ?? "Meera"}'s Term Story.`,
    };
  }

  if (lower.startsWith("ask ") || lower.includes("ask ankur")) {
    return {
      action: "ask_ankur",
      role: "principal",
      tab: "ask",
      question: clean.replace(/^ask\s*(ankur)?\s*/i, "").trim() || clean,
      summary: "Opened Ask Ankur with your question.",
    };
  }

  if (
    matchedStudent &&
    (lower.startsWith("log ") ||
      lower.startsWith("note ") ||
      lower.startsWith("add ") ||
      lower.includes(":"))
  ) {
    const cleanedText = clean
      .replace(/^(log|note|add)(\s+observation)?(\s+for\s+\w+)?(\s+in\s+(class|play\s*lab|home))?[:,-]?\s*/i, "")
      .trim();
    const tagged = ruleBasedTagNote(cleanedText || clean);
    return {
      action: "log_observation",
      studentId: matchedStudent.id,
      ctx: lower.includes("play lab") || lower.includes("playlab") ? "play" : lower.includes("home") ? "home" : "class",
      sig: /\brebuilt|retried|kept|times|persist/i.test(lower) ? "persist" : "can",
      strengthIds: tagged.ids,
      observationText: cleanedText || clean,
      summary: `Logged moment for ${matchedStudent.name}.`,
    };
  }

  if (lower.includes("play lab") || lower.includes("mission")) {
    return {
      action: "navigate",
      role: lower.includes("teacher") ? "teacher" : "student",
      tab: lower.includes("teacher") ? "playlab" : "missions",
      summary: "Opened Play Lab.",
    };
  }
  if (lower.includes("class") || lower.includes("matrix") || matchedStudent) {
    return {
      action: "navigate",
      role: "teacher",
      tab: "class",
      studentId: matchedStudent?.id,
      summary: matchedStudent
        ? `Opened ${matchedStudent.name}'s Class 6B profile.`
        : "Opened Teacher Class 6B matrix.",
    };
  }
  if (lower.includes("parent")) {
    return { action: "navigate", role: "parent", tab: "home", summary: "Switched to Parent Portal." };
  }
  if (lower.includes("principal") || lower.includes("settings")) {
    return { action: "navigate", role: "principal", tab: "settings", summary: "Opened Principal Settings." };
  }
  if (lower.includes("teacher") || lower.includes("noticing") || lower.includes("today")) {
    return { action: "navigate", role: "teacher", tab: "today", summary: "Opened Teacher Noticing." };
  }

  return {
    action: "unknown",
    summary: `Heard "${clean}". Try: "Show Meera's story in Hindi" or "Open Class 6B".`,
  };
}
