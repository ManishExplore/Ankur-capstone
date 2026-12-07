import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Camera, Mic, Palette, Volume2 } from "lucide-react";
import { GUIDED_PROMPTS, type ChallengeLevel } from "../data/guidedChallenges";
import { CHILD_STRENGTH_KN } from "../data/childTranslations";
import { isReported, STRENGTH_BY_ID } from "../data/seedData";
import { checkGuidedChallenge } from "../services/guidedChallengeClient";
import { deleteGuidedClip, storeGuidedClip } from "../services/guidedClipStore";
import { createWhisperRecorder } from "../services/voiceClient";
import type { ChildLanguage, GuidedChallengeAssessment, GuidedChallengeClip, GuidedChallengeMode, Observation } from "../types";
import { assessGuidedText, CREATIVE_MEDIA_TYPES, MAX_CREATIVE_BYTES } from "../utils/guidedChallenge";
import { GuidedClipPlayer } from "./GuidedClipPlayer";
import { GuidedPerformance, type PerformanceFinding } from "./GuidedPerformance";

const ACTIVITIES = [
  { mode: "voice", icon: Mic, en: "Talk through a puzzle", kn: "ಒಗಟಿನ ಬಗ್ಗೆ ಮಾತನಾಡು" },
  { mode: "creative", icon: Palette, en: "Share something you made", kn: "ನೀನು ಮಾಡಿದ್ದನ್ನು ಹಂಚು" },
  { mode: "performance", icon: Camera, en: "Show a performance", kn: "ಪ್ರದರ್ಶನ ನೀಡು" },
] as const;

interface GuidedChallengeProps {
  studentId: string;
  language: ChildLanguage;
  aiEnabled: boolean;
  onClose: () => void;
  onSave: (observation: Omit<Observation, "id" | "seq">) => void;
}

export function GuidedChallenge({ onClose, ...props }: GuidedChallengeProps) {
  const [mode, setMode] = useState<GuidedChallengeMode | null>(null);
  const kn = props.language === "kn";

  return (
    <section className="mx-auto max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
      <button type="button" className="guided-secondary mb-5" onClick={() => mode ? setMode(null) : onClose()}>
        <ArrowLeft className="h-4 w-4" />
        {mode ? (kn ? "ಚಟುವಟಿಕೆಗಳು" : "Activities") : (kn ? "ಪ್ಲೇ ಲ್ಯಾಬ್" : "Play Lab")}
      </button>
      <h1 className="font-display text-3xl font-semibold text-slate-900">{kn ? "ಮಾರ್ಗದರ್ಶಿತ ಸವಾಲು" : "Guided Challenge"}</h1>
      {mode ? (
        <GuidedActivity key={mode} mode={mode} {...props} onDone={onClose} />
      ) : (
        <div className="mt-5 grid gap-3">
          {ACTIVITIES.map(({ mode: activity, icon: Icon, en, kn: kannada }) => (
            <button key={activity} type="button" className="guided-secondary justify-start p-4 text-left" onClick={() => setMode(activity)}>
              <Icon className="h-5 w-5 shrink-0 text-blue-700" />
              {kn ? kannada : en}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}

function GuidedActivity({
  studentId,
  language,
  aiEnabled,
  onSave,
  mode,
  onDone,
}: Omit<GuidedChallengeProps, "onClose"> & { mode: GuidedChallengeMode; onDone: () => void }) {
  const kn = language === "kn";
  const [level, setLevel] = useState<ChallengeLevel>("younger");
  const [promptIndex, setPromptIndex] = useState(0);
  const [step, setStep] = useState<0 | 1>(0);
  const [first, setFirst] = useState("");
  const [followUp, setFollowUp] = useState("");
  const [file, setFile] = useState<File>();
  const [writtenWork, setWrittenWork] = useState("");
  const [permission, setPermission] = useState(false);
  const [phase, setPhase] = useState<"ready" | "opening" | "listening" | "transcribing" | "checking" | "choose" | "saving" | "saved">("ready");
  const [assessment, setAssessment] = useState<GuidedChallengeAssessment | null>(null);
  const [performance, setPerformance] = useState<PerformanceFinding | null>(null);
  const [keepClip, setKeepClip] = useState(true);
  const [error, setError] = useState("");
  const recorder = useRef<Awaited<ReturnType<typeof createWhisperRecorder>> | null>(null);
  const task = useRef<AbortController | null>(null);

  const prompt = GUIDED_PROMPTS[promptIndex];
  const question = step === 0 ? prompt[level][language] : prompt.followUp[language];
  const title = ACTIVITIES.find((entry) => entry.mode === mode)?.[language];
  const busy = phase !== "ready";
  const mediaUnavailable = mode !== "voice" && !aiEnabled;

  function speak(text: string) {
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = kn ? "kn-IN" : "en-IN";
    utterance.rate = 0.9;
    window.speechSynthesis.speak(utterance);
  }

  useEffect(() => {
    if (mode !== "voice") return;
    speak(question);
    return () => window.speechSynthesis?.cancel();
  }, [mode, question, language]);

  useEffect(() => () => {
    task.current?.abort();
    recorder.current?.cancel();
  }, []);

  async function captureAnswer() {
    setError("");
    if (phase === "listening" && recorder.current) {
      const current = recorder.current;
      recorder.current = null;
      setPhase("transcribing");
      try {
        const { transcript } = await current.stop();
        if (task.current?.signal.aborted) return;
        if (transcript.trim()) {
          const setAnswer = step === 0 ? setFirst : setFollowUp;
          setAnswer((answer) => [answer.trim(), transcript.trim()].filter(Boolean).join(" ").slice(0, 2400));
        } else {
          setError(kn ? "ಧ್ವನಿ ಕೇಳಿಸಲಿಲ್ಲ. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸು ಅಥವಾ ಟೈಪ್ ಮಾಡು." : "I didn’t catch that. Try again or type your answer.");
        }
      } catch {
        if (!task.current?.signal.aborted) setError(kn ? "ಮತ್ತೆ ಪ್ರಯತ್ನಿಸು ಅಥವಾ ಟೈಪ್ ಮಾಡು." : "I couldn’t read the recording. Try again or type your answer.");
      } finally {
        if (!task.current?.signal.aborted) setPhase("ready");
      }
      return;
    }

    window.speechSynthesis?.cancel();
    setPhase("opening");
    const run = new AbortController();
    task.current = run;
    try {
      const current = await createWhisperRecorder({ language: kn ? "kannada" : "english" });
      if (run.signal.aborted) {
        current.cancel();
        return;
      }
      recorder.current = current;
      setPhase("listening");
    } catch {
      if (run.signal.aborted) return;
      setPhase("ready");
      setError(kn ? "ಮೈಕ್ರೊಫೋನ್‌ಗೆ ಅನುಮತಿ ನೀಡು ಅಥವಾ ಟೈಪ್ ಮಾಡು." : "Allow microphone access or type your answer.");
    }
  }

  async function selectFile(selected?: File) {
    task.current?.abort();
    setFile(undefined);
    setWrittenWork("");
    setError("");
    if (!selected) return;
    const plainText = selected.type === "text/plain" || (!selected.type && /\.txt$/i.test(selected.name));
    if (!selected.size || selected.size > (plainText ? 12_000 : MAX_CREATIVE_BYTES)
      || (!plainText && !CREATIVE_MEDIA_TYPES.includes(selected.type))) {
      setError(kn ? "ಚಿಕ್ಕ ಚಿತ್ರ, PDF ಅಥವಾ TXT ಕಡತವನ್ನು ಆರಿಸು." : "Choose an image or PDF up to 4 MB, or a short TXT file.");
      return;
    }
    if (!plainText) {
      setFile(selected);
      return;
    }
    const run = new AbortController();
    task.current = run;
    try {
      const text = (await selected.text()).trim();
      if (run.signal.aborted) return;
      if (text.length > 1600 || !text) {
        setError(kn ? "ಚಿಕ್ಕ TXT ಕಡತವನ್ನು ಆರಿಸು." : "Choose a TXT file with 1–1,600 characters.");
        return;
      }
      setWrittenWork(text);
      setFile(selected);
    } catch {
      if (!run.signal.aborted) setError(kn ? "ಕಡತವನ್ನು ಓದಲು ಆಗಲಿಲ್ಲ." : "Couldn’t read that file.");
    }
  }

  async function analyze() {
    if (phase !== "ready" || (mode === "creative" && (!permission || !file || !aiEnabled))) return;
    window.speechSynthesis?.cancel();
    setPhase("checking");
    setError("");
    const run = new AbortController();
    task.current = run;
    const answers = [first, followUp].filter(Boolean).join("\n");
    try {
      let result: GuidedChallengeAssessment | null;
      if (mode === "voice") {
        result = aiEnabled
          ? await checkGuidedChallenge({ mode, level, promptIndex, firstAnswer: first, followUpAnswer: followUp }, language, run.signal)
          : assessGuidedText(answers);
      } else if (mode === "creative" && file) {
        const work = writtenWork ? { writtenWork } : { file };
        result = await checkGuidedChallenge({ mode, ...work, firstAnswer: first }, language, run.signal);
      } else {
        return;
      }
      if (run.signal.aborted) return;
      setAssessment(result);
      setPhase("choose");
    } catch {
      if (run.signal.aborted) return;
      const localAssessment = mode === "voice" ? assessGuidedText(answers) : null;
      if (localAssessment) {
        setAssessment(localAssessment);
        setPhase("choose");
        return;
      }
      setPhase("ready");
      setError(kn ? "ಪರಿಶೀಲಿಸಲಾಗಲಿಲ್ಲ. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸು." : "The guide couldn’t check this activity. Try again.");
    }
  }

  async function save() {
    if (!assessment || phase !== "choose") return;
    setPhase("saving");
    setError("");
    const run = new AbortController();
    task.current = run;
    let clip: GuidedChallengeClip | undefined;
    if (performance && keepClip) {
      try {
        const { blob, startSeconds, durationSeconds } = performance.segment;
        const id = crypto.randomUUID();
        await storeGuidedClip(id, blob);
        clip = { id, startSeconds, durationSeconds };
      } catch {
        if (run.signal.aborted) return;
        setError(kn ? "ತುಣುಕನ್ನು ಉಳಿಸಲಾಗಲಿಲ್ಲ. ವಿವರವನ್ನು ಮಾತ್ರ ಉಳಿಸಬಹುದು." : "The browser couldn’t save the clip. You can uncheck it and save the observation.");
        setPhase("choose");
        return;
      }
    }
    if (run.signal.aborted) {
      if (clip) void deleteGuidedClip(clip.id).catch(() => {});
      return;
    }
    const activity = mode === "voice" ? "Voice Puzzle" : mode === "creative" ? "Creative Work" : "Performance";
    onSave({
      sid: studentId,
      c: assessment.strengths,
      ctx: "play",
      text: assessment.evidence,
      sig: assessment.signal,
      status: "confirmed",
      when: `Play Lab · ${activity}`,
      wk: 7,
      by: "playlab",
      guidedChallenge: { mode, source: assessment.source, clip, coverage: performance?.coverage },
    });
    setPerformance(null);
    setFile(undefined);
    setWrittenWork("");
    setPhase("saved");
  }

  if (phase === "saved") {
    return (
      <div className="mt-5 space-y-4">
        <p role="status">{kn ? "ನಿನ್ನ ಕ್ಷಣವನ್ನು ಉಳಿಸಲಾಗಿದೆ." : "Your moment is saved."}</p>
        <button type="button" className="guided-primary" onClick={onDone}>{kn ? "ಮುಗಿಯಿತು" : "Done"}</button>
      </div>
    );
  }

  if (phase === "choose" || phase === "saving") {
    const reported = assessment?.strengths.filter(isReported) ?? [];
    return (
      <div className="mt-5 space-y-4">
        <h2 className="text-xl font-semibold">{kn ? "ಗಮನಿಸಿದ ಕ್ಷಣ" : "A moment I noticed"}</h2>
        {assessment ? (
          <>
            <p className="text-sm text-slate-700">{assessment.reflection || assessment.evidence}</p>
            {reported.length > 0 && <p className="text-sm font-semibold text-emerald-800">
              {reported.map((id) => (kn ? CHILD_STRENGTH_KN[id]?.name : null) ?? STRENGTH_BY_ID[id].shortName).join(" · ")}
            </p>}
            {performance && <>
              <GuidedClipPlayer clip={performance.segment.blob} />
              <label className="flex gap-2 text-sm text-slate-600">
                <input type="checkbox" checked={keepClip} disabled={phase === "saving"} onChange={(event) => setKeepClip(event.target.checked)} />
                {kn ? "ಈ ಚಿಕ್ಕ ತುಣುಕನ್ನು ಈ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಉಳಿಸು." : "Keep this short clip in this browser for teacher review."}
              </label>
            </>}
            <button type="button" className="guided-primary" disabled={phase === "saving"} onClick={save}>
              {phase === "saving" ? (kn ? "ಉಳಿಸಲಾಗುತ್ತಿದೆ…" : "Saving…") : (kn ? "ಕ್ಷಣವನ್ನು ಉಳಿಸು" : "Save this moment")}
            </button>
          </>
        ) : (
          <>
            <p className="text-sm text-slate-700">{kn ? "ಇನ್ನೊಂದು ವಿವರ ಅಥವಾ ಪ್ರಯತ್ನದಿಂದ ಹೆಚ್ಚು ತಿಳಿಯಬಹುದು." : "I need a little more detail to describe how you approached this. You can try again."}</p>
            <button type="button" className="guided-secondary" onClick={() => setPhase("ready")}>{kn ? "ಮತ್ತೆ ಪ್ರಯತ್ನಿಸು" : "Try again"}</button>
          </>
        )}
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      </div>
    );
  }

  return (
    <div className="mt-5 space-y-4">
      <h2 className="text-xl font-semibold text-slate-900">{title}</h2>
      {mediaUnavailable ? (
        <p className="text-sm text-slate-700">{kn ? "ಚಿತ್ರ ಮತ್ತು ವೀಡಿಯೊ ಪರಿಶೀಲನೆಗೆ ಶಾಲೆಯ AI ಸೆಟ್ಟಿಂಗ್ ಬೇಕು." : "Your school needs to enable AI for media review. You can still try a voice puzzle."}</p>
      ) : mode === "performance" ? (
        <GuidedPerformance language={language} onResult={(finding) => {
          setPerformance(finding);
          setAssessment(finding?.assessment ?? null);
          setPhase("choose");
        }} />
      ) : (
        <>
          {mode === "voice" ? (
            <>
              <div className="flex flex-wrap items-end gap-3">
                <label className="grid gap-1 text-xs font-medium text-slate-600">
                  {kn ? "ವಯಸ್ಸಿನ ಗುಂಪು" : "Age group"}
                  <select className="guided-secondary py-1.5" value={level} disabled={busy || step === 1} onChange={(event) => {
                    setLevel(event.target.value as ChallengeLevel);
                    setFirst("");
                    setFollowUp("");
                    setError("");
                  }}>
                    <option value="younger">7–11</option>
                    <option value="older">12–21</option>
                  </select>
                </label>
                <button type="button" className="guided-secondary" disabled={busy} onClick={() => {
                  setPromptIndex((index) => (index + 1) % GUIDED_PROMPTS.length);
                  setStep(0);
                  setFirst("");
                  setFollowUp("");
                  setError("");
                }}>{kn ? "ಇನ್ನೊಂದು ಒಗಟು" : "Another puzzle"}</button>
              </div>
              <div className="rounded-xl bg-blue-50 p-4">
                <p className="text-lg font-semibold text-slate-900">{question}</p>
                <button type="button" className="guided-secondary mt-3" disabled={busy} onClick={() => speak(question)}>
                  <Volume2 className="h-4 w-4" /> {kn ? "ಮತ್ತೆ ಕೇಳು" : "Hear it again"}
                </button>
              </div>
              <label className="block text-sm font-medium text-slate-700">
                {kn ? "ನಿನ್ನ ಉತ್ತರ" : "Your answer"}
                <textarea className="guided-answer" rows={3} maxLength={2400} value={step === 0 ? first : followUp} disabled={busy} onChange={(event) => (step === 0 ? setFirst : setFollowUp)(event.target.value)} />
              </label>
              <div className="flex flex-wrap items-center gap-3">
                <button type="button" className="guided-secondary" disabled={busy && phase !== "listening"} onClick={captureAnswer}>
                  <Mic className="h-4 w-4" /> {phase === "listening" ? (kn ? "ಮಾತು ಮುಗಿಯಿತು" : "Done speaking") : (kn ? "ಮಾತಾಡು" : "Speak your answer")}
                </button>
                {step === 0 && <button type="button" className="guided-primary" disabled={busy || !first.trim()} onClick={() => { setError(""); setStep(1); }}>{kn ? "ಮುಂದೆ" : "Next question"}</button>}
                {step === 1 && <button type="button" className="guided-secondary" disabled={busy} onClick={() => { setError(""); setStep(0); }}>{kn ? "ಹಿಂದಿನ ಪ್ರಶ್ನೆ" : "Previous question"}</button>}
                {step === 1 && <button type="button" className="guided-primary" disabled={busy} onClick={analyze}>{kn ? "ಉತ್ತರ ಪರಿಶೀಲಿಸು" : "Check my answer"}</button>}
              </div>
              <p className="text-xs text-slate-600">{kn ? "ಧ್ವನಿ ಈ ಸಾಧನದಲ್ಲೇ ಇರುತ್ತದೆ. AI ಸಕ್ರಿಯವಾಗಿದ್ದರೆ ಉತ್ತರದ ಪಠ್ಯವನ್ನು ಪರಿಶೀಲಿಸಲಾಗುತ್ತದೆ."
                : "Your microphone audio stays on this device. When AI is on, the guide can check the text of your answer."}</p>
              {phase === "opening" && <p role="status">{kn ? "ಮೈಕ್ರೊಫೋನ್ ತೆರೆಯುತ್ತಿದೆ…" : "Opening microphone…"}</p>}
              {phase === "transcribing" && <p role="status">{kn ? "ನಿನ್ನ ಮಾತನ್ನು ಬರೆಯುತ್ತಿದೆ…" : "Turning your words into text…"}</p>}
            </>
          ) : (
            <>
              <label className="block text-sm font-medium text-slate-700">
                {kn ? "ಚಿತ್ರ, PDF ಅಥವಾ TXT ಕಡತವನ್ನು ಆರಿಸು" : "Choose a drawing, photo, PDF, or TXT file"}
                <input type="file" className="guided-answer" accept={[...CREATIVE_MEDIA_TYPES, ".txt"].join(",")} disabled={busy} onChange={(event) => { void selectFile(event.target.files?.[0]); }} />
              </label>
              <label className="block text-sm font-medium text-slate-700">
                {kn ? "ಅದನ್ನು ಹೇಗೆ ಮಾಡಿದೆ? (ಬೇಕಿದ್ದರೆ ಹೇಳು)" : "How did you make it? (Optional)"}
                <textarea className="guided-answer" rows={3} maxLength={800} value={first} disabled={busy} onChange={(event) => setFirst(event.target.value)} />
              </label>
              <button type="button" className="guided-secondary" disabled={busy && phase !== "listening"} onClick={captureAnswer}>
                <Mic className="h-4 w-4" />
                {phase === "listening" ? (kn ? "ಮಾತು ಮುಗಿಯಿತು" : "Done speaking") : (kn ? "ಹೇಗೆ ಮಾಡಿದೆ ಎಂದು ಹೇಳು" : "Tell me how you made it")}
              </button>
              {phase === "opening" && <p role="status">{kn ? "ಮೈಕ್ರೊಫೋನ್ ತೆರೆಯುತ್ತಿದೆ…" : "Opening microphone…"}</p>}
              {phase === "transcribing" && <p role="status">{kn ? "ನಿನ್ನ ಮಾತನ್ನು ಬರೆಯುತ್ತಿದೆ…" : "Turning your words into text…"}</p>}
              <label className="flex items-start gap-2 text-sm text-slate-600">
                <input type="checkbox" className="mt-1" checked={permission} disabled={busy} onChange={(event) => setPermission(event.target.checked)} />
                {kn ? "ನನ್ನ ಕೆಲಸವನ್ನು ಪರಿಶೀಲಿಸಲು Gemini ಗೆ ಕಳುಹಿಸಬಹುದು." : "I give permission to send this work to Gemini for review."}
              </label>
              <button type="button" className="guided-primary" disabled={busy || !permission || !file} onClick={analyze}>{kn ? "ನನ್ನ ಕೆಲಸ ಪರಿಶೀಲಿಸು" : "Check my work"}</button>
            </>
          )}
          {phase === "checking" && <p role="status" className="text-sm text-slate-600">{kn ? "ಪರಿಶೀಲಿಸಲಾಗುತ್ತಿದೆ…" : "Looking for a specific moment…"}</p>}
          {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        </>
      )}
    </div>
  );
}
