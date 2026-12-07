import { useEffect, useRef, useState } from "react";
import type { ChildLanguage, GuidedChallengeAssessment } from "../types";
import { checkGuidedChallenge } from "../services/guidedChallengeClient";
import { startPerformanceRecording, type PerformanceSegment } from "../services/guidedPerformance";

export interface PerformanceFinding {
  assessment: GuidedChallengeAssessment;
  segment: PerformanceSegment;
  coverage: { checked: number; captured: number };
}

export function GuidedPerformance({
  language,
  onResult,
}: {
  language: ChildLanguage;
  onResult: (finding: PerformanceFinding | null) => void;
}) {
  const kn = language === "kn";
  const [permission, setPermission] = useState(false);
  const [phase, setPhase] = useState<"ready" | "opening" | "recording" | "checking">("ready");
  const [checked, setChecked] = useState(0);
  const [error, setError] = useState("");
  const preview = useRef<HTMLVideoElement>(null);
  const session = useRef<AbortController | null>(null);
  const recording = useRef<ReturnType<typeof startPerformanceRecording> | null>(null);

  useEffect(() => () => {
    session.current?.abort();
    recording.current?.cancel();
  }, []);

  async function start() {
    if (!permission || session.current) return;
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setError(kn ? "ಈ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಕ್ಯಾಮೆರಾ ಲಭ್ಯವಿಲ್ಲ." : "Camera recording is unavailable in this browser.");
      return;
    }

    const run = new AbortController();
    session.current = run;
    setError("");
    setChecked(0);
    setPhase("opening");
    let stream: MediaStream | undefined;

    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 24, max: 30 } },
        audio: true,
      });
      if (run.signal.aborted) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      if (preview.current) preview.current.srcObject = stream;
      setPhase("recording");

      let best: Omit<PerformanceFinding, "coverage"> | null = null;
      const findings: { startSeconds: number; assessment: GuidedChallengeAssessment }[] = [];
      let received = 0;
      let completed = 0;
      const lanes = [Promise.resolve(), Promise.resolve()];

      recording.current = startPerformanceRecording(
        stream,
        (segment) => {
          const lane = received % lanes.length;
          received += 1;
          lanes[lane] = lanes[lane].then(async () => {
            if (run.signal.aborted) return;
            try {
              const assessment = await checkGuidedChallenge({ mode: "performance", file: segment.blob }, language, run.signal);
              if (run.signal.aborted) return;
              completed += 1;
              setChecked(completed);
              if (!assessment) return;
              findings.push({ startSeconds: segment.startSeconds, assessment });
              if (!best || assessment.strengths.length > best.assessment.strengths.length ||
                  (assessment.strengths.length === best.assessment.strengths.length &&
                    segment.startSeconds < best.segment.startSeconds)) {
                best = { assessment, segment };
              }
            } catch {
              // Other segments can still produce an observation.
            }
          });
        },
        async (recordingError) => {
          if (run.signal.aborted) return;
          if (preview.current) preview.current.srcObject = null;
          setPhase("checking");
          await Promise.all(lanes);
          if (run.signal.aborted) return;
          recording.current = null;
          session.current = null;
          if (best) {
            const strengths = new Set(best.assessment.strengths);
            const evidence = [best.assessment.evidence];
            const signals = new Set([best.assessment.signal]);
            for (const { assessment } of findings.sort((a, b) => a.startSeconds - b.startSeconds)) {
              if (assessment.strengths.every((strength) => strengths.has(strength))) continue;
              assessment.strengths.forEach((strength) => strengths.add(strength));
              if (!evidence.includes(assessment.evidence)) evidence.push(assessment.evidence);
              signals.add(assessment.signal);
            }
            onResult({
              segment: best.segment,
              assessment: {
                ...best.assessment,
                strengths: [...strengths],
                signal: signals.size === 1 ? best.assessment.signal : "can",
                evidence: evidence.join(" "),
              },
              coverage: { checked: completed, captured: received },
            });
            return;
          }
          if (recordingError || !received || completed !== received) {
            setPhase("ready");
            setError(received
              ? (kn ? "ವೀಡಿಯೊ ಪರಿಶೀಲನೆ ಪೂರ್ಣವಾಗಲಿಲ್ಲ. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸು." : "The guide couldn’t check the full performance. Try again.")
              : (kn ? "ಕೆಲವು ಸೆಕೆಂಡುಗಳ ಕಾಲ ಮತ್ತೆ ರೆಕಾರ್ಡ್ ಮಾಡು." : "Record for a few seconds, then try again."));
            return;
          }
          onResult(null);
        },
      );
    } catch {
      stream?.getTracks().forEach((track) => track.stop());
      if (run.signal.aborted) return;
      session.current = null;
      if (preview.current) preview.current.srcObject = null;
      setPhase("ready");
      setError(kn ? "ಕ್ಯಾಮೆರಾ ಮತ್ತು ಮೈಕ್ರೊಫೋನ್‌ಗೆ ಅನುಮತಿ ನೀಡಿ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸು." : "Allow camera and microphone access, then try again.");
    }
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-700">
        {kn ? "ಹಾಡು, ನೃತ್ಯ ಮಾಡು, ವಾದ್ಯ ನುಡಿಸು ಅಥವಾ ಒಂದು ಚಲನೆಯನ್ನು ತೋರಿಸು. ಸುಮಾರು 36 ಸೆಕೆಂಡುಗಳವರೆಗೆ ರೆಕಾರ್ಡ್ ಆಗುತ್ತದೆ."
          : "Dance, sing, play an instrument, or show a movement. You can record up to about 36 seconds."}
      </p>
      <video
        ref={preview}
        muted
        autoPlay
        playsInline
        aria-label={kn ? "ಕ್ಯಾಮೆರಾ ಪೂರ್ವವೀಕ್ಷಣೆ" : "Camera preview"}
        className={phase === "recording" ? "aspect-video w-full max-w-lg rounded-xl bg-slate-950 object-contain" : "hidden"}
      />
      {phase === "ready" && (
        <label className="flex items-start gap-3 text-sm text-slate-700">
          <input type="checkbox" className="mt-1" checked={permission} onChange={(event) => setPermission(event.target.checked)} />
          {kn ? "ಪ್ರದರ್ಶನದ ಚಿಕ್ಕ ಭಾಗಗಳನ್ನು ಪರಿಶೀಲನೆಗಾಗಿ Gemini ಗೆ ಕಳುಹಿಸಲು ಅನುಮತಿ ನೀಡುತ್ತೇನೆ. ಆಯ್ದ ತುಣುಕು ಮಾತ್ರ ಈ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಉಳಿಯಬಹುದು."
            : "I give permission to send short video and audio segments to Gemini during recording. One selected clip can be saved in this browser."}
        </label>
      )}
      <div className="flex flex-wrap items-center gap-4">
        {phase === "ready" && <button type="button" className="guided-primary" disabled={!permission} onClick={start}>{kn ? "ರೆಕಾರ್ಡ್ ಆರಂಭಿಸು" : "Start recording"}</button>}
        {phase === "recording" && <button type="button" className="guided-primary" onClick={() => {
          setPhase("checking");
          recording.current?.stop();
        }}>{kn ? "ಮುಗಿಸು" : "Finish recording"}</button>}
        <span role="status" className="text-sm text-slate-600">
          {phase === "opening" && (kn ? "ಕ್ಯಾಮೆರಾ ತೆರೆಯುತ್ತಿದೆ…" : "Opening camera…")}
          {phase === "recording" && (kn ? "ರೆಕಾರ್ಡ್ ಮತ್ತು ಪರಿಶೀಲನೆ ನಡೆಯುತ್ತಿದೆ…" : "Recording and checking as you perform…")}
          {phase === "checking" && (kn ? "ಕೊನೆಯ ಭಾಗಗಳನ್ನು ಪರಿಶೀಲಿಸುತ್ತಿದೆ…" : "Checking the remaining segments…")}
          {phase === "recording" && checked > 0 && (kn ? ` ${checked} ಭಾಗಗಳ ಪರಿಶೀಲನೆ ಮುಗಿದಿದೆ.` : ` Segments checked: ${checked}.`)}
        </span>
      </div>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    </div>
  );
}
