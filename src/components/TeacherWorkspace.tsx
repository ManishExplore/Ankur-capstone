import { useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  EyeOff,
  MessageCircle,
  Mic,
  MicOff,
  Play,
  Plus,
  Search,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import {
  isReported,
  MISSIONS,
  REPORTED_STRENGTHS,
  SHADOW_STRENGTHS,
  STRENGTH_BY_ID,
  STRENGTHS,
  STUDENT_BY_ID,
  STUDENTS,
} from "../data/seedData";
import { parseMultiChildRecall, tagObservationNote } from "../services/aiClient";
import {
  createWhisperRecorder,
  isWhisperRecordingSupported,
} from "../services/voiceClient";
import { formatParentCardWhatsAppMessage } from "../services/whatsappClient";
import {
  ContextBalanceDonut,
  DiscCompassChart,
  StrengthRadarChart,
  WeeklyPulseSparkline,
} from "./DiscoveryCharts";
import {
  ChoiceShareReportPanel,
  FairnessCheckPanel,
  ResearchAndValidityToolsPanel,
} from "./Phase1ValidityPanels";
import { WhatsAppSharePanel } from "./WhatsAppSharePanel";
import { GuidedClipPlayer } from "./GuidedClipPlayer";
import type {
  AnkurAppState,
  ChildLanguage,
  Language,
  MissionId,
  Observation,
  ObservationContext,
  ObservationSignal,
  SchoolSettings,
  StrengthId,
  UserRole,
} from "../types";
import {
  filterReportedObservations,
  getChildGrowthStage,
  isChildHpcReady,
  ruleBasedGenerateStory,
} from "../utils/ruleEngine";

export type TeacherTab = "today" | "class" | "playlab" | "more";

interface TeacherWorkspaceProps {
  state: AnkurAppState;
  activeTab: TeacherTab;
  voiceFocusStudent?: { seq: number; studentId: string } | null;
  onTabChange: (tab: TeacherTab) => void;
  onAddObservation: (obs: Omit<Observation, "id" | "seq">) => void;
  onUpdateSession: (patch: { active?: boolean; missionId?: MissionId; slot?: string }) => void;
  onUpdateSchool: (patch: Partial<SchoolSettings>, auditAction?: string) => void;
  onOpenStudentSimulator: () => void;
  onLaunchChoiceCheck: () => void;
  onMarkSessionRetest: (sessionId: string, retestOfSessionId?: string) => void;
  onAddVoiceCheck: (rec: {
    language: ChildLanguage;
    wer: number;
    wordCount: number;
    deviceType: string;
  }) => void;
  onToggleTranslationReviewed: (key: string) => void;
  onLogAudit: (actorRole: UserRole, action: string, detail: string) => void;
}

export function TeacherWorkspace({
  state,
  activeTab,
  voiceFocusStudent,
  onTabChange,
  onAddObservation,
  onUpdateSession,
  onUpdateSchool,
  onOpenStudentSimulator,
  onLaunchChoiceCheck,
  onMarkSessionRetest,
  onAddVoiceCheck,
  onToggleTranslationReviewed,
  onLogAudit,
}: TeacherWorkspaceProps) {
  const [selectedSid, setSelectedSid] = useState<string>("mee");
  const [ctx, setCtx] = useState<ObservationContext>("class");
  const [sig, setSig] = useState<ObservationSignal>("can");
  const [noteText, setNoteText] = useState("");
  const [selectedStrengths, setSelectedStrengths] = useState<StrengthId[]>([]);
  const [tagFeedback, setTagFeedback] = useState<{ reason: string; source: "ai" | "rules" } | null>(null);
  const [tagError, setTagError] = useState<string | null>(null);
  const [isTagging, setIsTagging] = useState(false);
  const [justSavedMsg, setJustSavedMsg] = useState<string | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [whisperStatus, setWhisperStatus] = useState<string | null>(null);
  const [isRecallListening, setIsRecallListening] = useState(false);

  const [recallText, setRecallText] = useState("");
  const [recallDrafts, setRecallDrafts] = useState<
    { studentId: string; text: string; strengthIds: StrengthId[]; sig: ObservationSignal }[]
  >([]);
  const [isParsingRecall, setIsParsingRecall] = useState(false);
  const [recallError, setRecallError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [classSubView, setClassSubView] = useState<"matrix" | "fairness" | "choices">("matrix");
  const [activeChildId, setActiveChildId] = useState<string | null>(null);
  const [showWhatsApp, setShowWhatsApp] = useState<boolean>(false);
  const [storyLang, setStoryLang] = useState<Language>("en");

  const recorderRef = useRef<{
    stop: () => Promise<{ transcript: string }>;
    cancel: () => void;
  } | null>(null);

  useEffect(() => {
    if (voiceFocusStudent?.studentId) {
      setActiveChildId(voiceFocusStudent.studentId);
    }
  }, [voiceFocusStudent]);

  useEffect(() => {
    return () => {
      recorderRef.current?.cancel();
      recorderRef.current = null;
    };
  }, []);

  const speechSupported = useMemo(() => isWhisperRecordingSupported(), []);

  const handleVoiceDictate = async (target: "note" | "recall" = "note") => {
    const active = target === "note" ? isListening : isRecallListening;

    if (recorderRef.current) {
      const currentRecorder = recorderRef.current;
      recorderRef.current = null;
      setIsListening(false);
      setIsRecallListening(false);
      if (!active) {
        currentRecorder.cancel();
      } else {
        setIsTranscribing(true);
        try {
          const { transcript } = await currentRecorder.stop();
          if (transcript) {
            if (target === "note") {
              setNoteText((prev) => (prev ? `${prev.trim()} ${transcript}` : transcript));
            } else {
              setRecallText((prev) => (prev ? `${prev.trim()} ${transcript}` : transcript));
            }
          } else {
            const emptyMsg = "No clear speech detected. Please speak closer to the mic and try again.";
            if (target === "note") setTagError(emptyMsg);
            else setRecallError(emptyMsg);
          }
        } catch (err) {
          const msg = err instanceof Error ? err.message : "Could not transcribe with Whisper.";
          if (target === "note") setTagError(msg);
          else setRecallError(msg);
        } finally {
          setIsTranscribing(false);
          setWhisperStatus(null);
        }
        return;
      }
    }

    if (target === "note") setTagError(null);
    else setRecallError(null);

    try {
      const rec = await createWhisperRecorder({
        onStatus: (status) => setWhisperStatus(status),
      });
      recorderRef.current = rec;
      if (target === "note") setIsListening(true);
      else setIsRecallListening(true);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not start microphone.";
      if (target === "note") setTagError(msg);
      else setRecallError(msg);
    }
  };

  const handleSuggestStrengths = async () => {
    if (!noteText.trim()) {
      setTagError("Write a short observation first.");
      return;
    }
    setTagError(null);
    setIsTagging(true);
    try {
      const res = await tagObservationNote(noteText, state.school.aiEnabled);
      setSelectedStrengths(res.ids);
      setTagFeedback({ reason: res.reason, source: res.source });
    } catch (err) {
      setTagError(err instanceof Error ? err.message : "Could not tag observation.");
    } finally {
      setIsTagging(false);
    }
  };

  const toggleStrength = (id: StrengthId) => {
    setSelectedStrengths((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      if (prev.length >= 2) return [prev[1], id];
      return [...prev, id];
    });
  };

  const handleSaveObservation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteText.trim()) return;
    const finalStrengths: StrengthId[] =
      selectedStrengths.length > 0 ? selectedStrengths : ["cur"];
    onAddObservation({
      sid: selectedSid,
      c: finalStrengths,
      ctx,
      text: noteText.trim(),
      sig,
      status: "confirmed",
      when: "Today",
      wk: 7,
      by: "teacher",
    });
    const studentName = STUDENT_BY_ID[selectedSid]?.name ?? "Student";
    setNoteText("");
    setSelectedStrengths([]);
    setTagFeedback(null);
    setTagError(null);
    setJustSavedMsg(`Saved moment for ${studentName}.`);
    window.setTimeout(() => setJustSavedMsg(null), 3000);
  };

  const handleParseRecall = async () => {
    if (!recallText.trim()) return;
    setIsParsingRecall(true);
    setRecallError(null);
    try {
      const res = await parseMultiChildRecall(recallText, state.school.aiEnabled);
      setRecallDrafts(res.items);
      if (res.items.length === 0) {
        setRecallError("Mention Class 6B first names like Meera, Aarav, or Zoya.");
      }
    } catch (err) {
      setRecallError(err instanceof Error ? err.message : "Could not parse recall note.");
    } finally {
      setIsParsingRecall(false);
    }
  };

  const handleSaveAllRecall = () => {
    for (const item of recallDrafts) {
      onAddObservation({
        sid: item.studentId,
        c: item.strengthIds.length ? item.strengthIds : ["cur"],
        ctx: "class",
        text: item.text,
        sig: item.sig,
        status: "confirmed",
        when: "Today · Quick recall",
        wk: 7,
        by: "teacher",
      });
    }
    setRecallText("");
    setRecallDrafts([]);
  };

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return STUDENTS;
    return STUDENTS.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.seatNote.toLowerCase().includes(q),
    );
  }, [searchQuery]);

  const activeChild = activeChildId ? STUDENT_BY_ID[activeChildId] : null;
  const activeChildObs = useMemo(() => {
    if (!activeChildId) return [];
    return state.observations.filter((o) => o.sid === activeChildId);
  }, [activeChildId, state.observations]);

  const activeMission = MISSIONS.find((m) => m.id === state.session.missionId) ?? MISSIONS[0];
  const hpcReadyCount = STUDENTS.filter((s) => isChildHpcReady(state.observations, s.id)).length;

  return (
    <div className="space-y-8">
      {/* Clean 4-Metric Teacher Dashboard Summary Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#0F172A]/8 rounded-2xl p-5">
          <div className="text-xs text-[#64748B]">Class 6B Moments</div>
          <div className="text-2xl font-semibold tabular-nums text-[#0F172A] mt-1">
            {state.observations.length}
          </div>
          <div className="text-xs text-[#475569] mt-1">Across class, play & home</div>
        </div>

        <div className="bg-white border border-[#0F172A]/8 rounded-2xl p-5">
          <div className="text-xs text-[#64748B]">Students Observed</div>
          <div className="text-2xl font-semibold tabular-nums text-[#0F172A] mt-1">
            {STUDENTS.length} / {STUDENTS.length}
          </div>
          <div className="text-xs text-[#475569] mt-1">Active pilot roster</div>
        </div>

        <div className="bg-white border border-[#0F172A]/8 rounded-2xl p-5">
          <div className="text-xs text-[#64748B]">Play Lab Tablets</div>
          <div className="text-2xl font-semibold tabular-nums text-[#2563EB] mt-1">
            {state.session.joinedIds.length} joined
          </div>
          <div className="text-xs text-[#475569] mt-1">Code {state.session.code}</div>
        </div>

        <div className="bg-white border border-[#0F172A]/8 rounded-2xl p-5">
          <div className="text-xs text-[#64748B]">Progress Cards Ready</div>
          <div className="text-2xl font-semibold tabular-nums text-[#059669] mt-1">
            {hpcReadyCount} / {STUDENTS.length}
          </div>
          <div className="text-xs text-[#475569] mt-1">NEP 2020 multi-context</div>
        </div>
      </div>

      {/* TAB 1: TODAY — FOCUSED 1-MINUTE NOTICING */}
      {activeTab === "today" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleSaveObservation}
            className="lg:col-span-7 bg-white border border-[#0F172A]/8 rounded-2xl p-6 sm:p-7 space-y-5"
          >
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-xl font-semibold text-[#0F172A]">
                  Log a 1-minute classroom moment
                </h2>
                <p className="text-xs text-[#64748B] mt-0.5">
                  {state.school.aiEnabled
                    ? "Gemini suggests strengths automatically (student names redacted)"
                    : "Rule-based tagging active"}
                </p>
              </div>
              {speechSupported && (
                <button
                  type="button"
                  disabled={isTranscribing}
                  onClick={() => handleVoiceDictate("note")}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-70 ${
                    isListening
                      ? "bg-[#DC2626] text-white border-[#DC2626]"
                      : "bg-[#F8FAFC] text-[#334155] border-[#0F172A]/12 hover:bg-[#F1F5F9]"
                  }`}
                >
                  {isListening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                  <span>
                    {isTranscribing
                      ? whisperStatus || "Transcribing…"
                      : isListening
                      ? "Stop & transcribe"
                      : "Voice note (Whisper)"}
                  </span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-[#334155]">1. Choose student</span>
                <select
                  value={selectedSid}
                  onChange={(e) => setSelectedSid(e.target.value)}
                  className="w-full h-10 px-3 text-sm bg-[#F8FAFC] border border-[#0F172A]/12 rounded-xl focus:outline-none focus:border-[#2563EB]"
                >
                  {STUDENTS.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.code})
                    </option>
                  ))}
                </select>
              </label>

              <div className="space-y-1.5">
                <span className="text-xs font-medium text-[#334155] block">2. Where</span>
                <div className="grid grid-cols-3 gap-1 p-1 bg-[#F1F5F9] rounded-xl">
                  {(
                    [
                      ["class", "Class"],
                      ["play", "Play Lab"],
                      ["home", "Home"],
                    ] as [ObservationContext, string][]
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setCtx(val)}
                      className={`py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        ctx === val ? "bg-white text-[#0F172A] shadow-xs" : "text-[#475569]"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="obs-note" className="text-xs font-medium text-[#334155]">
                3. What did you notice them do or say?
              </label>
              <textarea
                id="obs-note"
                rows={3}
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                placeholder="e.g. Meera rebuilt the bridge model three times, changing one joint each time."
                className="w-full p-3.5 text-sm bg-[#F8FAFC] border border-[#0F172A]/12 rounded-xl focus:outline-none focus:border-[#2563EB]"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1 p-1 bg-[#F1F5F9] rounded-xl">
                {(
                  [
                    ["can", "Demonstrated"],
                    ["persist", "Persisted"],
                    ["choose", "Self-directed"],
                  ] as [ObservationSignal, string][]
                ).map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setSig(val)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      sig === val ? "bg-white text-[#0F172A] shadow-xs" : "text-[#475569]"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={handleSuggestStrengths}
                disabled={isTagging || !noteText.trim()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#1E40AF] bg-[#EFF6FF] hover:bg-[#DBEAFE] disabled:opacity-50 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{isTagging ? "Analysing…" : "Suggest strengths"}</span>
              </button>
            </div>

            {tagFeedback && (
              <div className="text-xs text-[#1E40AF] bg-[#EFF6FF] rounded-xl px-4 py-3">
                <span className="font-semibold">
                  {tagFeedback.source === "ai" ? "Gemini suggestion" : "Rule suggestion"}:
                </span>{" "}
                {tagFeedback.reason}
              </div>
            )}

            {tagError && (
              <div role="alert" className="text-xs text-[#991B1B] bg-[#FEF2F2] rounded-xl px-4 py-3">
                {tagError}
              </div>
            )}

            <div className="space-y-2">
              <span className="text-xs font-medium text-[#334155] block">
                Strengths shown (select up to 2)
              </span>
              <div className="flex flex-wrap gap-2">
                {STRENGTHS.map((s) => {
                  const active = selectedStrengths.includes(s.id);
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => toggleStrength(s.id)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? "bg-[#2563EB] text-white border-[#2563EB]"
                          : "bg-white text-[#334155] border-[#0F172A]/12 hover:border-[#2563EB]/50"
                      }`}
                    >
                      {s.shortName}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-between gap-4 pt-3 border-t border-[#0F172A]/8">
              <span className="text-xs text-[#059669] font-medium">
                {justSavedMsg ?? "Saved moments update parent stories & progress cards"}
              </span>
              <button
                type="submit"
                disabled={!noteText.trim()}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-40 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Save moment</span>
              </button>
            </div>
          </form>

          <aside className="lg:col-span-5 bg-white border border-[#0F172A]/8 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#0F172A]">
                Recent moments
              </h2>
              <button
                type="button"
                onClick={() => onTabChange("class")}
                className="text-xs font-medium text-[#2563EB] hover:underline cursor-pointer"
              >
                View full class →
              </button>
            </div>

            <div className="divide-y divide-[#0F172A]/8">
              {state.observations.slice(0, 5).map((obs) => {
                const student = STUDENT_BY_ID[obs.sid];
                return (
                  <div key={obs.id} className="py-3.5 first:pt-0 last:pb-0 space-y-1">
                    <div className="flex items-center justify-between text-xs text-[#64748B]">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveChildId(obs.sid);
                          onTabChange("class");
                        }}
                        className="font-semibold text-[#0F172A] hover:text-[#2563EB] cursor-pointer"
                      >
                        {student?.name ?? obs.sid}
                      </button>
                      <span>
                        <span className="capitalize">{obs.ctx}</span> · {obs.when}
                      </span>
                    </div>
                    <p className="text-sm text-[#334155] leading-snug">{obs.text}</p>
                    <div className="text-xs font-medium text-[#2563EB]">
                      {obs.c.map((cid) => STRENGTH_BY_ID[cid]?.shortName).join(" · ")}
                    </div>
                  </div>
                );
              })}
            </div>
          </aside>
        </div>
      )}

      {/* TAB 2: CLASS 6B ROSTER, FAIRNESS CHECK & CHOICE SHARE */}
      {activeTab === "class" && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-1 p-1 bg-[#E2E8F0] rounded-xl">
                {(
                  [
                    ["matrix", "Strength Matrix"],
                    ["fairness", "Fairness Check"],
                    ["choices", "Choice Share"],
                  ] as const
                ).map(([viewKey, label]) => (
                  <button
                    key={viewKey}
                    type="button"
                    onClick={() => setClassSubView(viewKey)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                      classSubView === viewKey
                        ? "bg-white text-[#0F172A] shadow-xs"
                        : "text-[#475569]"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {classSubView === "matrix" && (
                <div className="relative w-full sm:w-64">
                  <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search student..."
                    className="w-full h-9 pl-9 pr-3 text-sm bg-white border border-[#0F172A]/12 rounded-xl focus:outline-none focus:border-[#2563EB]"
                  />
                </div>
              )}
            </div>

            <div className="flex items-center gap-4 text-xs text-[#475569]">
              <span className="text-[#2563EB] font-medium">● Emerging</span>
              <span className="text-[#059669] font-medium">●● Noticed</span>
              <span className="text-[#D97706] font-semibold">◆ Consistent</span>
            </div>
          </div>

          {classSubView === "fairness" && <FairnessCheckPanel state={state} />}

          {classSubView === "choices" && <ChoiceShareReportPanel state={state} />}

          {classSubView === "matrix" && (
            <>
              <div className="bg-[#F8FAFC] border border-[#0F172A]/8 rounded-xl px-4 py-3 text-xs text-[#475569] flex flex-wrap items-center justify-between gap-2">
                <span>
                  <strong className="text-[#0F172A]">How Ankur decides:</strong> Levels track observed actions across Class, Play Lab &amp; Home. Persistence reflects retries and clue checks after setbacks observed in behaviour — never child self-ratings.
                </span>
                <span className="text-[#64748B]">
                  Reporting {REPORTED_STRENGTHS.length} strengths · {SHADOW_STRENGTHS.length} in teacher shadow mode
                </span>
              </div>

              <div className="bg-white border border-[#0F172A]/8 rounded-2xl overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[880px]">
                  <thead>
                    <tr className="border-b border-[#0F172A]/8 text-[11px] text-[#64748B] bg-[#F8FAFC]/60">
                      <th className="py-2 px-5 font-medium" colSpan={1} />
                      <th className="py-2 px-3 font-medium text-center text-[#0F172A]" colSpan={REPORTED_STRENGTHS.length}>
                        Reported to parents &amp; students (6)
                      </th>
                      <th
                        className="py-2 px-3 font-medium text-center text-[#64748B] bg-[#F1F5F9]/80 border-l border-[#0F172A]/10"
                        colSpan={SHADOW_STRENGTHS.length}
                      >
                        Still gathering evidence (not shown to parents yet)
                      </th>
                      <th className="py-2 px-5 font-medium text-right" />
                    </tr>
                    <tr className="border-b border-[#0F172A]/8 text-xs text-[#64748B]">
                      <th className="py-3 px-5 font-medium">Student</th>
                      {REPORTED_STRENGTHS.map((s) => (
                        <th key={s.id} className="py-3 px-3 font-medium text-center">
                          {s.shortName}
                        </th>
                      ))}
                      {SHADOW_STRENGTHS.map((s, idx) => (
                        <th
                          key={s.id}
                          className={`py-3 px-3 font-medium text-center bg-[#F8FAFC] text-[#64748B] ${
                            idx === 0 ? "border-l border-[#0F172A]/10" : ""
                          }`}
                        >
                          {s.shortName}
                        </th>
                      ))}
                      <th className="py-3 px-5 font-medium text-right">Moments</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#0F172A]/8 text-sm">
                    {filteredStudents.map((st) => {
                      const mine = state.observations.filter((o) => o.sid === st.id);
                      const contexts = new Set(mine.map((o) => o.ctx));
                      return (
                        <tr
                          key={st.id}
                          onClick={() => setActiveChildId(st.id)}
                          className="hover:bg-[#F8FAFC] transition-colors cursor-pointer"
                        >
                          <td className="py-3.5 px-5">
                            <div className="font-medium text-[#0F172A]">{st.name}</div>
                            <div className="text-xs text-[#64748B]">
                              {contexts.size} {contexts.size === 1 ? "context" : "contexts"}
                            </div>
                          </td>
                          {REPORTED_STRENGTHS.map((str) => {
                            const info = getChildGrowthStage(state.observations, st.id, str.id);
                            return (
                              <td key={str.id} className="py-3.5 px-3 text-center tabular-nums">
                                {info.stage === "none" && <span className="text-[#CBD5E1]">—</span>}
                                {info.stage === "emerging" && <span className="text-xs text-[#2563EB]">●</span>}
                                {info.stage === "noticed" && <span className="text-xs font-medium text-[#059669]">●●</span>}
                                {info.stage === "consistent" && <span className="text-xs font-semibold text-[#D97706]">◆</span>}
                              </td>
                            );
                          })}
                          {SHADOW_STRENGTHS.map((str, idx) => {
                            const info = getChildGrowthStage(state.observations, st.id, str.id);
                            return (
                              <td
                                key={str.id}
                                className={`py-3.5 px-3 text-center tabular-nums bg-[#F8FAFC]/80 text-[#64748B] ${
                                  idx === 0 ? "border-l border-[#0F172A]/10" : ""
                                }`}
                              >
                                {info.stage === "none" && <span className="text-[#CBD5E1]">—</span>}
                                {info.stage === "emerging" && <span className="text-xs opacity-75">●</span>}
                                {info.stage === "noticed" && <span className="text-xs opacity-80">●●</span>}
                                {info.stage === "consistent" && <span className="text-xs opacity-85">◆</span>}
                              </td>
                            );
                          })}
                          <td className="py-3.5 px-5 text-right font-mono text-xs tabular-nums text-[#334155]">
                            {mine.length}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {activeChild && (
            <section className="bg-white border border-[#0F172A]/12 rounded-2xl p-6 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#0F172A]/8 pb-4">
                <div>
                  <div className="text-xs text-[#64748B]">
                    {activeChild.code} · Class {activeChild.classLabel}
                  </div>
                  <h2 className="font-display text-2xl font-semibold text-[#0F172A] mt-0.5">
                    {activeChild.name}
                  </h2>
                  <p className="text-sm text-[#475569] mt-1">{activeChild.seatNote}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowWhatsApp((prev) => !prev)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-xl border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      showWhatsApp
                        ? "bg-[#25D366] text-white border-[#25D366]"
                        : "bg-white text-[#0F172A] border-[#0F172A]/15 hover:bg-[#F8FAFC]"
                    }`}
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>{showWhatsApp ? "Hide WhatsApp" : "Send via WhatsApp"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const current = Boolean(state.school.parentCardShared[activeChild.id]);
                      onUpdateSchool(
                        {
                          parentCardShared: {
                            ...state.school.parentCardShared,
                            [activeChild.id]: !current,
                          },
                        },
                        `Toggled parent card sharing for ${activeChild.name}`,
                      );
                    }}
                    className={`px-3.5 py-2 text-xs font-medium rounded-xl border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      state.school.parentCardShared[activeChild.id]
                        ? "bg-[#ECFDF5] text-[#047857] border-[#059669]/30"
                        : "bg-white text-[#334155] border-[#0F172A]/15 hover:bg-[#F8FAFC]"
                    }`}
                  >
                    {state.school.parentCardShared[activeChild.id]
                      ? "Shared with parent"
                      : "Share Parent Card"}
                  </button>
                  <button
                    type="button"
                    aria-label="Close child profile"
                    onClick={() => {
                      setActiveChildId(null);
                      setShowWhatsApp(false);
                    }}
                    className="p-2 text-[#64748B] hover:text-[#0F172A] rounded-lg hover:bg-[#F1F5F9] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {showWhatsApp && (
                <WhatsAppSharePanel
                  recipientName={`${activeChild.name} (${activeChild.parentName ?? "Parent"})`}
                  defaultPhone={activeChild.parentPhone ?? ""}
                  initialMessage={formatParentCardWhatsAppMessage({
                    student: activeChild,
                    schoolName: state.school.schoolName,
                    observations: activeChildObs,
                  })}
                  onSent={(mode) =>
                    onUpdateSchool(
                      {
                        parentCardShared: {
                          ...state.school.parentCardShared,
                          [activeChild.id]: true,
                        },
                      },
                      `Shared ${activeChild.name}'s card via WhatsApp (${mode})`,
                    )
                  }
                />
              )}

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 py-2">
                <div className="lg:col-span-5 bg-[#F8FAFC] rounded-xl p-5">
                  <StrengthRadarChart
                    observations={activeChildObs}
                    title={`${activeChild.name}'s Strength Web (Teacher View)`}
                    subtitle="Hover a corner for Class, Play Lab & Home counts"
                    size={220}
                    includeShadow={true}
                  />
                </div>
                <div className="lg:col-span-7 bg-[#F8FAFC] rounded-xl p-5">
                  <DiscCompassChart
                    observations={state.observations}
                    picks={state.picks}
                    studentId={activeChild.id}
                    studentName={activeChild.name}
                    audience="adult"
                  />
                </div>
              </div>

              {/* Teacher-only muted Shadow Strengths callout */}
              <div className="bg-[#F8FAFC] border border-[#0F172A]/10 rounded-xl p-4 space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-medium text-[#64748B]">
                  <EyeOff className="w-3.5 h-3.5" />
                  <span>Still gathering evidence (not shown to parents yet)</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  {SHADOW_STRENGTHS.map((sh) => {
                    const info = getChildGrowthStage(state.observations, activeChild.id, sh.id);
                    return (
                      <div key={sh.id} className="bg-white border border-[#0F172A]/8 rounded-lg px-3.5 py-2.5 flex items-center justify-between">
                        <div>
                          <div className="font-medium text-[#334155]">{sh.name}</div>
                          <div className="text-[11px] text-[#64748B]">Stage: {info.stage} ({info.count} moments)</div>
                        </div>
                        <span className="text-[11px] font-mono text-[#64748B]">Shadow</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-3">
                  <h3 className="text-sm font-semibold text-[#0F172A]">
                    Evidence timeline ({activeChildObs.length})
                  </h3>
                  <div className="divide-y divide-[#0F172A]/8">
                    {activeChildObs.map((o) => (
                      <div key={o.id} className="py-3 first:pt-0 space-y-1">
                        <div className="text-xs text-[#64748B]">
                          <span className="capitalize font-medium text-[#0F172A]">{o.ctx}</span>
                          {" · "}
                          <span>{o.when}</span>
                          {" · "}
                          <span className="text-[#2563EB]">
                            {o.c
                              .map((cid) =>
                                isReported(cid)
                                  ? STRENGTH_BY_ID[cid]?.shortName
                                  : `${STRENGTH_BY_ID[cid]?.shortName} (shadow)`,
                              )
                              .join(", ")}
                          </span>
                        </div>
                        <p className="text-sm text-[#334155]">{o.text}</p>
                        {o.guidedChallenge && (
                          <p className="text-xs text-slate-600">
                            {o.guidedChallenge.source === "ai" ? "AI-assisted observation" : "Rule-based observation"}
                            {o.guidedChallenge.coverage && ` · ${o.guidedChallenge.coverage.checked}/${o.guidedChallenge.coverage.captured} video segments checked`}
                          </p>
                        )}
                        {o.guidedChallenge?.clip && (
                          <details className="space-y-2 text-xs text-slate-700">
                            <summary className="cursor-pointer font-medium">
                              Evidence clip · {Math.round(o.guidedChallenge.clip.durationSeconds)} sec
                            </summary>
                            <GuidedClipPlayer id={o.guidedChallenge.clip.id} />
                          </details>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-[#F8FAFC] rounded-xl p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-semibold text-[#0F172A]">
                        Parent Term Story Preview (6 Reported Strengths)
                      </h3>
                    </div>
                    <div className="flex items-center gap-1 p-0.5 bg-[#E2E8F0] rounded-lg">
                      {(
                        [
                          ["en", "EN"],
                          ["hi", "हिन्दी"],
                          ["kn", "ಕನ್ನಡ"],
                        ] as [Language, string][]
                      ).map(([code, label]) => (
                        <button
                          key={code}
                          type="button"
                          onClick={() => setStoryLang(code)}
                          className={`px-2 py-1 text-[11px] font-medium rounded-md transition-colors cursor-pointer ${
                            storyLang === code
                              ? "bg-white text-[#0F172A] shadow-xs"
                              : "text-[#475569]"
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {(() => {
                    const reportedChildObs = filterReportedObservations(activeChildObs);
                    const cacheKey = `${activeChild.id}:${storyLang}:${reportedChildObs.length}:${
                      state.school.aiEnabled ? "ai" : "rules"
                    }`;
                    const childStory =
                      state.storyCache[cacheKey] ??
                      ruleBasedGenerateStory(activeChild.name, storyLang, reportedChildObs);
                    return (
                      <div className="space-y-2.5">
                        <div className="font-display text-base font-semibold text-[#0F172A]">
                          {childStory.headline}
                        </div>
                        {childStory.paragraphs.map((p, idx) => (
                          <p key={idx} className="text-xs sm:text-sm text-[#334155] leading-relaxed">
                            {p}
                          </p>
                        ))}
                        <div className="pt-2 border-t border-[#0F172A]/10 text-xs text-[#2563EB]">
                          {childStory.homePrompt}
                        </div>
                      </div>
                    );
                  })()}
                </div>
              </div>
            </section>
          )}
        </div>
      )}

      {/* TAB 3: PLAY LAB SESSION CONTROLLER */}
      {activeTab === "playlab" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <section className="lg:col-span-7 bg-white border border-[#0F172A]/8 rounded-2xl p-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="text-xs font-medium text-[#2563EB]">
                  {state.session.active ? "Live session" : "Paused"} · Code{" "}
                  <span className="font-mono font-semibold text-[#0F172A]">{state.session.code}</span>
                </div>
                <h2 className="font-display text-xl font-semibold text-[#0F172A] mt-1">
                  {activeMission.title}
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={onLaunchChoiceCheck}
                  className="px-3 py-2 text-xs font-medium text-[#475569] hover:text-[#0F172A] underline underline-offset-4 cursor-pointer"
                >
                  Choice Check pre-test
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateSession({ active: !state.session.active })}
                  className="px-3.5 py-2 text-xs font-medium rounded-xl border border-[#0F172A]/12 bg-[#F8FAFC] hover:bg-[#F1F5F9] cursor-pointer"
                >
                  {state.session.active ? "Pause" : "Resume"}
                </button>
                <button
                  type="button"
                  onClick={onOpenStudentSimulator}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-xl cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>Open Student View</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {MISSIONS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onUpdateSession({ missionId: m.id, active: true })}
                  className={`text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                    m.id === state.session.missionId
                      ? "bg-[#EFF6FF] border-[#2563EB]"
                      : "bg-white border-[#0F172A]/10 hover:border-[#2563EB]/50"
                  }`}
                >
                  <div className="text-sm font-semibold text-[#0F172A]">{m.title}</div>
                  <div className="text-xs text-[#64748B] mt-1">{m.duration}</div>
                </button>
              ))}
            </div>

            <div className="space-y-3 pt-2 border-t border-[#0F172A]/8">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-[#0F172A] flex items-center gap-2">
                  <Users className="w-4 h-4 text-[#2563EB]" />
                  <span>Tablets joined ({state.session.joinedIds.length} / {STUDENTS.length})</span>
                </h3>
                <span className="text-xs text-[#64748B]">Syncs across tabs</span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {STUDENTS.map((s) => {
                  const joined = state.session.joinedIds.includes(s.id);
                  return (
                    <div
                      key={s.id}
                      className={`px-3 py-2 rounded-lg border text-xs flex items-center justify-between ${
                        joined
                          ? "bg-[#ECFDF5] border-[#059669]/30 text-[#0F172A] font-medium"
                          : "bg-[#F8FAFC] border-[#0F172A]/8 text-[#64748B]"
                      }`}
                    >
                      <span>{s.name}</span>
                      {joined && <Check className="w-3.5 h-3.5 text-[#059669]" />}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Structured Play Session Action Logs & 2-Week Re-test Linker */}
            <div className="space-y-3 pt-4 border-t border-[#0F172A]/8">
              <div>
                <h3 className="text-sm font-semibold text-[#0F172A]">
                  Recorded Play Sessions &amp; 2-Week Re-test Flag ({state.playSessions.length})
                </h3>
                <p className="text-xs text-[#64748B]">
                  Stores structured tablet actions only (no audio, video, or child free text). Link any session as a re-test for reliability coding.
                </p>
              </div>
              <div className="divide-y divide-[#0F172A]/8 border border-[#0F172A]/8 rounded-xl px-4">
                {state.playSessions.slice(0, 6).map((sess) => {
                  const child = STUDENT_BY_ID[sess.sid];
                  const earlierForChild = state.playSessions.filter(
                    (other) => other.sid === sess.sid && other.id !== sess.id,
                  );
                  return (
                    <div
                      key={sess.id}
                      className="py-3 flex flex-wrap items-center justify-between gap-3 text-xs"
                    >
                      <div>
                        <div className="font-semibold text-[#0F172A]">
                          {child?.name ?? sess.sid} ({child?.code}) · {sess.mid}
                          {sess.sharedTablet ? " · Shared tablet" : ""}
                        </div>
                        <div className="text-[#64748B]">
                          {sess.id} · {sess.events.length} actions logged · {sess.language.toUpperCase()}
                        </div>
                      </div>
                      <select
                        aria-label={`Re-test link for ${sess.id}`}
                        value={sess.retestOfSessionId ?? ""}
                        onChange={(e) => onMarkSessionRetest(sess.id, e.target.value || undefined)}
                        className="h-8 px-2.5 text-xs bg-[#F8FAFC] border border-[#0F172A]/12 rounded-lg"
                      >
                        <option value="">Initial run (not re-test)</option>
                        {earlierForChild.map((earlier) => (
                          <option key={earlier.id} value={earlier.id}>
                            Re-test of {earlier.id} ({earlier.mid}, wk {earlier.wk})
                          </option>
                        ))}
                      </select>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          <aside className="lg:col-span-5 bg-white border border-[#0F172A]/8 rounded-2xl p-6 space-y-4">
            <h2 className="text-base font-semibold text-[#0F172A]">
              Live Play Lab feed
            </h2>
            <div className="divide-y divide-[#0F172A]/8">
              {state.picks.slice(0, 6).map((pick) => (
                <div key={pick.id} className="py-3 first:pt-0 space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#0F172A]">
                      {STUDENT_BY_ID[pick.sid]?.name ?? pick.sid}
                    </span>
                    <span className="text-[#2563EB] font-medium">
                      {STRENGTH_BY_ID[pick.type]?.shortName} · {pick.mid}
                    </span>
                  </div>
                  <p className="text-sm text-[#334155]">{pick.summary}</p>
                </div>
              ))}
            </div>
          </aside>
        </div>
      )}

      {/* TAB 4: MULTI-CHILD RECALL & PROGRESS CARDS */}
      {activeTab === "more" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-6 bg-white border border-[#0F172A]/8 rounded-2xl p-6">
              <ContextBalanceDonut
                observations={state.observations}
                title="Class 6B Context Balance"
              />
            </div>
            <div className="lg:col-span-6 bg-white border border-[#0F172A]/8 rounded-2xl p-6 flex flex-col justify-center">
              <WeeklyPulseSparkline observations={state.observations} />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <section className="lg:col-span-6 bg-white border border-[#0F172A]/8 rounded-2xl p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-semibold text-[#0F172A]">
                  Quick multi-child recall
                </h2>
                <p className="text-xs text-[#64748B] mt-1">
                  Speak or describe multiple students in one note; Ankur splits and tags them automatically.
                </p>
              </div>
              {speechSupported && (
                <button
                  type="button"
                  disabled={isTranscribing}
                  onClick={() => handleVoiceDictate("recall")}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-70 ${
                    isRecallListening
                      ? "bg-[#DC2626] text-white border-[#DC2626]"
                      : "bg-[#F8FAFC] text-[#334155] border-[#0F172A]/12 hover:bg-[#F1F5F9]"
                  }`}
                >
                  {isRecallListening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                  <span>
                    {isTranscribing
                      ? whisperStatus || "Transcribing…"
                      : isRecallListening
                      ? "Stop & transcribe"
                      : "Dictate (Whisper)"}
                  </span>
                </button>
              )}
            </div>

            <textarea
              rows={4}
              value={recallText}
              onChange={(e) => setRecallText(e.target.value)}
              placeholder="e.g. Aarav wrote out the circuit checklist first. Zoya drew three canal paths, and Kabir stayed to help Diya."
              className="w-full p-3.5 text-sm bg-[#F8FAFC] border border-[#0F172A]/12 rounded-xl focus:outline-none focus:border-[#2563EB]"
            />

            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() =>
                  setRecallText(
                    "Aarav wrote out the circuit checklist before touching any wires. Zoya sketched three different bridge arches, and Kabir stayed to help Ananya test her water wheel.",
                  )
                }
                className="text-xs font-medium text-[#2563EB] hover:underline cursor-pointer"
              >
                Use sample note
              </button>
              <button
                type="button"
                onClick={handleParseRecall}
                disabled={isParsingRecall || !recallText.trim()}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-40 rounded-xl cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{isParsingRecall ? "Splitting…" : "Split & tag"}</span>
              </button>
            </div>

            {recallError && (
              <div role="alert" className="text-xs text-[#991B1B] bg-[#FEF2F2] rounded-xl px-4 py-3">
                {recallError}
              </div>
            )}

            {recallDrafts.length > 0 && (
              <div className="space-y-3 pt-3 border-t border-[#0F172A]/8">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#0F172A]">
                    Ready to save ({recallDrafts.length})
                  </span>
                  <button
                    type="button"
                    onClick={handleSaveAllRecall}
                    className="px-3.5 py-1.5 text-xs font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg cursor-pointer"
                  >
                    Save all
                  </button>
                </div>
                {recallDrafts.map((d, idx) => (
                  <div key={`${d.studentId}-${idx}`} className="p-3 bg-[#F8FAFC] rounded-xl space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#0F172A]">
                        {STUDENT_BY_ID[d.studentId]?.name ?? d.studentId}
                      </span>
                      <span className="text-[#2563EB]">
                        {d.strengthIds.map((id) => STRENGTH_BY_ID[id]?.shortName).join(" · ")}
                      </span>
                    </div>
                    <p className="text-sm text-[#334155]">{d.text}</p>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="lg:col-span-6 bg-white border border-[#0F172A]/8 rounded-2xl p-6 space-y-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#0F172A]">
                Holistic Progress Card status
              </h2>
              <p className="text-xs text-[#64748B] mt-1">
                Ready once a child has 3+ moments across 2+ contexts.
              </p>
            </div>

            <div className="divide-y divide-[#0F172A]/8 text-sm">
              {STUDENTS.map((s) => {
                const mine = filterReportedObservations(
                  state.observations.filter((o) => o.sid === s.id),
                );
                const contexts = new Set(mine.map((o) => o.ctx)).size;
                const ready = isChildHpcReady(state.observations, s.id);
                return (
                  <div key={s.id} className="py-2.5 flex items-center justify-between gap-4">
                    <div>
                      <span className="font-medium text-[#0F172A]">{s.name}</span>
                      <span className="text-xs text-[#64748B] ml-2 tabular-nums">
                        {mine.length} reported moments · {contexts} contexts
                      </span>
                    </div>
                    <span className={`text-xs font-medium ${ready ? "text-[#059669]" : "text-[#D97706]"}`}>
                      {ready ? "Ready" : "Needs 1 context"}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        <ResearchAndValidityToolsPanel
          state={state}
          actorRole="teacher"
          onAddVoiceCheck={onAddVoiceCheck}
          onToggleTranslationReviewed={onToggleTranslationReviewed}
          onLogAudit={onLogAudit}
        />
        </div>
      )}
    </div>
  );
}
