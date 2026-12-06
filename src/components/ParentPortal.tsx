import { useEffect, useState } from "react";
import {
  CheckCircle2,
  MessageCircle,
  MessageSquarePlus,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import {
  REPORTED_STRENGTHS,
  STRENGTH_BY_ID,
  STUDENT_BY_ID,
  STUDENTS,
} from "../data/seedData";
import { checkParentExample, synthesizeChildStory } from "../services/aiClient";
import { formatParentCardWhatsAppMessage } from "../services/whatsappClient";
import {
  ContextBalanceDonut,
  DiscCompassChart,
  StrengthRadarChart,
} from "./DiscoveryCharts";
import { WhatsAppSharePanel } from "./WhatsAppSharePanel";
import type {
  AnkurAppState,
  GeneratedStory,
  Language,
  Observation,
  SchoolSettings,
  StrengthId,
} from "../types";
import { filterReportedObservations, ruleBasedGenerateStory } from "../utils/ruleEngine";

export type ParentTab = "story" | "home" | "card";

interface ParentPortalProps {
  state: AnkurAppState;
  activeTab: ParentTab;
  voiceTarget?: { seq: number; studentId?: string; language?: Language } | null;
  onTabChange: (tab: ParentTab) => void;
  onAddObservation: (obs: Omit<Observation, "id" | "seq">) => void;
  onUpdateSchool: (patch: Partial<SchoolSettings>, auditAction?: string) => void;
  onCacheStory: (key: string, story: GeneratedStory) => void;
}

export function ParentPortal({
  state,
  activeTab,
  voiceTarget,
  onTabChange,
  onAddObservation,
  onUpdateSchool,
  onCacheStory,
}: ParentPortalProps) {
  const [studentId, setStudentId] = useState<string>("mee");
  const [language, setLanguage] = useState<Language>("en");
  const [isGenerating, setIsGenerating] = useState(false);
  const [storyError, setStoryError] = useState<string | null>(null);
  const [highlightedObsId, setHighlightedObsId] = useState<string | null>(null);
  const [showStoryWhatsApp, setShowStoryWhatsApp] = useState(false);

  // Home moment form
  const [homeText, setHomeText] = useState("");
  const [homeWhere, setHomeWhere] = useState("Home");
  const [homeOften, setHomeOften] = useState("A few times");
  const [homeStrength, setHomeStrength] = useState<StrengthId>("cur");
  const [checkFeedback, setCheckFeedback] = useState<{
    specific: boolean;
    issues: string[];
    encouragement: string;
    source: "ai" | "rules";
  } | null>(null);
  const [checkError, setCheckError] = useState<string | null>(null);
  const [isChecking, setIsChecking] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const student = STUDENT_BY_ID[studentId] ?? STUDENTS[1];
  const childObs = filterReportedObservations(
    state.observations.filter((o) => o.sid === studentId),
  );
  const cacheKey = `${studentId}:${language}:${childObs.length}:${state.school.aiEnabled ? "ai" : "rules"}`;
  const story =
    state.storyCache[cacheKey] ??
    ruleBasedGenerateStory(student.name, language, childObs);

  useEffect(() => {
    setStoryError(null);
    setHighlightedObsId(null);
  }, [studentId, language]);

  useEffect(() => {
    if (!voiceTarget) return;
    if (voiceTarget.studentId && STUDENT_BY_ID[voiceTarget.studentId]) {
      setStudentId(voiceTarget.studentId);
    }
    if (voiceTarget.language) {
      setLanguage(voiceTarget.language);
    }
  }, [voiceTarget]);

  const handleSynthesizeWithAI = async () => {
    setIsGenerating(true);
    setStoryError(null);
    try {
      const result = await synthesizeChildStory(
        studentId,
        language,
        state.observations,
        state.school.aiEnabled,
      );
      onCacheStory(cacheKey, result);
    } catch (err) {
      setStoryError(err instanceof Error ? err.message : "Could not generate story.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCheckExample = async () => {
    if (!homeText.trim()) return;
    setIsChecking(true);
    setCheckError(null);
    try {
      const res = await checkParentExample(
        homeText,
        homeStrength,
        state.school.aiEnabled,
      );
      setCheckFeedback(res);
    } catch (err) {
      setCheckError(err instanceof Error ? err.message : "Could not check moment.");
    } finally {
      setIsChecking(false);
    }
  };

  const handleSaveHomeMoment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!homeText.trim()) return;
    onAddObservation({
      sid: studentId,
      c: [homeStrength],
      ctx: "home",
      text: homeText.trim(),
      sig: "choose",
      status: "confirmed",
      when: "Home · Shared by parent",
      wk: 7,
      by: "parent",
      who: student.parentName ?? "Parent",
      where: homeWhere,
      often: homeOften,
      date: "Today",
      ack: true,
    });
    setHomeText("");
    setCheckFeedback(null);
    setSavedNotice(`Shared with ${student.name}'s teacher.`);
    window.setTimeout(() => setSavedNotice(null), 3500);
  };

  const hasConsent = Boolean(state.school.parentConsent[studentId]);
  const isSharedCard = Boolean(state.school.parentCardShared[studentId]);

  return (
    <div className="space-y-8">
      <div className="bg-white border border-[#0F172A]/8 rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs font-medium text-[#2563EB]">
            Parent Portal · {student.parentName ?? "Family"}
          </div>
          <h1 className="font-display text-2xl font-semibold text-[#0F172A] mt-0.5">
            {activeTab === "story" && `${student.name}'s term story`}
            {activeTab === "home" && `Share a moment from home`}
            {activeTab === "card" && `Parent Card & privacy consent`}
          </h1>
        </div>

        <select
          aria-label="Select child for parent preview"
          value={studentId}
          onChange={(e) => {
            const nextId = e.target.value;
            setStudentId(nextId);
            const nextChild = STUDENT_BY_ID[nextId];
            if (nextChild?.homeLanguage) {
              setLanguage(nextChild.homeLanguage);
            }
          }}
          className="h-10 px-3 text-xs font-medium bg-[#F8FAFC] border border-[#0F172A]/12 rounded-xl focus:outline-none focus:border-[#2563EB]"
        >
          {STUDENTS.map((s) => (
            <option key={s.id} value={s.id}>
              Child: {s.name} ({s.parentName})
            </option>
          ))}
        </select>
      </div>

      {/* TAB 1: TERM STORY */}
      {activeTab === "story" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <section className="lg:col-span-5 bg-white border border-[#0F172A]/10 rounded-2xl p-6">
              <ContextBalanceDonut
                observations={childObs}
                title={`${student.name}'s Moments Across Places`}
              />
            </section>
            <section className="lg:col-span-7 bg-white border border-[#0F172A]/10 rounded-2xl p-6">
              <DiscCompassChart
                observations={state.observations}
                picks={state.picks}
                studentId={studentId}
                studentName={student.name}
                audience="adult"
              />
            </section>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <article className="lg:col-span-7 bg-white border border-[#0F172A]/10 rounded-2xl p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#0F172A]/8 pb-4">
              <div className="flex items-center gap-1 p-1 bg-[#E2E8F0] rounded-lg">
                {(
                  [
                    ["en", "English"],
                    ["hi", "हिन्दी"],
                    ["kn", "ಕನ್ನಡ"],
                  ] as [Language, string][]
                ).map(([code, label]) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => setLanguage(code)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      language === code ? "bg-white text-[#0F172A] shadow-xs" : "text-[#475569]"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowStoryWhatsApp((prev) => !prev)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    showStoryWhatsApp
                      ? "bg-[#25D366] text-white border-[#25D366]"
                      : "bg-[#F8FAFC] text-[#0F172A] border-[#0F172A]/12 hover:bg-[#F1F5F9]"
                  }`}
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>{showStoryWhatsApp ? "Hide WhatsApp" : "Send on WhatsApp"}</span>
                </button>
                <button
                  type="button"
                  onClick={handleSynthesizeWithAI}
                  disabled={isGenerating}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>
                    {isGenerating
                      ? "Writing story…"
                      : state.school.aiEnabled
                      ? "Refresh story with Gemini"
                      : "Refresh rule-based story"}
                  </span>
                </button>
              </div>
            </div>

            {showStoryWhatsApp && (
              <WhatsAppSharePanel
                recipientName={`${student.name} (${student.parentName ?? "Family"})`}
                defaultPhone={student.parentPhone ?? ""}
                initialMessage={formatParentCardWhatsAppMessage({
                  student,
                  schoolName: state.school.schoolName,
                  observations: childObs,
                  story,
                })}
                onSent={(mode) =>
                  onUpdateSchool(
                    {},
                    `Shared ${student.name}'s term story via WhatsApp (${mode})`,
                  )
                }
              />
            )}

            {storyError && (
              <div role="alert" className="text-xs text-[#991B1B] bg-[#FEF2F2] border border-[#DC2626]/20 rounded-lg px-3.5 py-2.5">
                {storyError}
              </div>
            )}

            <div className="space-y-4">
              <div className="text-xs text-[#64748B]">
                {story.source === "ai" ? "Synthesized by Gemini from verified moments" : "Rule-based synthesis"}
                <span aria-hidden="true"> · </span>
                <span>{childObs.length} observations</span>
              </div>
              <h2 className="font-display text-2xl font-semibold text-[#0F172A] leading-snug">
                {story.headline}
              </h2>
              {story.paragraphs.map((p, idx) => (
                <p key={idx} className="text-[15px] leading-relaxed text-[#334155]">
                  {p}
                </p>
              ))}
            </div>

            <div className="bg-[#EFF6FF] rounded-xl p-5 space-y-1.5">
              <div className="text-xs font-semibold text-[#1E40AF]">At home this month</div>
              <p className="text-sm text-[#0F172A] leading-relaxed">{story.homePrompt}</p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#0F172A]/8 text-xs text-[#64748B]">
              <span className="inline-flex items-center gap-1.5 text-[#059669] font-medium">
                <ShieldCheck className="w-4 h-4" />
                <span>
                  {story.guardrailPassed
                    ? "Guardrail verified: zero marks, ranks, or career labels"
                    : "Guardrail flagged review needed"}
                </span>
              </span>
              <span>
                Cited moments:{" "}
                {story.citedIds.map((cid, i) => (
                  <button
                    key={cid}
                    type="button"
                    onClick={() => setHighlightedObsId(cid)}
                    className="font-mono text-[#2563EB] hover:underline ml-1 cursor-pointer"
                  >
                    [{cid}]{i < story.citedIds.length - 1 ? "," : ""}
                  </button>
                ))}
              </span>
            </div>
          </article>

          <aside className="lg:col-span-5 bg-white border border-[#0F172A]/10 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-[#0F172A]">
                Evidence behind this story
              </h3>
              <span className="text-xs text-[#64748B] tabular-nums">
                {childObs.length} moments
              </span>
            </div>

            <div className="divide-y divide-[#0F172A]/8">
              {childObs.map((o) => {
                const isHit = highlightedObsId === o.id || story.citedIds.includes(o.id);
                return (
                  <div
                    key={o.id}
                    className={`py-3.5 first:pt-0 space-y-1 transition-colors ${
                      highlightedObsId === o.id ? "bg-[#EFF6FF] -mx-2 px-2 rounded-lg" : ""
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs text-[#64748B]">
                      <span>
                        <span className="capitalize font-medium text-[#0F172A]">{o.ctx}</span>
                        <span aria-hidden="true"> · </span>
                        <span>{o.when}</span>
                      </span>
                      <span className="font-mono text-[11px]">
                        {o.id}
                        {isHit ? " · cited" : ""}
                      </span>
                    </div>
                    <p className="text-sm text-[#334155]">{o.text}</p>
                    <div className="text-xs text-[#2563EB]">
                      {o.c.map((cid) => STRENGTH_BY_ID[cid]?.name).join(" · ")}
                    </div>
                  </div>
                );
              })}
            </div>
          </aside>
        </div>
        </div>
      )}

      {/* TAB 2: HOME MOMENT + SPECIFICITY HELPER */}
      {activeTab === "home" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <form
            onSubmit={handleSaveHomeMoment}
            className="lg:col-span-7 bg-white border border-[#0F172A]/10 rounded-2xl p-6 sm:p-8 space-y-5"
          >
            <div>
              <h2 className="font-display text-xl font-semibold text-[#0F172A]">
                What did {student.name} do at home recently?
              </h2>
              <p className="text-sm text-[#475569] mt-1">
                Teachers only see 45 minutes a day. A concrete moment from home completes the picture.
              </p>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="home-moment" className="text-xs font-medium text-[#334155]">
                Describe one specific moment
              </label>
              <textarea
                id="home-moment"
                rows={4}
                value={homeText}
                onChange={(e) => setHomeText(e.target.value)}
                placeholder="e.g. Spent Sunday afternoon sorting kitchen spice jars by weight and drawing a shelf map so everyone could find them."
                className="w-full p-3.5 text-sm bg-[#F8FAFC] border border-[#0F172A]/15 rounded-xl focus:outline-none focus:border-[#2563EB]"
              />
              <div className="flex items-center justify-between text-xs text-[#64748B]">
                <button
                  type="button"
                  onClick={() => setHomeText("She is very smart and always best in class")}
                  className="text-[#2563EB] hover:underline cursor-pointer"
                >
                  Test vague praise example
                </button>
                <button
                  type="button"
                  onClick={handleCheckExample}
                  disabled={isChecking || !homeText.trim()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 font-medium text-[#1E40AF] bg-[#EFF6FF] hover:bg-[#DBEAFE] disabled:opacity-50 rounded-lg cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{isChecking ? "Checking…" : "Check specificity"}</span>
                </button>
              </div>
            </div>

            {checkFeedback && (
              <div
                className={`p-4 rounded-xl border text-xs space-y-1.5 ${
                  checkFeedback.specific
                    ? "bg-[#ECFDF5] border-[#059669]/25 text-[#065F46]"
                    : "bg-[#FEF3C7] border-[#D97706]/25 text-[#92400E]"
                }`}
              >
                <div className="font-semibold">
                  {checkFeedback.specific
                    ? "Concrete moment — ready to share"
                    : "Let's make this moment a little more specific"}{" "}
                  <span className="font-normal opacity-80">
                    ({checkFeedback.source === "ai" ? "Gemini helper" : "Rule helper"})
                  </span>
                </div>
                {checkFeedback.encouragement && <p>{checkFeedback.encouragement}</p>}
                {checkFeedback.issues.map((issue, i) => (
                  <p key={i}>• {issue}</p>
                ))}
              </div>
            )}

            {checkError && (
              <div role="alert" className="text-xs text-[#991B1B] bg-[#FEF2F2] border border-[#DC2626]/20 rounded-lg px-3.5 py-2.5">
                {checkError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-[#334155]">Strength it shows</span>
                <select
                  value={homeStrength}
                  onChange={(e) => setHomeStrength(e.target.value as StrengthId)}
                  className="w-full h-10 px-3 text-xs bg-[#F8FAFC] border border-[#0F172A]/15 rounded-lg"
                >
                  {REPORTED_STRENGTHS.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-[#334155]">Where</span>
                <select
                  value={homeWhere}
                  onChange={(e) => setHomeWhere(e.target.value)}
                  className="w-full h-10 px-3 text-xs bg-[#F8FAFC] border border-[#0F172A]/15 rounded-lg"
                >
                  <option value="Home">At home</option>
                  <option value="Outdoors">Outdoors / neighbourhood</option>
                  <option value="Family trip">With grandparents / trip</option>
                </select>
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-[#334155]">How often</span>
                <select
                  value={homeOften}
                  onChange={(e) => setHomeOften(e.target.value)}
                  className="w-full h-10 px-3 text-xs bg-[#F8FAFC] border border-[#0F172A]/15 rounded-lg"
                >
                  <option value="Once">First time noticed</option>
                  <option value="A few times">A few times</option>
                  <option value="Often">Often</option>
                </select>
              </label>
            </div>

            <div className="flex items-center justify-between gap-4 pt-2 border-t border-[#0F172A]/8">
              <span className="text-xs text-[#059669] font-medium">
                {savedNotice ?? "Visible only to you and your child's teachers"}
              </span>
              <button
                type="submit"
                disabled={!homeText.trim()}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-40 rounded-lg cursor-pointer"
              >
                <MessageSquarePlus className="w-4 h-4" />
                <span>Share moment</span>
              </button>
            </div>
          </form>

          <aside className="lg:col-span-5 bg-white border border-[#0F172A]/10 rounded-2xl p-6 space-y-4">
            <h3 className="text-base font-semibold text-[#0F172A]">
              Home moments already shared
            </h3>
            {childObs.filter((o) => o.ctx === "home").length === 0 ? (
              <p className="text-sm text-[#64748B]">
                No home moments shared for {student.name} yet. Add one on the left!
              </p>
            ) : (
              <div className="divide-y divide-[#0F172A]/8">
                {childObs
                  .filter((o) => o.ctx === "home")
                  .map((o) => (
                    <div key={o.id} className="py-3 first:pt-0 space-y-1">
                      <div className="text-xs text-[#64748B]">
                        {o.where || "Home"} · {o.often || "Observed"} · {o.date || o.when}
                      </div>
                      <p className="text-sm text-[#334155]">{o.text}</p>
                    </div>
                  ))}
              </div>
            )}
          </aside>
        </div>
      )}

      {/* TAB 3: PARENT CARD & CONSENT */}
      {activeTab === "card" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <section className="lg:col-span-6 bg-white border border-[#0F172A]/10 rounded-2xl p-6 sm:p-8 space-y-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#2563EB]">
                First-name-only Parent Card preview
              </span>
              <span className="text-xs text-[#64748B]">
                {isSharedCard ? "Shared by teacher" : "Preview draft"}
              </span>
            </div>

            <div className="p-6 rounded-xl bg-[#EFF6FF] border border-[#2563EB]/20 space-y-4">
              <div className="font-display text-2xl font-semibold text-[#0F172A]">
                {student.name} · Class {student.classLabel}
              </div>
              <p className="text-sm text-[#334155] leading-relaxed">
                {story.headline}
              </p>
              <div className="text-xs text-[#2563EB] font-medium">
                {REPORTED_STRENGTHS.filter((s) => childObs.some((o) => o.c.includes(s.id)))
                  .slice(0, 3)
                  .map((s) => s.name)
                  .join(" · ")}
              </div>
              <div className="pt-2">
                <StrengthRadarChart
                  observations={childObs}
                  title={`${student.name}'s Strength Web`}
                  subtitle="Hover any corner to explore Class, Play Lab & Home moments"
                  size={210}
                />
              </div>
              <div className="text-xs text-[#64748B] pt-2 border-t border-[#0F172A]/10">
                No surname, no school roll number, no grades — safe to keep or share with family.
              </div>
            </div>
          </section>

          <section className="lg:col-span-6 bg-white border border-[#0F172A]/10 rounded-2xl p-6 sm:p-8 space-y-5">
            <h2 className="font-display text-xl font-semibold text-[#0F172A]">
              Family consent & privacy
            </h2>
            <p className="text-sm text-[#475569] leading-relaxed">
              Under Ankur's privacy rules, parent cards show first name only and are generated exclusively from moments observed by {student.name}'s teachers and family.
            </p>
            <button
              type="button"
              onClick={() =>
                onUpdateSchool(
                  {
                    parentConsent: {
                      ...state.school.parentConsent,
                      [studentId]: !hasConsent,
                    },
                  },
                  `Parent consent ${!hasConsent ? "granted" : "paused"} for ${student.name}`,
                )
              }
              className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg border transition-colors cursor-pointer ${
                hasConsent
                  ? "bg-[#ECFDF5] text-[#047857] border-[#059669]/30"
                  : "bg-white text-[#0F172A] border-[#0F172A]/15 hover:bg-[#F1F5F9]"
              }`}
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>
                {hasConsent
                  ? "Consent active for term card"
                  : "Approve first-name term card"}
              </span>
            </button>

            <WhatsAppSharePanel
              recipientName={`${student.name} (${student.parentName ?? "Family"})`}
              defaultPhone={student.parentPhone ?? ""}
              initialMessage={formatParentCardWhatsAppMessage({
                student,
                schoolName: state.school.schoolName,
                observations: childObs,
                story,
              })}
              onSent={(mode) =>
                onUpdateSchool(
                  {},
                  `Shared ${student.name}'s Parent Card via WhatsApp (${mode})`,
                )
              }
            />
          </section>
        </div>
      )}
    </div>
  );
}
