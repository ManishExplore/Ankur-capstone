import { MAX_PERFORMANCE_SEGMENTS, PERFORMANCE_MEDIA_TYPES, PERFORMANCE_SEGMENT_MS } from "../utils/guidedChallenge";

export interface PerformanceSegment {
  blob: Blob;
  startSeconds: number;
  durationSeconds: number;
}

export function startPerformanceRecording(
  stream: MediaStream,
  onSegment: (segment: PerformanceSegment) => void,
  onComplete: (error?: string) => void,
) {
  const mimeType = PERFORMANCE_MEDIA_TYPES.find((type) => MediaRecorder.isTypeSupported(type));
  if (!mimeType) throw new Error("This browser can’t record a supported video format.");
  const recorder = new MediaRecorder(stream, {
    mimeType,
    videoBitsPerSecond: 550_000,
    audioBitsPerSecond: 64_000,
  });

  const startedAt = performance.now();
  let segmentStartedAt = startedAt;
  let segmentDuration = 0;
  let chunks: Blob[] = [];
  let segmentCount = 0;
  let timer: number;
  let finishing = false;
  let closed = false;

  function finish(error?: string) {
    if (closed) return;
    closed = true;
    window.clearTimeout(timer);
    stream.getTracks().forEach((track) => track.stop());
    onComplete(error);
  }

  function closeSegment() {
    window.clearTimeout(timer);
    if (recorder.state === "recording") {
      segmentDuration = (performance.now() - segmentStartedAt) / 1000;
      recorder.stop();
    }
  }

  function beginSegment() {
    chunks = [];
    segmentStartedAt = performance.now();
    segmentDuration = 0;
    recorder.start();
    segmentCount += 1;
    timer = window.setTimeout(closeSegment, PERFORMANCE_SEGMENT_MS);
  }

  recorder.ondataavailable = ({ data }) => {
    if (!closed && data.size) chunks.push(data);
  };
  recorder.onerror = () => finish("Recording stopped. Check your camera and microphone and try again.");
  recorder.onstop = () => {
    if (closed) return;
    const blob = new Blob(chunks, { type: recorder.mimeType || mimeType });
    if (blob.size && segmentDuration >= 1 && segmentDuration <= PERFORMANCE_SEGMENT_MS / 1000 + 2) {
      onSegment({
        blob,
        startSeconds: (segmentStartedAt - startedAt) / 1000,
        durationSeconds: segmentDuration,
      });
    }
    if (finishing || segmentCount >= MAX_PERFORMANCE_SEGMENTS) {
      finish();
      return;
    }
    if (stream.getTracks().some((track) => track.readyState === "ended")) {
      finish("The camera or microphone stopped during the recording.");
      return;
    }
    try {
      beginSegment();
    } catch {
      finish("The camera couldn’t continue recording.");
    }
  };

  beginSegment();
  return {
    stop() {
      if (closed) return;
      finishing = true;
      closeSegment();
    },
    cancel() {
      closed = true;
      closeSegment();
      stream.getTracks().forEach((track) => track.stop());
    },
  };
}
