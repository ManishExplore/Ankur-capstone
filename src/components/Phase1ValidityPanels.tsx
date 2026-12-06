import { useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Languages,
  Mic,
  MicOff,
  Scale,
  Upload,
} from "lucide-react";
import { CHILD_T_ENTRIES } from "../data/childTranslations";
import { STUDENTS } from "../data/seedData";
import {
  createWhisperRecorder,
  isWhisperRecordingSupported,
} from "../services/voiceClient";
import type {
  AnkurAppState,
  ChildLanguage,
  UserRole,
} from "../types";
import {
  buildBlindTagsCsv,
  buildCodingPackCsv,
  buildFairnessVoiceCsv,
  buildMomentsExportCsv,
  buildRosterMetaCsv,
  computeChoiceShareReport,
  computeCohensKappaFromCsv,
  computeFairnessReport,
  computeWordErrorRate,
  downloadCsvFile,
  formatWerPlainLanguage,
} from "../utils/phase1Validity";
import { EVIDENCE_RULES } from "../utils/ruleEngine";

export function FairnessCheckPanel({ state }: { state: AnkurAppState }) {
  const report = useMemo(
    () => computeFairnessReport(state.observations, state.picks, STUDENTS),
    [state.observations, state.picks],
  );

  return (
    <div className="bg-white border border-[#0F172A]/8 rounded-2xl p-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#2563EB]">
            <Scale className="w-3.5 h-3.5" />
            <span>Private to Teacher &amp; Principal · Rules {EVIDENCE_RULES.version}</span>
          </div>
          <h2 className="font-display text-xl font-semibold text-[#0F172A] mt-0.5">
            Fairness Check Across Groups
          </h2>
          <p className="text-xs text-[#64748B] mt-0.5">
            Checks the 6 reported strengths for tilt by gender, marks band, or home language. Groups under{" "}
            {EVIDENCE_RULES.fairnessThresholds.minGroupSize} children are hidden to avoid misleading ratios. Gaps above{" "}
            {EVIDENCE_RULES.fairnessThresholds.gapRatioFlag}× are flagged.
          </p>
        </div>
      </div>

      <div className="space-y-5">
        {report.map((dim) => (
          <div
            key={dim.dimension}
            className="border border-[#0F172A]/8 rounded-xl overflow-hidden"
          >
            <div className="bg-[#F8FAFC] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 border-b border-[#0F172A]/8">
              <span className="text-xs font-semibold text-[#0F172A]">{dim.title}</span>
              <span
                className={`text-xs font-medium ${
                  dim.flaggedGap ? "text-[#B45309]" : "text-[#059669]"
                }`}
              >
                {dim.flaggedGap
                  ? `Gap flagged (${Math.max(dim.obsRatio, dim.showingOftenRatio)}× > ${EVIDENCE_RULES.fairnessThresholds.gapRatioFlag}×)`
                  : `Balanced (max ratio ${Math.max(dim.obsRatio, dim.showingOftenRatio)}×)`}
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs min-w-[600px]">
                <thead>
                  <tr className="text-[#64748B] border-b border-[#0F172A]/6">
                    <th className="py-2.5 px-4 font-medium">Group</th>
                    <th className="py-2.5 px-3 font-medium text-right">Children</th>
                    <th className="py-2.5 px-3 font-medium text-right">Obs / child</th>
                    <th className="py-2.5 px-3 font-medium text-right">Noticed / Consistent %</th>
                    <th className="py-2.5 px-4 font-medium text-right">Done before check (with vs without 0.5× fam)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#0F172A]/6">
                  {dim.groups.map((g) => (
                    <tr key={g.groupKey}>
                      <td className="py-2.5 px-4 font-medium text-[#0F172A]">{g.label}</td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums">{g.childCount}</td>
                      {g.tooFew ? (
                        <td colSpan={3} className="py-2.5 px-4 text-[#64748B] italic text-right">
                          Too few to compare (fewer than {EVIDENCE_RULES.fairnessThresholds.minGroupSize} children)
                        </td>
                      ) : (
                        <>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#0F172A]">
                            {g.obsPerChild}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#0F172A]">
                            {g.showingOftenPct}%
                          </td>
                          <td className="py-2.5 px-4 text-right font-mono tabular-nums text-[#475569]">
                            {g.missionWeightWithFam} weighted vs {g.missionWeightWithoutFam} raw
                          </td>
                        </>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ChoiceShareReportPanel({ state }: { state: AnkurAppState }) {
  const report = useMemo(
    () => computeChoiceShareReport(state.picks, state.choiceCheckRuns),
    [state.picks, state.choiceCheckRuns],
  );

  return (
    <div className="bg-white border border-[#0F172A]/8 rounded-2xl p-6 space-y-5">
      <div>
        <div className="text-xs font-medium text-[#2563EB]">
          Item attractiveness check · Picks + Choice Check runs ({state.choiceCheckRuns.length} pre-test runs)
        </div>
        <h2 className="font-display text-xl font-semibold text-[#0F172A] mt-0.5">
          Choice Share Report
        </h2>
        <p className="text-xs text-[#64748B] mt-0.5">
          Flags options picked over 70% (&ldquo;Rewrite this item&rdquo;) or over 85% (&ldquo;Do not use&rdquo;) so children cannot guess an &ldquo;expected&rdquo; answer.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {report.map((item) => (
          <div
            key={item.stepKey}
            className="border border-[#0F172A]/8 rounded-xl p-4 space-y-3 bg-[#F8FAFC]"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="text-xs font-semibold text-[#0F172A]">{item.prompt}</div>
              <span className="font-mono text-[11px] text-[#64748B] shrink-0">
                n={item.totalResponses}
              </span>
            </div>

            <div className="space-y-2.5">
              {item.options.map((opt) => (
                <div key={opt.optionKey} className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-[#334155] truncate">{opt.label}</span>
                    <span className="font-mono font-semibold tabular-nums text-[#0F172A] shrink-0">
                      {opt.pct}% ({opt.count})
                    </span>
                  </div>
                  <div className="h-2 bg-[#E2E8F0] rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        opt.flag === "do_not_use"
                          ? "bg-[#DC2626]"
                          : opt.flag === "rewrite"
                          ? "bg-[#D97706]"
                          : "bg-[#2563EB]"
                      }`}
                      style={{ width: `${opt.pct}%` }}
                    />
                  </div>
                  {opt.flag !== "ok" && (
                    <div
                      className={`text-[11px] font-medium flex items-center gap-1 ${
                        opt.flag === "do_not_use" ? "text-[#DC2626]" : "text-[#B45309]"
                      }`}
                    >
                      <AlertTriangle className="w-3 h-3 shrink-0" />
                      <span>
                        {opt.flag === "do_not_use" ? "Do not use (>85%)" : "Rewrite this item (>70%)"}
                      </span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

const VOICE_SCRIPTS: Record<ChildLanguage, { label: string; script: string; hint: string }> = {
  en: {
    label: "English test sentence",
    script: "Meera rebuilt the bamboo bridge four times until the supply cart crossed safely.",
    hint: "Read calmly into your tablet mic",
  },
  kn: {
    label: "Kannada test sentence",
    script: "ಮೀರಾ ಬಿದಿರಿನ ಸೇತುವೆಯನ್ನು ನಾಲ್ಕು ಬಾರಿ ಸರಿಪಡಿಸಿ ಕಟ್ಟಿದಳು",
    hint: "Phonetic: Meera bidirina setuveyannu nalku baari saripadisi kattidalu",
  },
};

export function ResearchAndValidityToolsPanel({
  state,
  actorRole = "teacher",
  onAddVoiceCheck,
  onToggleTranslationReviewed,
  onLogAudit,
}: {
  state: AnkurAppState;
  actorRole?: UserRole;
  onAddVoiceCheck?: (rec: {
    language: ChildLanguage;
    wer: number;
    wordCount: number;
    deviceType: string;
  }) => void;
  onToggleTranslationReviewed?: (key: string) => void;
  onLogAudit: (role: UserRole, action: string, detail: string) => void;
}) {
  const [exportNote, setExportNote] = useState<string | null>(null);
  const [kappaCsv, setKappaCsv] = useState<string>("");
  const [kappaError, setKappaError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Voice WER state
  const [voiceLang, setVoiceLang] = useState<ChildLanguage>("kn");
  const [voiceHypothesis, setVoiceHypothesis] = useState<string>("");
  const [voiceListening, setVoiceListening] = useState(false);
  const [voiceTranscribing, setVoiceTranscribing] = useState(false);
  const [voiceStatus, setVoiceStatus] = useState<string | null>(null);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [showTranslations, setShowTranslations] = useState(false);

  const recorderRef = useRef<{
    stop: () => Promise<{ transcript: string }>;
    cancel: () => void;
  } | null>(null);

  const speechSupported = useMemo(() => isWhisperRecordingSupported(), []);

  const triggerExport = (filename: string, csvContent: string, label: string) => {
    downloadCsvFile(filename, csvContent);
    onLogAudit(actorRole, `Research export: ${label}`, `${filename} (pseudonymous codes only)`);
    setExportNote(`Downloaded ${filename} (names & free text excluded).`);
    window.setTimeout(() => setExportNote(null), 3500);
  };

  const kappaResults = useMemo(() => {
    if (!kappaCsv.trim()) return [];
    return computeCohensKappaFromCsv(kappaCsv, state.playSessions);
  }, [kappaCsv, state.playSessions]);

  const handleCsvUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setKappaError(null);
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === "string" ? reader.result : "";
      if (!text.includes("session_id")) {
        setKappaError("CSV must contain session_id and coder rating columns (c1_*, c2_*).");
        return;
      }
      setKappaCsv(text);
    };
    reader.readAsText(file);
  };

  const loadSampleKappaCsv = () => {
    setKappaError(null);
    setKappaCsv(
      [
        "session_id,retest_of_session_id,child_code,task,c1_cur,c1_per,c1_pla,c1_dia,c1_ide,c1_col,c2_cur,c2_per,c2_pla,c2_dia,c2_ide,c2_col,ankur_cur,ankur_per,ankur_pla,ankur_dia,ankur_ide,ankur_col",
        "s1,,Child 02,machine,1,0,0,2,0,0,1,0,0,2,0,0,1,0,0,2,0,0",
        "s2,,Child 06,machine,1,1,0,2,0,0,1,1,0,2,0,0,1,0,0,2,0,0",
        "s3,,Child 01,bridge,0,2,2,0,0,0,0,2,2,0,0,0,0,2,1,0,0,0",
        "s4,,Child 04,rescue,2,0,1,0,2,1,2,0,1,0,2,1,2,0,1,0,2,1",
        "s5,,Child 09,rescue,0,1,0,0,1,2,0,1,0,0,0,2,0,1,0,0,1,2",
      ].join("\n"),
    );
  };

  const handleVoiceWerRecord = async () => {
    if (recorderRef.current) {
      const current = recorderRef.current;
      recorderRef.current = null;
      setVoiceListening(false);
      setVoiceTranscribing(true);
      try {
        const { transcript } = await current.stop();
        setVoiceHypothesis(transcript);
        if (transcript.trim() && onAddVoiceCheck) {
          const { wer, wordCount } = computeWordErrorRate(VOICE_SCRIPTS[voiceLang].script, transcript);
          onAddVoiceCheck({
            language: voiceLang,
            wer,
            wordCount,
            deviceType: "School Tablet (Whisper)",
          });
        }
      } catch (err) {
        setVoiceError(err instanceof Error ? err.message : "Voice transcription failed.");
      } finally {
        setVoiceTranscribing(false);
        setVoiceStatus(null);
      }
      return;
    }

    setVoiceError(null);
    try {
      const rec = await createWhisperRecorder({
        language: voiceLang === "kn" ? "kannada" : "english",
        onStatus: (s) => setVoiceStatus(s),
      });
      recorderRef.current = rec;
      setVoiceListening(true);
    } catch (err) {
      setVoiceError(err instanceof Error ? err.message : "Could not start mic.");
    }
  };

  const handleComputeTypedWer = () => {
    if (!voiceHypothesis.trim() || !onAddVoiceCheck) return;
    const { wer, wordCount } = computeWordErrorRate(
      VOICE_SCRIPTS[voiceLang].script,
      voiceHypothesis,
    );
    onAddVoiceCheck({
      language: voiceLang,
      wer,
      wordCount,
      deviceType: "Text/Dictation Test",
    });
  };

  const translationKeys = Object.keys(CHILD_T_ENTRIES) as Array<keyof typeof CHILD_T_ENTRIES>;
  const reviewedCount = translationKeys.filter((k) => state.translationReviewed[k]).length;

  return (
    <div className="space-y-6">
      {/* 1. Pseudonymous Research & Blind Coding Pack Exports */}
      <section className="bg-white border border-[#0F172A]/8 rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#2563EB]">
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Rules {EVIDENCE_RULES.version} · Zero names or parent free-text</span>
            </div>
            <h2 className="font-display text-xl font-semibold text-[#0F172A] mt-0.5">
              Research &amp; Blind Coding Export
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              All exports use pseudonymous child codes (Child 01–10). Coding pack keeps Ankur tags in a separate blind file.
            </p>
          </div>
          {exportNote && (
            <span className="text-xs font-medium text-[#059669]">{exportNote}</span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <button
            type="button"
            onClick={() =>
              triggerExport(
                "ankur-moments-export.csv",
                buildMomentsExportCsv(state.observations, STUDENTS),
                "Moments CSV",
              )
            }
            className="flex items-center justify-between gap-2 px-3.5 py-2.5 text-xs font-medium bg-[#F8FAFC] hover:bg-[#EFF6FF] border border-[#0F172A]/10 rounded-xl text-[#0F172A] cursor-pointer"
          >
            <span>Moments CSV ({state.observations.length})</span>
            <Download className="w-3.5 h-3.5 text-[#2563EB] shrink-0" />
          </button>

          <button
            type="button"
            onClick={() =>
              triggerExport(
                "ankur-roster-meta.csv",
                buildRosterMetaCsv(STUDENTS),
                "Roster Metadata CSV",
              )
            }
            className="flex items-center justify-between gap-2 px-3.5 py-2.5 text-xs font-medium bg-[#F8FAFC] hover:bg-[#EFF6FF] border border-[#0F172A]/10 rounded-xl text-[#0F172A] cursor-pointer"
          >
            <span>Roster Meta CSV</span>
            <Download className="w-3.5 h-3.5 text-[#2563EB] shrink-0" />
          </button>

          <button
            type="button"
            onClick={() =>
              triggerExport(
                "ankur-coding-pack.csv",
                buildCodingPackCsv(state.playSessions, STUDENTS),
                "Blind Coding Pack CSV",
              )
            }
            className="flex items-center justify-between gap-2 px-3.5 py-2.5 text-xs font-medium bg-[#F8FAFC] hover:bg-[#EFF6FF] border border-[#0F172A]/10 rounded-xl text-[#0F172A] cursor-pointer"
          >
            <span>Coding Pack ({state.playSessions.length} runs)</span>
            <Download className="w-3.5 h-3.5 text-[#2563EB] shrink-0" />
          </button>

          <button
            type="button"
            onClick={() =>
              triggerExport(
                "ankur-blind-tags.csv",
                buildBlindTagsCsv(state.playSessions, STUDENTS),
                "Ankur Blind Tags CSV",
              )
            }
            className="flex items-center justify-between gap-2 px-3.5 py-2.5 text-xs font-medium bg-[#F8FAFC] hover:bg-[#EFF6FF] border border-[#0F172A]/10 rounded-xl text-[#0F172A] cursor-pointer"
          >
            <span>Ankur Blind Tags CSV</span>
            <Download className="w-3.5 h-3.5 text-[#2563EB] shrink-0" />
          </button>

          <button
            type="button"
            onClick={() =>
              triggerExport(
                "ankur-fairness-voice-summary.csv",
                buildFairnessVoiceCsv(
                  state.observations,
                  state.picks,
                  STUDENTS,
                  state.voiceChecks,
                ),
                "Fairness & WER Summary CSV",
              )
            }
            className="flex items-center justify-between gap-2 px-3.5 py-2.5 text-xs font-medium bg-[#F8FAFC] hover:bg-[#EFF6FF] border border-[#0F172A]/10 rounded-xl text-[#0F172A] cursor-pointer"
          >
            <span>Fairness + WER CSV</span>
            <Download className="w-3.5 h-3.5 text-[#2563EB] shrink-0" />
          </button>
        </div>
      </section>

      {/* 2. Client-side Cohen's Kappa Agreement Calculator + Kannada WER Check */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-6 bg-white border border-[#0F172A]/8 rounded-2xl p-6 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#0F172A]">
                Blind Coding Agreement (Cohen&apos;s &kappa;)
              </h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                Pure in-browser check: target &kappa; &ge; {EVIDENCE_RULES.kappaThresholds.target}, rethink task below{" "}
                {EVIDENCE_RULES.kappaThresholds.rethinkBelow}.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,text/csv"
                onChange={handleCsvUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#2563EB] hover:bg-[#1D4ED8] text-white rounded-lg cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Upload filled CSV</span>
              </button>
              <button
                type="button"
                onClick={loadSampleKappaCsv}
                className="px-3 py-1.5 text-xs font-medium bg-[#F1F5F9] hover:bg-[#E2E8F0] text-[#0F172A] rounded-lg cursor-pointer"
              >
                Load sample test CSV
              </button>
            </div>
          </div>

          {kappaError && (
            <div role="alert" className="text-xs text-[#991B1B] bg-[#FEF2F2] rounded-xl px-3.5 py-2.5">
              {kappaError}
            </div>
          )}

          {kappaResults.length > 0 ? (
            <div className="overflow-x-auto border border-[#0F172A]/8 rounded-xl">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-[#F8FAFC] text-[#64748B] border-b border-[#0F172A]/8">
                    <th className="py-2 px-3 font-medium">Strength</th>
                    <th className="py-2 px-2.5 font-medium text-right">C1 vs C2</th>
                    <th className="py-2 px-2.5 font-medium text-right">C1 vs Ankur</th>
                    <th className="py-2 px-2.5 font-medium text-right">C2 vs Ankur</th>
                    <th className="py-2 px-3 font-medium text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#0F172A]/6">
                  {kappaResults.map((row) => (
                    <tr key={row.strengthId}>
                      <td className="py-2 px-3 font-medium text-[#0F172A]">{row.strengthName}</td>
                      <td className="py-2 px-2.5 text-right font-mono tabular-nums">
                        {row.c1VsC2 !== null ? row.c1VsC2 : "—"}
                      </td>
                      <td className="py-2 px-2.5 text-right font-mono tabular-nums">
                        {row.c1VsAnkur !== null ? row.c1VsAnkur : "—"}
                      </td>
                      <td className="py-2 px-2.5 text-right font-mono tabular-nums">
                        {row.c2VsAnkur !== null ? row.c2VsAnkur : "—"}
                      </td>
                      <td className="py-2 px-3 text-right font-medium">
                        {row.status === "target" && <span className="text-[#059669]">On target</span>}
                        {row.status === "borderline" && <span className="text-[#D97706]">Borderline</span>}
                        {row.status === "rethink" && <span className="text-[#DC2626]">Rethink</span>}
                        {row.status === "insufficient" && <span className="text-[#64748B]">No ratings</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-[#F8FAFC] text-xs text-[#64748B]">
              Download the Coding Pack CSV above, ask two educators to rate each row (0 / 1 / 2), and upload it here — nothing leaves your browser.
            </div>
          )}
        </section>

        {/* 3. Kannada & English Voice Recognition Check (WER) */}
        <section className="lg:col-span-6 bg-white border border-[#0F172A]/8 rounded-2xl p-6 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#0F172A]">
                Kannada &amp; English Voice Check (WER)
              </h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                Tests Whisper dictation accuracy on your device. Stores only error rate and word count — never audio.
              </p>
            </div>
            <div className="flex items-center gap-1 p-0.5 bg-[#E2E8F0] rounded-lg shrink-0">
              {(["kn", "en"] as ChildLanguage[]).map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => {
                    setVoiceLang(lang);
                    setVoiceHypothesis("");
                  }}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md cursor-pointer ${
                    voiceLang === lang ? "bg-white text-[#0F172A] shadow-xs" : "text-[#475569]"
                  }`}
                >
                  {lang === "kn" ? "ಕನ್ನಡ" : "English"}
                </button>
              ))}
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#0F172A]/8 space-y-1">
            <div className="text-[11px] font-medium text-[#64748B]">
              {VOICE_SCRIPTS[voiceLang].label}
            </div>
            <div className="text-sm font-medium text-[#0F172A]">
              {VOICE_SCRIPTS[voiceLang].script}
            </div>
            <div className="text-[11px] text-[#64748B]">{VOICE_SCRIPTS[voiceLang].hint}</div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {speechSupported && (
              <button
                type="button"
                disabled={voiceTranscribing}
                onClick={handleVoiceWerRecord}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-xl border cursor-pointer disabled:opacity-60 ${
                  voiceListening
                    ? "bg-[#DC2626] text-white border-[#DC2626]"
                    : "bg-[#2563EB] text-white border-[#2563EB] hover:bg-[#1D4ED8]"
                }`}
              >
                {voiceListening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                <span>
                  {voiceTranscribing
                    ? voiceStatus || "Checking…"
                    : voiceListening
                    ? "Stop & measure WER"
                    : `Record ${voiceLang === "kn" ? "Kannada" : "English"}`}
                </span>
              </button>
            )}
            <button
              type="button"
              onClick={handleComputeTypedWer}
              disabled={!voiceHypothesis.trim()}
              className="px-3 py-2 text-xs font-medium text-[#0F172A] bg-[#F1F5F9] hover:bg-[#E2E8F0] disabled:opacity-40 rounded-xl cursor-pointer"
            >
              Score typed/pasted result
            </button>
          </div>

          <input
            type="text"
            value={voiceHypothesis}
            onChange={(e) => setVoiceHypothesis(e.target.value)}
            placeholder="Transcript appears here (or paste speech output to compute WER)…"
            className="w-full h-10 px-3 text-xs bg-[#F8FAFC] border border-[#0F172A]/12 rounded-xl focus:outline-none focus:border-[#2563EB]"
          />

          {voiceError && (
            <div role="alert" className="text-xs text-[#991B1B] bg-[#FEF2F2] rounded-xl px-3.5 py-2.5">
              {voiceError}
            </div>
          )}

          {state.voiceChecks.length > 0 && (
            <div className="divide-y divide-[#0F172A]/6 border-t border-[#0F172A]/8 pt-2 text-xs">
              {state.voiceChecks.slice(0, 4).map((vc) => (
                <div key={vc.id} className="py-2 flex items-baseline justify-between gap-3">
                  <div>
                    <span className="font-semibold text-[#0F172A] uppercase">{vc.language}</span>
                    <span className="text-[#475569] ml-2">
                      {formatWerPlainLanguage(vc.wer, vc.wordCount)}
                    </span>
                  </div>
                  <span className="font-mono text-[#2563EB] shrink-0 tabular-nums">
                    WER {Math.round(vc.wer * 100)}%
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* 4. Kannada Translation Review Queue */}
      {onToggleTranslationReviewed && (
        <section className="bg-white border border-[#0F172A]/8 rounded-2xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Languages className="w-4 h-4 text-[#2563EB]" />
              <div>
                <h2 className="font-display text-lg font-semibold text-[#0F172A]">
                  Translations to Review (Kannada Child Prompts)
                </h2>
                <p className="text-xs text-[#64748B]">
                  {reviewedCount} of {translationKeys.length} child prompts marked natural by a teacher.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowTranslations((prev) => !prev)}
              className="px-3.5 py-1.5 text-xs font-medium text-[#0F172A] bg-[#F1F5F9] hover:bg-[#E2E8F0] rounded-xl cursor-pointer"
            >
              {showTranslations ? "Hide list" : `Review ${translationKeys.length} prompts`}
            </button>
          </div>

          {showTranslations && (
            <div className="divide-y divide-[#0F172A]/8 max-h-80 overflow-y-auto border border-[#0F172A]/8 rounded-xl px-4">
              {translationKeys.map((key) => {
                const item = CHILD_T_ENTRIES[key];
                const approved = Boolean(state.translationReviewed[key]);
                return (
                  <div
                    key={key}
                    className="py-3 flex flex-wrap items-center justify-between gap-3 text-xs"
                  >
                    <div className="space-y-0.5 max-w-2xl">
                      <div className="text-[#64748B] font-mono text-[11px]">
                        {key} · EN: {item.en}
                      </div>
                      <div className="text-sm text-[#0F172A]">{item.kn}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onToggleTranslationReviewed(key)}
                      className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg font-medium cursor-pointer ${
                        approved
                          ? "bg-[#ECFDF5] text-[#047857]"
                          : "bg-[#FEF3C7] text-[#92400E]"
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{approved ? "Approved" : "Needs review"}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
