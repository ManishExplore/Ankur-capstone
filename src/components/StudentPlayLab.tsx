import { useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Compass,
  Play,
  RotateCcw,
  Mic,
  Users,
  Volume2,
  Wrench,
} from "lucide-react";
import { CHILD_STRENGTH_KN, getChildText } from "../data/childTranslations";
import {
  MISSIONS,
  REPORTED_STRENGTHS,
  STUDENT_BY_ID,
  STUDENTS,
} from "../data/seedData";
import type {
  AnkurAppState,
  ChildLanguage,
  ChoiceCheckRun,
  MissionId,
  Observation,
  PlayActionEvent,
  PlayPick,
  PlaySessionRecord,
  StrengthId,
} from "../types";
import { filterReportedObservations } from "../utils/ruleEngine";
import { DiscCompassChart, StrengthRadarChart } from "./DiscoveryCharts";
import { GuidedChallenge } from "./GuidedChallenge";
import { ResilientImage } from "./SproutMark";

export type StudentTab = "missions" | "sprouts";

interface StudentPlayLabProps {
  state: AnkurAppState;
  activeTab: StudentTab;
  initialMission?: MissionId | null;
  choiceCheckMode?: boolean;
  onExitChoiceCheck?: () => void;
  onTabChange: (tab: StudentTab) => void;
  onJoinSession: (studentId: string) => void;
  onRecordPick: (
    pick: Omit<PlayPick, "id" | "seq">,
    linkedObs?: Omit<Observation, "id" | "seq">,
  ) => void;
  onRecordPlaySession: (rec: Omit<PlaySessionRecord, "id">) => void;
  onRecordChoiceCheckRun: (run: Omit<ChoiceCheckRun, "id" | "ts">) => void;
  onSaveGuidedObservation: (observation: Omit<Observation, "id" | "seq">) => void;
}

export function StudentPlayLab({
  state,
  activeTab,
  initialMission = null,
  choiceCheckMode = false,
  onExitChoiceCheck,
  onTabChange,
  onJoinSession,
  onRecordPick,
  onRecordPlaySession,
  onRecordChoiceCheckRun,
  onSaveGuidedObservation,
}: StudentPlayLabProps) {
  const defaultChildLang: ChildLanguage =
    state.school.regionalLanguage === "kn" ? "kn" : "en";

  const [childLang, setChildLang] = useState<ChildLanguage>(defaultChildLang);
  const [studentId, setStudentId] = useState<string>("mee");
  const [sharedTablet, setSharedTablet] = useState<boolean>(false);
  const [partnerId, setPartnerId] = useState<string>("aar");
  const [turnStudentId, setTurnStudentId] = useState<string>("mee");

  const [activeMission, setActiveMission] = useState<MissionId | null>(initialMission);
  const [guidedOpen, setGuidedOpen] = useState(false);

  const [rescueStep, setRescueStep] = useState<0 | 1 | 2 | 3>(0);
  const [rescueNotes, setRescueNotes] = useState<string[]>([]);

  const [bridgeDeck, setBridgeDeck] = useState<"single" | "truss" | "arch">("single");
  const [jointSupport, setJointSupport] = useState<"rope" | "pegs">("rope");
  const [bridgeAttempts, setBridgeAttempts] = useState<number>(0);
  const [bridgeResult, setBridgeResult] = useState<string | null>(null);

  const [inspectedParts, setInspectedParts] = useState<string[]>([]);
  const [machineSolved, setMachineSolved] = useState<boolean>(false);

  const sessionStartRef = useRef<number>(Date.now());
  const eventsRef = useRef<PlayActionEvent[]>([]);

  const t = (key: Parameters<typeof getChildText>[1]) => getChildText(childLang, key);

  const student = STUDENT_BY_ID[studentId] ?? STUDENTS[0];
  const myObsAll = state.observations.filter((o) => o.sid === studentId);
  const myObsReported = filterReportedObservations(myObsAll);
  const myStrengths = REPORTED_STRENGTHS.filter((str) =>
    myObsReported.some((o) => o.c.includes(str.id)),
  );
  const myPlayMissionsCount = new Set(
    state.picks.filter((p) => p.sid === studentId).map((p) => p.mid),
  ).size;

  const logAction = (
    actionType: PlayActionEvent["actionType"],
    detail: string,
    overrideSid?: string,
  ) => {
    const now = Date.now();
    eventsRef.current = [
      ...eventsRef.current,
      {
        tsMs: now,
        offsetSec: Math.max(0, Math.round((now - sessionStartRef.current) / 1000)),
        actionType,
        detail,
        turnStudentId: overrideSid ?? (sharedTablet ? turnStudentId : studentId),
      },
    ];
  };

  const startMissionWithLog = (mid: MissionId) => {
    sessionStartRef.current = Date.now();
    eventsRef.current = [
      {
        tsMs: sessionStartRef.current,
        offsetSec: 0,
        actionType: "session_start",
        detail: `Started ${mid} (${childLang})`,
        turnStudentId: studentId,
      },
    ];
    setTurnStudentId(studentId);
    setRescueStep(0);
    setRescueNotes([]);
    setBridgeAttempts(0);
    setBridgeResult(null);
    setInspectedParts([]);
    setMachineSolved(false);
    setActiveMission(mid);
  };

  const speakPrompt = (text: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = childLang === "kn" ? "kn-IN" : "en-IN";
      u.rate = 0.92;
      window.speechSynthesis.speak(u);
    } catch {
      // Safe fallback if browser blocks synthesis
    }
  };

  const handleRescueChoice = (
    choiceText: string,
    strengthId: StrengthId,
    obsText: string,
    stepKey: string,
    optionKey: string,
  ) => {
    const isTwist = stepKey === "rescue_step3";
    logAction(isTwist ? "twist_choice" : "plan_choice", `${stepKey}: ${optionKey}`);

    if (choiceCheckMode) {
      onRecordChoiceCheckRun({
        mid: "rescue",
        stepKey,
        optionKey,
        optionLabel: choiceText,
        language: childLang,
      });
    } else if (rescueStep === 2) {
      // Save normal Play Lab pick & structured session action log (NO audio/video/free text)
      onRecordPick(
        {
          sid: studentId,
          mid: "rescue",
          type: strengthId,
          wk: 7,
          fam: false,
          stepKey,
          optionKey,
          isTeam: sharedTablet,
          summary: `${student.name}: ${choiceText}`,
        },
        {
          sid: studentId,
          c: [strengthId],
          ctx: "play",
          text: obsText,
          sig: "choose",
          status: "confirmed",
          when: "Play Lab · Monsoon Rescue",
          wk: 7,
          by: "playlab",
          isTeam: sharedTablet,
          missionId: "rescue",
        },
      );
      logAction("session_complete", "Completed Monsoon Rescue choices");
      onRecordPlaySession({
        sid: studentId,
        mid: "rescue",
        wk: 7,
        startedAt: sessionStartRef.current,
        sharedTablet,
        language: childLang,
        events: eventsRef.current,
        computedTags: { [strengthId]: 2 },
      });
    } else {
      // Log intermediate pick for choice-share accuracy without duplicating observations
      onRecordPick({
        sid: studentId,
        mid: "rescue",
        type: strengthId,
        wk: 7,
        fam: false,
        stepKey,
        optionKey,
        isTeam: sharedTablet,
        summary: `${student.name}: ${choiceText}`,
      });
    }

    setRescueNotes((prev) => [...prev, choiceText]);
    if (rescueStep < 2) {
      setRescueStep((s) => (s + 1) as 0 | 1 | 2 | 3);
    } else {
      setRescueStep(3);
    }
  };

  const handleTestBridge = () => {
    const nextAttempts = bridgeAttempts + 1;
    setBridgeAttempts(nextAttempts);

    if (choiceCheckMode) {
      onRecordChoiceCheckRun({
        mid: "bridge",
        stepKey: "bridge_design",
        optionKey: `${bridgeDeck}_${jointSupport}`,
        optionLabel: `${bridgeDeck} + ${jointSupport}`,
        language: childLang,
      });
      setBridgeResult(
        childLang === "kn"
          ? "ಆಯ್ಕೆ ಪರೀಕ್ಷೆ: ನಿಮ್ಮ ವಿನ್ಯಾಸದ ಆಯ್ಕೆಯನ್ನು ನೋಂದಾಯಿಸಲಾಗಿದೆ (ಪ್ರೊಫೈಲ್‌ಗೆ ಸೇರಿಸಲಾಗಿಲ್ಲ)."
          : "Choice check recorded this build preference (no profile observation added).",
      );
      return;
    }

    if (bridgeDeck === "truss" && jointSupport === "pegs") {
      logAction("bridge_test", `Test ${nextAttempts}: truss + pegs held steady`);
      logAction("session_complete", `Bridge held after ${nextAttempts} tests`);

      const obsText =
        nextAttempts >= 2
          ? `Rebuilt the Play Lab bamboo bridge ${nextAttempts} times, adjusting joint supports until it held full monsoon floodwater.`
          : "Designed a pegged bamboo truss bridge that held full floodwater on the first test.";
      setBridgeResult(
        childLang === "kn"
          ? `${nextAttempts} ಪರೀಕ್ಷೆಗಳ ನಂತರ ಸೇತುವೆ ಗಟ್ಟಿಯಾಗಿ ನಿಂತಿದೆ!`
          : `Bridge held steady across the monsoon stream after ${nextAttempts} ${
              nextAttempts === 1 ? "test" : "iterations"
            }!`,
      );
      const earnedStrength: StrengthId = nextAttempts >= 2 ? "per" : "pla";
      onRecordPick(
        {
          sid: studentId,
          mid: "bridge",
          type: earnedStrength,
          wk: 7,
          fam: false,
          isTeam: sharedTablet,
          summary: `${student.name} tested ${nextAttempts} bridge builds and reinforced joints with pegs.`,
        },
        {
          sid: studentId,
          c: [earnedStrength],
          ctx: "play",
          text: obsText,
          sig: nextAttempts >= 2 ? "persist" : "can",
          status: "confirmed",
          when: "Play Lab · Bridge Builder",
          wk: 7,
          by: "playlab",
          isTeam: sharedTablet,
          missionId: "bridge",
        },
      );
      onRecordPlaySession({
        sid: studentId,
        mid: "bridge",
        wk: 7,
        startedAt: sessionStartRef.current,
        sharedTablet,
        language: childLang,
        events: eventsRef.current,
        computedTags: { per: nextAttempts >= 2 ? 2 : 1, pla: 1 },
      });
    } else if (bridgeDeck === "single") {
      logAction("bridge_test", `Test ${nextAttempts}: single beam bent`);
      setBridgeResult(
        childLang === "kn"
          ? "ಸಮತಟ್ಟಾದ ತೊಲೆ ಮಧ್ಯದಲ್ಲಿ ಬಾಗಿದೆ. ತ್ರಿಕೋನ ಚೌಕಟ್ಟನ್ನು ಪ್ರಯತ್ನಿಸಿ!"
          : "The flat beam bent in the middle under the supply cart. Try a triangular truss frame!",
      );
    } else {
      logAction("bridge_test", `Test ${nextAttempts}: wet rope slipped`);
      setBridgeResult(
        childLang === "kn"
          ? "ಚೌಕಟ್ಟು ಗಟ್ಟಿಯಾಗಿದೆ, ಆದರೆ ಒದ್ದೆ ಹಗ್ಗ ಜಾರಿತು. ಬಿದಿರಿನ ಗೂಟಗಳನ್ನು ಪ್ರಯತ್ನಿಸಿ!"
          : "The frame held the center, but wet rope slipped. Try notched bamboo pegs!",
      );
    }
  };

  const handleInspectPart = (partId: string, isRootFault: boolean) => {
    logAction("part_inspect", `Checked part ${partId} (${isRootFault ? "fault" : "clear"})`);
    if (!inspectedParts.includes(partId)) {
      setInspectedParts((prev) => [...prev, partId]);
    }
    if (choiceCheckMode) return;

    if (isRootFault && !machineSolved) {
      setMachineSolved(true);
      logAction("session_complete", `Solved Broken Machine after ${inspectedParts.length + 1} checks`);
      onRecordPick(
        {
          sid: studentId,
          mid: "machine",
          type: "dia",
          wk: 7,
          fam: false,
          isTeam: sharedTablet,
          summary: `${student.name} checked ${inspectedParts.length + 1} parts and traced the jammed brass pinion.`,
        },
        {
          sid: studentId,
          c: ["dia", "cur"],
          ctx: "play",
          text: `Traced which gear stopped the courtyard water wheel after testing ${
            inspectedParts.length + 1
          } parts systematically.`,
          sig: "can",
          status: "confirmed",
          when: "Play Lab · Broken Machine",
          wk: 7,
          by: "playlab",
          isTeam: sharedTablet,
          missionId: "machine",
        },
      );
      onRecordPlaySession({
        sid: studentId,
        mid: "machine",
        wk: 7,
        startedAt: sessionStartRef.current,
        sharedTablet,
        language: childLang,
        events: eventsRef.current,
        computedTags: { dia: 2, cur: inspectedParts.length >= 2 ? 1 : 0 },
      });
    }
  };

  if (guidedOpen && activeTab === "missions" && !choiceCheckMode && !activeMission) {
    const guidedStudentId = sharedTablet ? turnStudentId : studentId;
    return (
      <GuidedChallenge
        key={`${guidedStudentId}:${childLang}:${state.school.aiEnabled}`}
        studentId={guidedStudentId}
        language={childLang}
        aiEnabled={state.school.aiEnabled}
        onClose={() => setGuidedOpen(false)}
        onSave={onSaveGuidedObservation}
      />
    );
  }

  return (
    <div className="space-y-8">
      {choiceCheckMode && (
        <div className="bg-[#FEF3C7] border border-[#D97706]/30 rounded-2xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs font-medium text-[#92400E]">{t("choiceCheckBanner")}</span>
          {onExitChoiceCheck && (
            <button
              type="button"
              onClick={onExitChoiceCheck}
              className="px-3 py-1.5 text-xs font-medium bg-white text-[#0F172A] border border-[#0F172A]/12 rounded-lg cursor-pointer"
            >
              Exit Choice Check
            </button>
          )}
        </div>
      )}

      {/* Clean Student Welcome & Language / Shared Tablet Bar */}
      <div className="bg-white border border-[#0F172A]/8 rounded-2xl p-6 flex flex-wrap items-center justify-between gap-6">
        <div className="space-y-1">
          <div className="text-xs font-medium text-[#2563EB]">
            Class {student.classLabel} · Play Lab Code {state.session.code}
          </div>
          <h1 className="font-display text-2xl font-semibold text-[#0F172A]">
            {t("welcomeTitle")}, {student.name}
          </h1>
          <p className="text-sm text-[#475569]">{t("welcomeSubtitle")}</p>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          {/* English / Kannada Child Prompt Toggle */}
          <div className="flex items-center gap-1 p-1 bg-[#E2E8F0] rounded-lg">
            {(
              [
                ["en", "English"],
                ["kn", "ಕನ್ನಡ"],
              ] as [ChildLanguage, string][]
            ).map(([code, label]) => (
              <button
                key={code}
                type="button"
                onClick={() => setChildLang(code)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md cursor-pointer ${
                  childLang === code ? "bg-white text-[#0F172A] shadow-xs" : "text-[#475569]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="text-right">
            <div className="text-xs text-[#64748B]">{t("missionsPlayedLabel")}</div>
            <div className="text-xl font-semibold tabular-nums text-[#2563EB]">
              {myPlayMissionsCount} / {MISSIONS.length}
            </div>
          </div>
          <div className="text-right">
            <div className="text-xs text-[#64748B]">{t("strengthsSpottedLabel")}</div>
            <div className="text-xl font-semibold tabular-nums text-[#059669]">
              {myStrengths.length}
            </div>
          </div>
          <select
            aria-label="Switch student profile"
            value={studentId}
            onChange={(e) => {
              const next = e.target.value;
              setStudentId(next);
              setTurnStudentId(next);
              onJoinSession(next);
            }}
            className="h-10 px-3 text-xs font-medium bg-[#F8FAFC] border border-[#0F172A]/12 rounded-xl focus:outline-none focus:border-[#2563EB]"
          >
            {STUDENTS.map((s) => (
              <option key={s.id} value={s.id}>
                Student: {s.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {activeTab === "missions" && !choiceCheckMode && !activeMission && (
        <button type="button" className="guided-primary" onClick={() => setGuidedOpen(true)}>
          <Mic className="h-4 w-4" />
          {childLang === "kn" ? "ಮಾರ್ಗದರ್ಶಿತ ಸವಾಲು" : "Guided Challenge"}
        </button>
      )}

      {/* Shared Tablet Turn Bar (for multi-child team coding validity) */}
      {activeTab === "missions" && !choiceCheckMode && (
        <div className="bg-white border border-[#0F172A]/8 rounded-2xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-4">
          <label className="inline-flex items-center gap-2 text-xs font-medium text-[#0F172A] cursor-pointer">
            <input
              type="checkbox"
              checked={sharedTablet}
              onChange={(e) => {
                setSharedTablet(e.target.checked);
                if (!e.target.checked) setTurnStudentId(studentId);
              }}
              className="rounded border-[#0F172A]/20"
            />
            <Users className="w-3.5 h-3.5 text-[#2563EB]" />
            <span>{t("sharedTabletLabel")}</span>
          </label>

          {sharedTablet && (
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <select
                aria-label="Choose teammate"
                value={partnerId}
                onChange={(e) => setPartnerId(e.target.value)}
                className="h-8 px-2.5 bg-[#F8FAFC] border border-[#0F172A]/12 rounded-lg"
              >
                {STUDENTS.filter((s) => s.id !== studentId).map((s) => (
                  <option key={s.id} value={s.id}>
                    Partner: {s.name}
                  </option>
                ))}
              </select>

              <span className="text-[#64748B]">{t("activeTurnLabel")}:</span>
              <div className="flex items-center gap-1 p-0.5 bg-[#E2E8F0] rounded-lg">
                {[studentId, partnerId].map((tid) => (
                  <button
                    key={tid}
                    type="button"
                    onClick={() => {
                      setTurnStudentId(tid);
                      logAction("turn_switch", `Turn switched to ${STUDENT_BY_ID[tid]?.code ?? tid}`, tid);
                    }}
                    className={`px-2.5 py-1 rounded-md font-medium cursor-pointer ${
                      turnStudentId === tid ? "bg-white text-[#0F172A] shadow-xs" : "text-[#475569]"
                    }`}
                  >
                    {STUDENT_BY_ID[tid]?.name}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === "missions" ? (
        !activeMission ? (
          /* Clean 3-Card Mission Library */
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {MISSIONS.map((m) => {
              const title =
                m.id === "rescue"
                  ? t("rescueTitle")
                  : m.id === "bridge"
                  ? t("bridgeTitle")
                  : t("machineTitle");
              const subtitle =
                m.id === "rescue"
                  ? t("rescueSubtitle")
                  : m.id === "bridge"
                  ? t("bridgeSubtitle")
                  : t("machineSubtitle");

              return (
                <div
                  key={m.id}
                  className="bg-white border border-[#0F172A]/8 hover:border-[#2563EB]/35 transition-colors rounded-2xl overflow-hidden flex flex-col justify-between"
                >
                  <div>
                    <div className="h-44 bg-[#E2E8F0]">
                      <ResilientImage
                        src={m.image}
                        alt={title}
                        title={title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="p-5 space-y-2">
                      <div className="text-xs font-medium text-[#0284C7]">
                        {m.duration}
                        {m.id === state.session.missionId ? " · Teacher's live pick" : ""}
                      </div>
                      <h2 className="font-display text-xl font-semibold text-[#0F172A]">
                        {title}
                      </h2>
                      <p className="text-sm text-[#475569] leading-relaxed">{subtitle}</p>
                    </div>
                  </div>

                  <div className="px-5 pb-5">
                    <button
                      type="button"
                      onClick={() => startMissionWithLog(m.id)}
                      className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-xl transition-colors cursor-pointer"
                    >
                      <Play className="w-4 h-4" />
                      <span>{t("startMissionBtn")}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          /* Focused Single-Mission Stage */
          <div className="space-y-4">
            <button
              type="button"
              onClick={() => setActiveMission(null)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#334155] hover:text-[#2563EB] cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{t("backToMissionsBtn")}</span>
            </button>

            {activeMission === "rescue" && (
              <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch bg-white border border-[#0F172A]/8 rounded-2xl overflow-hidden">
                <div className="lg:col-span-6 bg-[#E2E8F0] min-h-[300px]">
                  <ResilientImage
                    src="/src/assets/images/mission_monsoon_rescue_1795627617815.jpg"
                    alt="Monsoon valley flood map"
                    title={t("rescueTitle")}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="lg:col-span-6 p-7 flex flex-col justify-between gap-6">
                  {rescueStep === 0 && (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="text-xs font-medium text-[#2563EB]">
                          {t("rescueStep1Label")}
                        </div>
                        <button
                          type="button"
                          onClick={() => speakPrompt(`${t("rescueStep1Question")} ${t("rescueStep1OptA")} ${t("rescueStep1OptB")}`)}
                          className="inline-flex items-center gap-1 text-xs text-[#2563EB] hover:underline cursor-pointer"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                          <span>{t("readAloudBtn")}</span>
                        </button>
                      </div>
                      <h2 className="font-display text-2xl font-semibold text-[#0F172A]">
                        {t("rescueStep1Question")}
                      </h2>
                      <div className="space-y-2.5">
                        <button
                          type="button"
                          onClick={() =>
                            handleRescueChoice(
                              t("rescueStep1OptA"),
                              "cur",
                              "Checked four roads on the flood map before choosing a route.",
                              "rescue_step1",
                              "compare_roads",
                            )
                          }
                          className="w-full text-left p-4 rounded-xl border border-[#0F172A]/12 hover:border-[#2563EB] hover:bg-[#EFF6FF] text-sm transition-colors cursor-pointer"
                        >
                          {t("rescueStep1OptA")}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handleRescueChoice(
                              t("rescueStep1OptB"),
                              "pla",
                              "Wrote the supply sequence before launching the rescue boats.",
                              "rescue_step1",
                              "supply_order",
                            )
                          }
                          className="w-full text-left p-4 rounded-xl border border-[#0F172A]/12 hover:border-[#2563EB] hover:bg-[#EFF6FF] text-sm transition-colors cursor-pointer"
                        >
                          {t("rescueStep1OptB")}
                        </button>
                      </div>
                    </div>
                  )}

                  {rescueStep === 1 && (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="text-xs font-medium text-[#2563EB]">
                          {t("rescueStep2Label")}
                        </div>
                        <button
                          type="button"
                          onClick={() => speakPrompt(`${t("rescueStep2Question")} ${t("rescueStep2OptA")} ${t("rescueStep2OptB")}`)}
                          className="inline-flex items-center gap-1 text-xs text-[#2563EB] hover:underline cursor-pointer"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                          <span>{t("readAloudBtn")}</span>
                        </button>
                      </div>
                      <h2 className="font-display text-2xl font-semibold text-[#0F172A]">
                        {t("rescueStep2Question")}
                      </h2>
                      <div className="space-y-2.5">
                        <button
                          type="button"
                          onClick={() =>
                            handleRescueChoice(
                              t("rescueStep2OptA"),
                              "col",
                              "Made sure every family at the relief camp was settled before resting.",
                              "rescue_step2",
                              "check_families",
                            )
                          }
                          className="w-full text-left p-4 rounded-xl border border-[#0F172A]/12 hover:border-[#2563EB] hover:bg-[#EFF6FF] text-sm transition-colors cursor-pointer"
                        >
                          {t("rescueStep2OptA")}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handleRescueChoice(
                              t("rescueStep2OptB"),
                              "ide",
                              "Came up with five different hilltop shelter layouts to fit everyone.",
                              "rescue_step2",
                              "tent_layouts",
                            )
                          }
                          className="w-full text-left p-4 rounded-xl border border-[#0F172A]/12 hover:border-[#2563EB] hover:bg-[#EFF6FF] text-sm transition-colors cursor-pointer"
                        >
                          {t("rescueStep2OptB")}
                        </button>
                      </div>
                    </div>
                  )}

                  {rescueStep === 2 && (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="text-xs font-medium text-[#2563EB]">
                          {t("rescueStep3Label")}
                        </div>
                        <button
                          type="button"
                          onClick={() => speakPrompt(`${t("rescueStep3Question")} ${t("rescueStep3OptA")} ${t("rescueStep3OptB")}`)}
                          className="inline-flex items-center gap-1 text-xs text-[#2563EB] hover:underline cursor-pointer"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                          <span>{t("readAloudBtn")}</span>
                        </button>
                      </div>
                      <h2 className="font-display text-2xl font-semibold text-[#0F172A]">
                        {t("rescueStep3Question")}
                      </h2>
                      <div className="space-y-2.5">
                        <button
                          type="button"
                          onClick={() =>
                            handleRescueChoice(
                              t("rescueStep3OptA"),
                              "dia",
                              "Diagnosed why the lower wooden bridge flooded first and rerouted supply carts.",
                              "rescue_step3",
                              "bridge_fault",
                            )
                          }
                          className="w-full text-left p-4 rounded-xl border border-[#0F172A]/12 hover:border-[#2563EB] hover:bg-[#EFF6FF] text-sm transition-colors cursor-pointer"
                        >
                          {t("rescueStep3OptA")}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handleRescueChoice(
                              t("rescueStep3OptB"),
                              "com",
                              "Gave calm, clear updates on the relief camp radio to both riverbanks.",
                              "rescue_step3",
                              "radio_update",
                            )
                          }
                          className="w-full text-left p-4 rounded-xl border border-[#0F172A]/12 hover:border-[#2563EB] hover:bg-[#EFF6FF] text-sm transition-colors cursor-pointer"
                        >
                          {t("rescueStep3OptB")}
                        </button>
                      </div>
                    </div>
                  )}

                  {rescueStep === 3 && (
                    <div className="space-y-4">
                      <div className="inline-flex items-center gap-2 text-xs font-medium text-[#059669]">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>
                          {choiceCheckMode
                            ? t("choiceCheckBanner")
                            : `Saved to ${student.name}'s Play Lab record`}
                        </span>
                      </div>
                      <h2 className="font-display text-2xl font-semibold text-[#0F172A]">
                        {t("rescueDoneHeading")}
                      </h2>
                      <ul className="space-y-2 text-sm text-[#334155]">
                        {rescueNotes.map((n, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <ArrowRight className="w-4 h-4 text-[#2563EB] mt-0.5 shrink-0" />
                            <span>{n}</span>
                          </li>
                        ))}
                      </ul>
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => {
                            setRescueStep(0);
                            setRescueNotes([]);
                          }}
                          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-[#0F172A] bg-[#F1F5F9] hover:bg-[#E2E8F0] rounded-xl cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>{t("playAgainBtn")}</span>
                        </button>
                        {!choiceCheckMode && (
                          <button
                            type="button"
                            onClick={() => onTabChange("sprouts")}
                            className="px-4 py-2 text-xs font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-xl cursor-pointer"
                          >
                            {t("seeSproutsBtn")}
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </section>
            )}

            {activeMission === "bridge" && (
              <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch bg-white border border-[#0F172A]/8 rounded-2xl overflow-hidden">
                <div className="lg:col-span-6 bg-[#E2E8F0] min-h-[300px]">
                  <ResilientImage
                    src="/src/assets/images/mission_bridge_builder_1795627617562.jpg"
                    alt="Bamboo truss bridge"
                    title={t("bridgeTitle")}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="lg:col-span-6 p-7 flex flex-col justify-between gap-5">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="text-xs font-medium text-[#D97706]">
                        Attempts: <span className="tabular-nums">{bridgeAttempts}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => speakPrompt(t("bridgeQuestion"))}
                        className="inline-flex items-center gap-1 text-xs text-[#2563EB] hover:underline cursor-pointer"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        <span>{t("readAloudBtn")}</span>
                      </button>
                    </div>
                    <h2 className="font-display text-2xl font-semibold text-[#0F172A]">
                      {t("bridgeQuestion")}
                    </h2>
                    <div className="space-y-2">
                      <span className="text-xs font-medium text-[#334155] block">
                        {t("bridgeFrameLabel")}
                      </span>
                      <div className="grid grid-cols-3 gap-2">
                        {(
                          [
                            ["single", t("bridgeFlat")],
                            ["arch", t("bridgeArch")],
                            ["truss", t("bridgeTruss")],
                          ] as const
                        ).map(([val, label]) => (
                          <button
                            key={val}
                            type="button"
                            onClick={() => {
                              setBridgeDeck(val);
                              logAction("design_select", `Selected frame: ${val}`);
                            }}
                            className={`py-2 px-3 text-xs font-medium rounded-xl border transition-colors cursor-pointer ${
                              bridgeDeck === val
                                ? "bg-[#2563EB] text-white border-[#2563EB]"
                                : "bg-white text-[#334155] border-[#0F172A]/12 hover:border-[#2563EB]/40"
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <span className="text-xs font-medium text-[#334155] block">
                        {t("bridgeJointLabel")}
                      </span>
                      <div className="grid grid-cols-2 gap-2">
                        {(
                          [
                            ["rope", t("bridgeRope")],
                            ["pegs", t("bridgePegs")],
                          ] as const
                        ).map(([val, label]) => (
                          <button
                            key={val}
                            type="button"
                            onClick={() => {
                              setJointSupport(val);
                              logAction("design_select", `Selected joint: ${val}`);
                            }}
                            className={`py-2 px-3 text-xs font-medium rounded-xl border transition-colors cursor-pointer ${
                              jointSupport === val
                                ? "bg-[#2563EB] text-white border-[#2563EB]"
                                : "bg-white text-[#334155] border-[#0F172A]/12 hover:border-[#2563EB]/40"
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {bridgeResult && (
                      <div
                        className={`p-3.5 rounded-xl text-sm ${
                          bridgeDeck === "truss" && jointSupport === "pegs" && !choiceCheckMode
                            ? "bg-[#ECFDF5] text-[#065F46]"
                            : "bg-[#FEF3C7] text-[#92400E]"
                        }`}
                      >
                        {bridgeResult}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={handleTestBridge}
                      className="px-5 py-2.5 text-sm font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-xl cursor-pointer"
                    >
                      {t("bridgeTestBtn")}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        logAction("stop_or_reset", "Reset Bridge Builder inputs");
                        setBridgeAttempts(0);
                        setBridgeResult(null);
                      }}
                      className="px-4 py-2.5 text-xs font-medium text-[#0F172A] bg-[#F1F5F9] hover:bg-[#E2E8F0] rounded-xl cursor-pointer"
                    >
                      {t("bridgeResetBtn")}
                    </button>
                  </div>
                </div>
              </section>
            )}

            {activeMission === "machine" && (
              <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch bg-white border border-[#0F172A]/8 rounded-2xl overflow-hidden">
                <div className="lg:col-span-6 bg-[#E2E8F0] min-h-[300px]">
                  <ResilientImage
                    src="/src/assets/images/mission_broken_machine_1795627617886.jpg"
                    alt="Water-lifting gear train"
                    title={t("machineTitle")}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="lg:col-span-6 p-7 flex flex-col justify-between gap-5">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="text-xs font-medium text-[#0284C7]">
                        Inspected {inspectedParts.length} / 4 parts
                      </div>
                      <button
                        type="button"
                        onClick={() => speakPrompt(t("machineQuestion"))}
                        className="inline-flex items-center gap-1 text-xs text-[#2563EB] hover:underline cursor-pointer"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        <span>{t("readAloudBtn")}</span>
                      </button>
                    </div>
                    <h2 className="font-display text-2xl font-semibold text-[#0F172A]">
                      {t("machineQuestion")}
                    </h2>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {[
                        { id: "wheel", name: t("machinePart1Name"), finding: t("machinePart1Finding"), fault: false },
                        { id: "pulley", name: t("machinePart2Name"), finding: t("machinePart2Finding"), fault: false },
                        { id: "pinion", name: t("machinePart3Name"), finding: t("machinePart3Finding"), fault: true },
                        { id: "sluice", name: t("machinePart4Name"), finding: t("machinePart4Finding"), fault: false },
                      ].map((part) => {
                        const checked = inspectedParts.includes(part.id);
                        return (
                          <button
                            key={part.id}
                            type="button"
                            onClick={() => handleInspectPart(part.id, part.fault)}
                            className={`text-left p-3.5 rounded-xl border transition-colors cursor-pointer ${
                              checked
                                ? part.fault
                                  ? "bg-[#ECFDF5] border-[#059669]"
                                  : "bg-[#F8FAFC] border-[#0F172A]/20"
                                : "bg-white border-[#0F172A]/12 hover:border-[#2563EB]/50"
                            }`}
                          >
                            <div className="flex items-center justify-between text-xs font-semibold text-[#0F172A]">
                              <span>{part.name}</span>
                              <Wrench className="w-3.5 h-3.5 text-[#64748B]" />
                            </div>
                            {checked && <p className="text-xs text-[#334155] mt-1.5">{part.finding}</p>}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {machineSolved && (
                    <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#0F172A]/8">
                      <span className="text-xs font-medium text-[#059669]">
                        Logged to {student.name}'s Play Lab record!
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          logAction("stop_or_reset", "Reset Broken Machine inspection");
                          setInspectedParts([]);
                          setMachineSolved(false);
                        }}
                        className="px-3.5 py-1.5 text-xs font-medium text-[#0F172A] bg-[#F1F5F9] hover:bg-[#E2E8F0] rounded-xl cursor-pointer"
                      >
                        {t("playAgainBtn")}
                      </button>
                    </div>
                  )}
                </div>
              </section>
            )}
          </div>
        )
      ) : (
        /* TAB 2: MY SPROUTS (6 REPORTED STRENGTHS + KID-FRIENDLY DISC COMPASS) */
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <section className="lg:col-span-6 bg-white border border-[#0F172A]/8 rounded-2xl p-6">
              <StrengthRadarChart
                observations={myObsReported}
                title={`${student.name}'s Discovery Web`}
                subtitle="Tap or hover any corner to see how your strengths sprout across Class, Play Lab & Home"
              />
            </section>

            <section className="lg:col-span-6 bg-white border border-[#0F172A]/8 rounded-2xl p-6">
              <DiscCompassChart
                observations={state.observations}
                picks={state.picks}
                studentId={studentId}
                studentName={student.name}
                audience="kid"
              />
            </section>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <section className="lg:col-span-7 bg-white border border-[#0F172A]/8 rounded-2xl p-6 space-y-4">
              <div className="flex items-center gap-2 text-xs font-medium text-[#059669]">
                <Compass className="w-4 h-4" />
                <span>{t("sproutsHeading")}</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {myStrengths.map((str, idx) => {
                  const count = myObsReported.filter((o) => o.c.includes(str.id)).length;
                  const cardTints = [
                    "bg-[#EFF6FF] text-[#1D4ED8]",
                    "bg-[#ECFDF5] text-[#047857]",
                    "bg-[#FEF3C7] text-[#B45309]",
                    "bg-[#E0F2FE] text-[#0369A1]",
                  ];
                  const tint = cardTints[idx % cardTints.length];
                  const knStr = childLang === "kn" ? CHILD_STRENGTH_KN[str.id] : undefined;
                  return (
                    <div key={str.id} className={`p-4 rounded-xl space-y-1.5 ${tint.split(" ")[0]}`}>
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-semibold text-[#0F172A]">
                          {knStr ? knStr.name : str.name}
                        </span>
                        <span className={`text-xs font-semibold tabular-nums ${tint.split(" ")[1]}`}>{count}</span>
                      </div>
                      <p className="text-xs text-[#334155] leading-relaxed">
                        {knStr ? knStr.phrase : str.childFriendly}
                      </p>
                    </div>
                  );
                })}
              </div>
            </section>

            <aside className="lg:col-span-5 bg-white border border-[#0F172A]/8 rounded-2xl p-6 space-y-4">
              <h2 className="text-base font-semibold text-[#0F172A]">
                {t("momentsHeading")} ({myObsReported.length})
              </h2>
              <div className="divide-y divide-[#0F172A]/8">
                {myObsReported.map((o) => (
                  <div key={o.id} className="py-3 first:pt-0 space-y-1">
                    <div className="text-xs text-[#64748B]">
                      <span className="capitalize font-medium text-[#2563EB]">{o.ctx}</span> · {o.when}
                    </div>
                    <p className="text-sm text-[#334155]">{o.text}</p>
                  </div>
                ))}
              </div>
            </aside>
          </div>
        </div>
      )}
    </div>
  );
}
