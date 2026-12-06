import { env, pipeline, type AutomaticSpeechRecognitionPipeline } from "@huggingface/transformers";

// Run completely in-browser using Hugging Face Hub CDN + Cache API (no server or API keys)
env.allowLocalModels = false;
if (env.backends?.onnx?.wasm) {
  env.backends.onnx.wasm.numThreads = 1;
}

const MODEL_ID = "onnx-community/whisper-tiny";

let transcriberPromise: Promise<AutomaticSpeechRecognitionPipeline> | null = null;
const fileProgressMap = new Map<string, { loaded: number; total: number }>();

function emitProgress(info: {
  status?: string;
  file?: string;
  progress?: number;
  loaded?: number;
  total?: number;
}) {
  if (info.file && typeof info.loaded === "number" && typeof info.total === "number" && info.total > 0) {
    fileProgressMap.set(info.file, { loaded: info.loaded, total: info.total });
  }

  let totalBytes = 0;
  let loadedBytes = 0;
  for (const item of fileProgressMap.values()) {
    totalBytes += item.total;
    loadedBytes += item.loaded;
  }

  const pct =
    totalBytes > 0
      ? Math.min(99, Math.round((loadedBytes / totalBytes) * 100))
      : typeof info.progress === "number"
      ? Math.min(99, Math.round(info.progress))
      : null;

  self.postMessage({
    type: "progress",
    progress: pct,
    statusText:
      pct !== null && pct > 0
        ? `Loading Whisper (${pct}%)…`
        : "Loading Whisper model…",
  });
}

async function getTranscriber(): Promise<AutomaticSpeechRecognitionPipeline> {
  if (!transcriberPromise) {
    transcriberPromise = pipeline("automatic-speech-recognition", MODEL_ID, {
      device: "wasm",
      dtype: "q8",
      progress_callback: (info) => {
        emitProgress(info as { status?: string; file?: string; progress?: number; loaded?: number; total?: number });
      },
    }).catch((err) => {
      transcriberPromise = null;
      throw err;
    });
  }
  return transcriberPromise;
}

type WorkerRequest =
  | { type: "preload" }
  | { type: "transcribe"; id: number; audio: Float32Array; language?: string };

self.addEventListener("message", async (event: MessageEvent<WorkerRequest>) => {
  const msg = event.data;

  if (msg.type === "preload") {
    try {
      await getTranscriber();
      self.postMessage({ type: "ready" });
    } catch (err) {
      self.postMessage({
        type: "error",
        message: err instanceof Error ? err.message : "Could not load in-browser Whisper model.",
      });
    }
    return;
  }

  if (msg.type === "transcribe") {
    try {
      const transcriber = await getTranscriber();
      self.postMessage({
        type: "status",
        id: msg.id,
        statusText: "Transcribing with Whisper…",
      });

      const output = await transcriber(msg.audio, {
        chunk_length_s: 30,
        stride_length_s: 5,
        language: msg.language || "english",
        task: "transcribe",
      });

      const text = Array.isArray(output)
        ? output.map((item) => item.text).join(" ").trim()
        : String(output?.text ?? "").trim();

      self.postMessage({
        type: "result",
        id: msg.id,
        text,
      });
    } catch (err) {
      self.postMessage({
        type: "error",
        id: msg.id,
        message: err instanceof Error ? err.message : "Whisper transcription failed.",
      });
    }
  }
});
