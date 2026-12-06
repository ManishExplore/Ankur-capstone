import { useCallback, useEffect, useState } from "react";
import { Download, MessageCircle, RefreshCw, Search, ShieldCheck, Sparkles } from "lucide-react";
import { STUDENTS } from "../data/seedData";
import { askAnkurSchool } from "../services/aiClient";
import {
  getInboundWhatsAppMessages,
  getWhatsAppStatus,
  type InboundWhatsAppMessage,
  type WhatsAppStatus,
} from "../services/whatsappClient";
import type { AnkurAppState, Language, SchoolSettings, UserRole } from "../types";
import { computeClassDiscSummary } from "../utils/discEngine";
import {
  buildFairnessVoiceCsv,
  buildMomentsExportCsv,
  buildRosterMetaCsv,
  downloadCsvFile,
} from "../utils/phase1Validity";
import { filterReportedObservations, isChildHpcReady } from "../utils/ruleEngine";
import { FairnessCheckPanel } from "./Phase1ValidityPanels";
import {
  ContextBalanceDonut,
  StackedStrengthBarChart,
  WeeklyPulseSparkline,
} from "./DiscoveryCharts";

export type PrincipalTab = "overview" | "ask" | "settings";

interface PrincipalConsoleProps {
  state: AnkurAppState;
  activeTab: PrincipalTab;
  voiceQuestion?: { seq: number; text: string } | null;
  onTabChange: (tab: PrincipalTab) => void;
  onUpdateSchool: (patch: Partial<SchoolSettings>, auditAction?: string) => void;
  onLogAudit?: (actorRole: UserRole, action: string, detail: string) => void;
}

const PRESET_QUESTIONS = [
  "Which strengths are showing up in Play Lab that appear less often in classroom work?",
  "Which students need at least one more observation across a second context?",
  "How are parent home moments adding to what teachers already see?",
];

export function PrincipalConsole({
  state,
  activeTab,
  voiceQuestion,
  onTabChange,
  onUpdateSchool,
  onLogAudit,
}: PrincipalConsoleProps) {
  const [question, setQuestion] = useState(PRESET_QUESTIONS[0]);
  const [answerData, setAnswerData] = useState<{
    answer: string;
    citations: string[];
    nextStep: string;
    guardrailPassed: boolean;
    source: "ai" | "rules";
  } | null>(null);
  const [askError, setAskError] = useState<string | null>(null);
  const [isAsking, setIsAsking] = useState(false);
  const [waStatus, setWaStatus] = useState<WhatsAppStatus | null>(null);
  const [waInbound, setWaInbound] = useState<InboundWhatsAppMessage[]>([]);
  const [waLoading, setWaLoading] = useState(false);
  const [showFairness, setShowFairness] = useState(false);

  const loadWhatsAppInfo = useCallback(async () => {
    setWaLoading(true);
    try {
      const [status, msgs] = await Promise.all([
        getWhatsAppStatus(),
        getInboundWhatsAppMessages(),
      ]);
      setWaStatus(status);
      setWaInbound(msgs);
    } finally {
      setWaLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab === "settings") {
      loadWhatsAppInfo();
    }
  }, [activeTab, loadWhatsAppInfo]);

  const reportedObservations = filterReportedObservations(state.observations);
  const classCount = reportedObservations.filter((o) => o.ctx === "class").length;
  const playCount = reportedObservations.filter((o) => o.ctx === "play").length;
  const homeCount = reportedObservations.filter((o) => o.ctx === "home").length;
  const hpcReadyCount = STUDENTS.filter((s) => isChildHpcReady(state.observations, s.id)).length;

  const runQuestion = useCallback(
    async (qText: string) => {
      const clean = qText.trim();
      if (!clean) return;
      setIsAsking(true);
      setAskError(null);
      try {
        const res = await askAnkurSchool(
          clean,
          state.observations,
          state.school.aiEnabled,
        );
        setAnswerData(res);
      } catch (err) {
        setAskError(err instanceof Error ? err.message : "Ask Ankur failed.");
      } finally {
        setIsAsking(false);
      }
    },
    [state.observations, state.school.aiEnabled],
  );

  useEffect(() => {
    if (voiceQuestion?.text) {
      setQuestion(voiceQuestion.text);
      runQuestion(voiceQuestion.text);
    }
  }, [voiceQuestion, runQuestion]);

  const handleAsk = async (e: React.FormEvent) => {
    e.preventDefault();
    await runQuestion(question);
  };

  return (
    <div className="space-y-8">
      {/* Clean 4-Metric Principal Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#0F172A]/8 rounded-2xl p-5">
          <div className="text-xs text-[#64748B]">Total Moments (6 Reported)</div>
          <div className="text-2xl font-semibold tabular-nums text-[#0F172A] mt-1">
            {reportedObservations.length}
          </div>
          <div className="text-xs text-[#475569] mt-1">{state.school.classLabel} pilot</div>
        </div>

        <div className="bg-white border border-[#0F172A]/8 rounded-2xl p-5">
          <div className="text-xs text-[#64748B]">Class / Play / Home</div>
          <div className="text-2xl font-semibold tabular-nums text-[#2563EB] mt-1">
            {classCount} / {playCount} / {homeCount}
          </div>
          <div className="text-xs text-[#475569] mt-1">Multi-context evidence</div>
        </div>

        <div className="bg-white border border-[#0F172A]/8 rounded-2xl p-5">
          <div className="text-xs text-[#64748B]">Term Stories Ready</div>
          <div className="text-2xl font-semibold tabular-nums text-[#059669] mt-1">
            {hpcReadyCount} / {STUDENTS.length}
          </div>
          <div className="text-xs text-[#475569] mt-1">NEP 2020 threshold met</div>
        </div>

        <div className="bg-white border border-[#0F172A]/8 rounded-2xl p-5 flex flex-col justify-between">
          <div className="text-xs text-[#64748B]">Discovery Day Release</div>
          <button
            type="button"
            onClick={() =>
              onUpdateSchool(
                { hpcReleased: !state.school.hpcReleased },
                state.school.hpcReleased
                  ? "Paused Discovery Day parent release"
                  : "Approved Discovery Day parent release",
              )
            }
            className={`mt-2 w-full py-2 px-3 text-xs font-medium rounded-xl border transition-colors cursor-pointer ${
              state.school.hpcReleased
                ? "bg-[#ECFDF5] text-[#047857] border-[#059669]/30"
                : "bg-[#F8FAFC] text-[#0F172A] border-[#0F172A]/12 hover:bg-[#F1F5F9]"
            }`}
          >
            {state.school.hpcReleased ? "Released to families" : "Release term stories"}
          </button>
        </div>
      </div>

      {/* TAB 1: SCHOOL OVERVIEW (CHARTS & VISUAL DISCOVERY) */}
      {activeTab === "overview" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <section className="lg:col-span-6 bg-white border border-[#0F172A]/8 rounded-2xl p-6 space-y-6">
              <ContextBalanceDonut
                observations={reportedObservations}
                title="Where Class 6B moments happen"
              />
              <div className="pt-4 border-t border-[#0F172A]/8">
                <WeeklyPulseSparkline observations={reportedObservations} />
              </div>
            </section>

            <section className="lg:col-span-6 bg-white border border-[#0F172A]/8 rounded-2xl p-6 space-y-4">
              <div>
                <h2 className="text-sm font-semibold text-[#0F172A]">
                  Class 6B Play & Work Style Mix (Kid-Friendly DISC)
                </h2>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Non-judgmental natural energy distribution across {STUDENTS.length} students
                </p>
              </div>

              <div className="space-y-3 pt-1">
                {computeClassDiscSummary(reportedObservations, state.picks, STUDENTS).map((item) => (
                  <div key={item.id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#0F172A]">
                        {item.meta.code} · {item.meta.kidTitle}{" "}
                        <span className="font-normal text-[#64748B]">({item.meta.subtitle})</span>
                      </span>
                      <span className="font-mono tabular-nums text-[#334155]">
                        {item.avgPercent}% avg · {item.studentCount} primary
                      </span>
                    </div>
                    <div className="h-2.5 bg-[#F1F5F9] rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${Math.min(100, item.avgPercent * 1.8)}%`,
                          backgroundColor: item.meta.colorHex,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <p className="text-[11px] text-[#64748B] pt-2 border-t border-[#0F172A]/8">
                Used only to help teachers balance Play Lab teams — never to label or sort children.
              </p>
            </section>
          </div>

          <section className="bg-white border border-[#0F172A]/8 rounded-2xl p-6 sm:p-7 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-xl font-semibold text-[#0F172A]">
                  Strength patterns across {state.school.classLabel}
                </h2>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Six Phase 1 reported strengths across Classroom, Play Lab & Home · Zero student rankings
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowFairness((f) => !f)}
                  className="px-3.5 py-2 text-xs font-medium text-[#0F172A] bg-[#F1F5F9] hover:bg-[#E2E8F0] rounded-xl cursor-pointer"
                >
                  {showFairness ? "Hide Fairness Check" : "Fairness Check"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    downloadCsvFile(
                      "ankur-moments-export.csv",
                      buildMomentsExportCsv(state.observations, STUDENTS),
                    );
                    downloadCsvFile("ankur-roster-meta.csv", buildRosterMetaCsv(STUDENTS));
                    downloadCsvFile(
                      "ankur-fairness-voice-summary.csv",
                      buildFairnessVoiceCsv(
                        state.observations,
                        state.picks,
                        STUDENTS,
                        state.voiceChecks,
                      ),
                    );
                    onLogAudit?.("principal", "Research export downloaded", "Principal exported pseudonymous CSV pack");
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#0F172A] bg-[#F8FAFC] border border-[#0F172A]/12 hover:bg-[#EFF6FF] rounded-xl cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-[#2563EB]" />
                  <span>Research Export CSV</span>
                </button>
                <button
                  type="button"
                  onClick={() => onTabChange("ask")}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-xl cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Ask Ankur</span>
                </button>
              </div>
            </div>

            <StackedStrengthBarChart observations={reportedObservations} />
          </section>

          {showFairness && <FairnessCheckPanel state={state} />}
        </div>
      )}

      {/* TAB 2: ASK ANKUR */}
      {activeTab === "ask" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <section className="lg:col-span-8 bg-white border border-[#0F172A]/8 rounded-2xl p-6 sm:p-7 space-y-5">
            <form onSubmit={handleAsk} className="space-y-4">
              <label htmlFor="ask-ankur-input" className="font-display text-xl font-semibold text-[#0F172A] block">
                Ask Ankur about {state.school.classLabel}
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="ask-ankur-input"
                    type="text"
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    placeholder="Ask about Play Lab vs Classroom patterns or missing evidence..."
                    className="w-full h-11 pl-10 pr-3 text-sm bg-[#F8FAFC] border border-[#0F172A]/12 rounded-xl focus:outline-none focus:border-[#2563EB]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={isAsking || !question.trim()}
                  className="inline-flex items-center justify-center gap-2 px-5 h-11 text-sm font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-50 rounded-xl whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>{isAsking ? "Analysing…" : "Ask Ankur"}</span>
                </button>
              </div>
            </form>

            <div className="flex flex-wrap gap-2">
              {PRESET_QUESTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => setQuestion(q)}
                  className="text-left text-xs text-[#334155] bg-[#F1F5F9] hover:bg-[#E2E8F0] px-3 py-1.5 rounded-lg cursor-pointer"
                >
                  {q}
                </button>
              ))}
            </div>

            {askError && (
              <div role="alert" className="text-xs text-[#991B1B] bg-[#FEF2F2] rounded-xl px-4 py-3">
                {askError}
              </div>
            )}

            {answerData && (
              <div className="pt-4 border-t border-[#0F172A]/8 space-y-4">
                <div className="flex items-center justify-between text-xs text-[#64748B]">
                  <span>
                    {answerData.source === "ai" ? "Gemini anonymized synthesis" : "Rule-based synthesis"}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[#059669] font-medium">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>{answerData.guardrailPassed ? "Guardrail passed" : "Check phrasing"}</span>
                  </span>
                </div>
                <p className="text-[15px] leading-relaxed text-[#0F172A]">{answerData.answer}</p>
                {answerData.citations.length > 0 && (
                  <div className="bg-[#F8FAFC] rounded-xl p-4 space-y-1.5">
                    <div className="text-xs font-semibold text-[#334155]">Cited moments</div>
                    {answerData.citations.map((c, idx) => (
                      <p key={idx} className="text-xs text-[#475569]">
                        • {c}
                      </p>
                    ))}
                  </div>
                )}
                {answerData.nextStep && (
                  <div className="text-xs text-[#1E40AF] bg-[#EFF6FF] rounded-xl px-4 py-3">
                    <span className="font-semibold">Next step:</span> {answerData.nextStep}
                  </div>
                )}
              </div>
            )}
          </section>

          <aside className="lg:col-span-4 bg-white border border-[#0F172A]/8 rounded-2xl p-6 space-y-3">
            <h3 className="text-base font-semibold text-[#0F172A]">DPDP & AI Guardrails</h3>
            <ul className="space-y-2.5 text-xs text-[#475569] leading-relaxed">
              <li>• Student names are replaced with codes before sending text to Gemini.</li>
              <li>• Guardrail filters block marks, rankings, and career labels.</li>
              <li>• You can switch AI off in Settings to run strictly on local rules.</li>
            </ul>
          </aside>
        </div>
      )}

      {/* TAB 3: SETTINGS & AUDIT */}
      {activeTab === "settings" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <section className="lg:col-span-6 bg-white border border-[#0F172A]/8 rounded-2xl p-6 space-y-5">
            <h2 className="font-display text-xl font-semibold text-[#0F172A]">
              School configuration
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-[#334155]">School name</span>
                <input
                  type="text"
                  value={state.school.schoolName}
                  onChange={(e) => onUpdateSchool({ schoolName: e.target.value })}
                  className="w-full h-10 px-3 text-sm bg-[#F8FAFC] border border-[#0F172A]/12 rounded-xl focus:outline-none focus:border-[#2563EB]"
                />
              </label>
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-[#334155]">Academic year start</span>
                <input
                  type="text"
                  value={state.school.yearStartMonth}
                  onChange={(e) => onUpdateSchool({ yearStartMonth: e.target.value })}
                  className="w-full h-10 px-3 text-sm bg-[#F8FAFC] border border-[#0F172A]/12 rounded-xl focus:outline-none focus:border-[#2563EB]"
                />
              </label>
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-[#334155]">Regional language</span>
                <select
                  value={state.school.regionalLanguage}
                  onChange={(e) =>
                    onUpdateSchool(
                      { regionalLanguage: e.target.value as Language },
                      "Updated regional language default",
                    )
                  }
                  className="w-full h-10 px-3 text-sm bg-[#F8FAFC] border border-[#0F172A]/12 rounded-xl focus:outline-none focus:border-[#2563EB]"
                >
                  <option value="en">English</option>
                  <option value="hi">Hindi (हिन्दी)</option>
                  <option value="kn">Kannada (ಕನ್ನಡ)</option>
                </select>
              </label>
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-[#334155]">Teacher reminder</span>
                <input
                  type="time"
                  value={state.school.reminderTime}
                  onChange={(e) => onUpdateSchool({ reminderTime: e.target.value })}
                  className="w-full h-10 px-3 text-sm bg-[#F8FAFC] border border-[#0F172A]/12 rounded-xl font-mono focus:outline-none focus:border-[#2563EB]"
                />
              </label>
            </div>

            <div className="p-4 rounded-xl bg-[#F8FAFC] flex items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="text-sm font-semibold text-[#0F172A]">
                  Use AI on this school's data
                </div>
                <p className="text-xs text-[#475569]">
                  Turn off to run strictly on built-in local rules with zero external calls.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  onUpdateSchool(
                    { aiEnabled: !state.school.aiEnabled },
                    "Changed school AI policy",
                  )
                }
                className={`px-3.5 py-2 text-xs font-medium rounded-xl whitespace-nowrap shrink-0 cursor-pointer ${
                  state.school.aiEnabled
                    ? "bg-[#2563EB] text-white"
                    : "bg-white text-[#0F172A] border border-[#0F172A]/15"
                }`}
              >
                {state.school.aiEnabled ? "AI On" : "AI Off (Rules)"}
              </button>
            </div>
          </section>

          <section className="lg:col-span-6 bg-white border border-[#0F172A]/8 rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-xl font-semibold text-[#0F172A]">
              Append-only audit log
            </h2>
            <div className="divide-y divide-[#0F172A]/8 text-sm">
              {state.audit.slice(0, 8).map((item) => (
                <div key={item.id} className="py-2.5 flex items-baseline justify-between gap-4">
                  <div>
                    <span className="font-medium text-[#0F172A]">{item.action}</span>
                    <span className="text-xs text-[#64748B] ml-2">{item.detail}</span>
                  </div>
                  <span className="font-mono text-xs text-[#64748B] tabular-nums shrink-0">
                    {item.ts} · {item.actorRole}
                  </span>
                </div>
              ))}
            </div>
          </section>

          <section className="lg:col-span-12 bg-white border border-[#0F172A]/8 rounded-2xl p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <MessageCircle className="w-5 h-5 text-[#059669]" />
                <div>
                  <h2 className="font-display text-xl font-semibold text-[#0F172A]">
                    WhatsApp integration
                  </h2>
                  <p className="text-xs text-[#64748B]">
                    Share Parent Cards via direct WhatsApp links or automate delivery with Meta WhatsApp Cloud API secrets.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={loadWhatsAppInfo}
                disabled={waLoading}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#0F172A] bg-[#F1F5F9] hover:bg-[#E2E8F0] rounded-xl cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>{waLoading ? "Refreshing…" : "Refresh status"}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
              <div className="p-4 rounded-xl bg-[#F8FAFC] space-y-1">
                <div className="text-xs text-[#64748B]">Delivery mode</div>
                <div className="font-semibold text-[#0F172A]">
                  {waStatus?.cloudApiConfigured
                    ? "Cloud API + wa.me links"
                    : "wa.me direct links active"}
                </div>
                <p className="text-xs text-[#475569]">
                  {waStatus?.cloudApiConfigured
                    ? "Server credentials active for 1-click sends."
                    : "Set WHATSAPP_ACCESS_TOKEN and WHATSAPP_PHONE_NUMBER_ID in server secrets to enable 1-click sends."}
                </p>
              </div>

              <div className="p-4 rounded-xl bg-[#F8FAFC] space-y-1">
                <div className="text-xs text-[#64748B]">Webhook callback path</div>
                <div className="font-mono text-xs font-semibold text-[#0F172A] break-all">
                  {waStatus?.webhookPath ?? "/api/whatsapp/webhook"}
                </div>
                <p className="text-xs text-[#475569]">
                  Verifies Meta subscriptions via WHATSAPP_VERIFY_TOKEN and receives parent replies.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-[#F8FAFC] space-y-1">
                <div className="text-xs text-[#64748B]">Guardrail enforcement</div>
                <div className="font-semibold text-[#059669]">Active on outbound sends</div>
                <p className="text-xs text-[#475569]">
                  Blocks messages containing marks, percentages, rankings, or career labels.
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-semibold text-[#334155]">
                Inbound parent WhatsApp replies ({waInbound.length})
              </div>
              {waInbound.length === 0 ? (
                <p className="text-xs text-[#64748B]">
                  No inbound WhatsApp replies received in this server session yet.
                </p>
              ) : (
                <div className="divide-y divide-[#0F172A]/8 border border-[#0F172A]/8 rounded-xl px-4">
                  {waInbound.map((msg) => (
                    <div key={msg.id} className="py-3 flex items-baseline justify-between gap-4 text-sm">
                      <div>
                        <span className="font-mono text-xs font-semibold text-[#0F172A]">
                          +{msg.from}
                        </span>
                        <span className="text-[#334155] ml-3">{msg.text}</span>
                      </div>
                      <span className="font-mono text-xs text-[#64748B] tabular-nums shrink-0">
                        {msg.receivedAt}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
