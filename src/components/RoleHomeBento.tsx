import { ArrowRight, Calendar, Compass, Play, ShieldCheck, Sparkles, Sprout } from "lucide-react";
import { MISSIONS, REPORTED_STRENGTHS, STRENGTH_BY_ID, STUDENTS } from "../data/seedData";
import type { AnkurAppState, MissionId, UserRole } from "../types";
import { filterReportedObservations, isChildHpcReady, ruleBasedGenerateStory } from "../utils/ruleEngine";
import { WeeklyPulseSparkline } from "./DiscoveryCharts";
import { ResilientImage } from "./SproutMark";

interface RoleHomeBentoProps {
  role: UserRole;
  state: AnkurAppState;
  onNavigateTab: (tab: string) => void;
  onSwitchRole: (role: UserRole) => void;
  onLaunchMission?: (missionId: MissionId) => void;
  onOpenStory: () => void;
  onOpenBlueprint: () => void;
}

export function RoleHomeBento({
  role,
  state,
  onNavigateTab,
  onSwitchRole,
  onLaunchMission,
  onOpenStory,
  onOpenBlueprint,
}: RoleHomeBentoProps) {
  const reportedObs = filterReportedObservations(state.observations);
  const visibleObs = role === "teacher" ? state.observations : reportedObs;
  const totalObs = visibleObs.length;
  const playObs = visibleObs.filter((o) => o.ctx === "play").length;
  const homeObs = visibleObs.filter((o) => o.ctx === "home").length;
  const hpcReady = STUDENTS.filter((s) => isChildHpcReady(state.observations, s.id)).length;

  const meera = STUDENTS[1];
  const meeraObs = reportedObs.filter((o) => o.sid === meera.id);
  const meeraStrengths = REPORTED_STRENGTHS.filter((s) => meeraObs.some((o) => o.c.includes(s.id)));
  const meeraStory = ruleBasedGenerateStory(meera.name, "en", meeraObs);

  const heroCopy =
    role === "teacher"
      ? {
          greeting: "Good morning, Ritu — Class 6B is thriving!",
          sub: `${totalObs} real moments captured across Classroom, Play Lab, and Home. Open any child in Class 6B to read their live Term Story.`,
          highlight: `${hpcReady} of ${STUDENTS.length} Holistic Progress Cards already have multi-context evidence.`,
          cta: "Log 1-Minute Moment",
          ctaTab: "today",
          image: "/src/assets/images/story_rohan_discovery_1795627617497.jpg",
          imageAlt: "Class 6B students collaborating around a Play Lab table",
        }
      : role === "student"
      ? {
          greeting: `Great Curiosity, ${meera.name}! Ready for Play Lab?`,
          sub: "Explore hands-on missions at your own pace — inspect maps, build bamboo bridges, and solve mechanical puzzles.",
          highlight: "No marks, no timers, no rankings — every choice helps show how you think.",
          cta: "Start Play Mission",
          ctaTab: "missions",
          image: "/src/assets/images/mission_monsoon_rescue_1795627617815.jpg",
          imageAlt: "Monsoon Rescue valley map illustration",
        }
      : role === "principal"
      ? {
          greeting: `${state.school.schoolName} — Term Discovery`,
          sub: `All ${STUDENTS.length} Class 6B students have active observations across ${playObs} Play Lab and ${homeObs} Home moments.`,
          highlight: `AI privacy mode: ${
            state.school.aiEnabled ? "Gemini active with student names redacted" : "Offline rule-based mode"
          }.`,
          cta: "Ask Ankur",
          ctaTab: "ask",
          image: "/src/assets/images/story_rohan_discovery_1795627617497.jpg",
          imageAlt: "Students in sunlit courtyard Play Lab",
        }
      : {
          greeting: meeraStory.headline,
          sub: meeraStory.paragraphs[0],
          highlight: `${meeraObs.length} specific moments across Class, Play Lab & Home — available in English, हिन्दी & ಕನ್ನಡ.`,
          cta: "Read Full Term Story",
          ctaTab: "story",
          image: "/src/assets/images/mission_bridge_builder_1795627617562.jpg",
          imageAlt: "Bamboo truss bridge illustration",
        };

  return (
    <div className="space-y-6">
      {/* Row 1: Asymmetric 8 + 4 Hero & Spotlight Strip */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Hero Card (8 cols) */}
        <section className="lg:col-span-8 bg-white border border-[#0F172A]/8 rounded-2xl overflow-hidden grid grid-cols-1 md:grid-cols-12 items-stretch">
          <div className="md:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-5">
            <div className="space-y-3">
              <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#0F172A] leading-tight text-balance">
                {heroCopy.greeting}
              </h1>
              <p className="text-sm sm:text-[15px] text-[#475569] leading-relaxed">
                {heroCopy.sub}
              </p>
              <div className="flex items-start gap-2 pt-1 text-xs font-medium text-[#059669]">
                <Sprout className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{heroCopy.highlight}</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => onNavigateTab(heroCopy.ctaTab)}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>{heroCopy.cta}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onOpenStory}
                className="px-4 py-2.5 text-xs font-medium text-[#334155] bg-[#F1F5F9] hover:bg-[#E2E8F0] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Watch 90s Story
              </button>
              <button
                type="button"
                onClick={onOpenBlueprint}
                className="px-4 py-2.5 text-xs font-medium text-[#1E40AF] bg-[#EFF6FF] hover:bg-[#DBEAFE] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Purpose & Anime Blueprint
              </button>
            </div>
          </div>

          <div className="md:col-span-5 bg-[#E2E8F0] min-h-[220px]">
            <ResilientImage
              src={heroCopy.image}
              alt={heroCopy.imageAlt}
              title={heroCopy.greeting}
              className="w-full h-full object-cover"
            />
          </div>
        </section>

        {/* Right Spotlight Card (4 cols — Midnight Navy with Sky & Sunlight Amber accents) */}
        <section className="lg:col-span-4 bg-[#0F1F3D] text-white rounded-2xl p-6 sm:p-7 flex flex-col justify-between gap-5">
          {role === "teacher" && (
            <>
              <div className="space-y-2">
                <div className="text-xs font-medium text-[#38BDF8]">
                  Live Play Lab Session
                </div>
                <h2 className="font-display text-2xl font-semibold text-white">
                  Class Code: <span className="font-mono text-[#FBBF24]">{state.session.code}</span>
                </h2>
                <p className="text-xs text-[#CBD5E1] leading-relaxed">
                  {state.session.joinedIds.length} of {STUDENTS.length} student tablets are connected to{" "}
                  {MISSIONS.find((m) => m.id === state.session.missionId)?.title}.
                </p>
              </div>
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => onNavigateTab("playlab")}
                  className="w-full py-2.5 px-4 text-xs font-semibold text-[#0F172A] bg-[#FBBF24] hover:bg-[#F59E0B] rounded-xl transition-colors cursor-pointer"
                >
                  Manage Live Session
                </button>
                <button
                  type="button"
                  onClick={() => onSwitchRole("student")}
                  className="w-full py-2 px-4 text-xs font-medium text-[#E2E8F0] hover:text-white border border-white/20 hover:bg-white/10 rounded-xl transition-colors cursor-pointer"
                >
                  Preview Student Tablet
                </button>
              </div>
            </>
          )}

          {role === "student" && (
            <>
              <div className="space-y-2">
                <div className="text-xs font-medium text-[#38BDF8]">
                  Teacher's Active Room
                </div>
                <h2 className="font-display text-2xl font-semibold text-white">
                  Code: <span className="font-mono text-[#FBBF24]">{state.session.code}</span>
                </h2>
                <p className="text-xs text-[#CBD5E1] leading-relaxed">
                  Your class is exploring{" "}
                  <span className="font-semibold text-white">
                    {MISSIONS.find((m) => m.id === state.session.missionId)?.title}
                  </span>{" "}
                  together right now.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (onLaunchMission) {
                    onLaunchMission(state.session.missionId);
                  } else {
                    onNavigateTab("missions");
                  }
                }}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-xs font-semibold text-[#0F172A] bg-[#FBBF24] hover:bg-[#F59E0B] rounded-xl transition-colors cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" />
                <span>Jump into Active Mission</span>
              </button>
            </>
          )}

          {role === "principal" && (
            <>
              <div className="space-y-2">
                <div className="text-xs font-medium text-[#38BDF8]">
                  DPDP Privacy & AI Guard
                </div>
                <h2 className="font-display text-2xl font-semibold text-white">
                  {state.school.aiEnabled ? "AI On (Redacted)" : "Rule-Based Mode"}
                </h2>
                <p className="text-xs text-[#CBD5E1] leading-relaxed">
                  Student names are stripped before AI calls. Zero ranking or career predictions allowed.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab("settings")}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-xs font-semibold text-[#0F172A] bg-[#FBBF24] hover:bg-[#F59E0B] rounded-xl transition-colors cursor-pointer"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Review AI & Audit Log</span>
              </button>
            </>
          )}

          {role === "parent" && (
            <>
              <div className="space-y-2">
                <div className="text-xs font-medium text-[#38BDF8]">
                  Home + School Bridge
                </div>
                <h2 className="font-display text-2xl font-semibold text-white">
                  Share a Home Moment
                </h2>
                <p className="text-xs text-[#CBD5E1] leading-relaxed">
                  Tell {meera.name}'s teacher something curious or persistent you noticed at home this week.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab("home")}
                className="w-full py-2.5 px-4 text-xs font-semibold text-[#0F172A] bg-[#FBBF24] hover:bg-[#F59E0B] rounded-xl transition-colors cursor-pointer"
              >
                Add Home Moment
              </button>
            </>
          )}
        </section>
      </div>

      {/* Row 2: Clean 3-Column Bento Grid (Schedule · Strengths/Progress · Action Queue) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
        {/* Card 1: Upcoming Sessions / Schedule */}
        <section className="bg-white border border-[#0F172A]/8 rounded-2xl p-6 flex flex-col justify-between gap-4">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#0F172A]">Upcoming Sessions</h2>
              <Calendar className="w-4 h-4 text-[#2563EB]" />
            </div>

            <div className="divide-y divide-[#0F172A]/8">
              <div className="py-3 first:pt-0 flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs text-[#64748B]">Saturday · 10:30 AM</div>
                  <div className="text-sm font-semibold text-[#0F172A] mt-0.5">
                    Play Lab: Monsoon Rescue
                  </div>
                  <div className="text-xs text-[#2563EB] mt-0.5">Class 6B · Code {state.session.code}</div>
                </div>
                <span className="text-xs font-mono text-[#D97706] font-medium tabular-nums shrink-0">
                  2 days
                </span>
              </div>

              <div className="py-3 last:pb-0 flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs text-[#64748B]">Next Friday · 02:00 PM</div>
                  <div className="text-sm font-semibold text-[#0F172A] mt-0.5">
                    Discovery Day Story Review
                  </div>
                  <div className="text-xs text-[#64748B] mt-0.5">
                    {hpcReady} / {STUDENTS.length} stories ready
                  </div>
                </div>
                <span className="text-xs font-mono text-[#64748B] tabular-nums shrink-0">
                  8 days
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigateTab(role === "student" ? "missions" : role === "teacher" ? "playlab" : "overview")}
            className="w-full py-2 text-xs font-medium text-[#2563EB] bg-[#EFF6FF] hover:bg-[#DBEAFE] rounded-xl transition-colors cursor-pointer"
          >
            View Play Lab Schedule
          </button>
        </section>

        {/* Card 2: Discovery Summary / Sprouts */}
        <section className="bg-white border border-[#0F172A]/8 rounded-2xl p-6 flex flex-col justify-between gap-4">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#0F172A]">
                {role === "student" ? "My Discovery Sprouts" : "Discovery Snapshot"}
              </h2>
              <Compass className="w-4 h-4 text-[#059669]" />
            </div>

            <div className="grid grid-cols-2 gap-4 py-2 border-y border-[#0F172A]/8">
              <div>
                <div className="text-2xl font-semibold tabular-nums text-[#0F172A]">
                  {role === "student" ? meeraObs.length : totalObs}
                </div>
                <div className="text-xs text-[#64748B] mt-0.5">
                  {role === "student" ? "Moments noticed" : "Class 6B moments"}
                </div>
              </div>
              <div>
                <div className="text-2xl font-semibold tabular-nums text-[#059669]">
                  {role === "student" ? meeraStrengths.length : hpcReady}
                </div>
                <div className="text-xs text-[#64748B] mt-0.5">
                  {role === "student" ? "Strengths growing" : "Cards ready"}
                </div>
              </div>
            </div>

            <div className="pt-1">
              <WeeklyPulseSparkline observations={role === "student" ? meeraObs : state.observations} />
            </div>

            <div className="space-y-1">
              <div className="text-xs font-medium text-[#64748B]">Top observed strengths</div>
              <div className="text-sm font-medium text-[#0F172A]">
                {(role === "student" ? meeraStrengths : REPORTED_STRENGTHS.slice(0, 3))
                  .slice(0, 3)
                  .map((s) => s.shortName)
                  .join(" · ")}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              onNavigateTab(
                role === "student"
                  ? "sprouts"
                  : role === "teacher"
                  ? "class"
                  : role === "parent"
                  ? "card"
                  : "overview",
              )
            }
            className="w-full py-2 text-xs font-medium text-[#0F172A] bg-[#F1F5F9] hover:bg-[#E2E8F0] rounded-xl transition-colors cursor-pointer"
          >
            {role === "student" ? "View All My Sprouts" : "View Full Matrix"}
          </button>
        </section>

        {/* Card 3: Action Queue */}
        <section className="bg-white border border-[#0F172A]/8 rounded-2xl p-6 flex flex-col justify-between gap-4">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#0F172A]">
                {role === "student"
                  ? "Play Lab Missions"
                  : role === "teacher"
                  ? "Next Teacher Actions"
                  : role === "principal"
                  ? "Leadership Checks"
                  : "Family Actions"}
              </h2>
              <Sparkles className="w-4 h-4 text-[#D97706]" />
            </div>

            <div className="divide-y divide-[#0F172A]/8">
              {role === "student" &&
                MISSIONS.slice(0, 2).map((m, idx) => (
                  <div key={m.id} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-6 h-6 rounded-full text-xs font-semibold flex items-center justify-center shrink-0 tabular-nums ${
                          idx === 0 ? "bg-[#EFF6FF] text-[#2563EB]" : "bg-[#FEF3C7] text-[#B45309]"
                        }`}
                      >
                        {idx + 1}
                      </span>
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-[#0F172A] truncate">{m.title}</div>
                        <div className="text-xs text-[#64748B]">{m.duration}</div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onLaunchMission ? onLaunchMission(m.id) : onNavigateTab("missions")
                      }
                      className="px-3.5 py-1.5 text-xs font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Start
                    </button>
                  </div>
                ))}

              {role === "teacher" && (
                <>
                  <div className="py-3 first:pt-0 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-6 h-6 rounded-full bg-[#EFF6FF] text-[#2563EB] text-xs font-semibold flex items-center justify-center shrink-0">
                        1
                      </span>
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-[#0F172A] truncate">
                          End-of-period Multi-Child Recall
                        </div>
                        <div className="text-xs text-[#64748B]">Split one note into student cards</div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onNavigateTab("more")}
                      className="px-3.5 py-1.5 text-xs font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Open
                    </button>
                  </div>
                  <div className="py-3 last:pb-0 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-6 h-6 rounded-full bg-[#FEF3C7] text-[#B45309] text-xs font-semibold flex items-center justify-center shrink-0">
                        2
                      </span>
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-[#0F172A] truncate">
                          Review Class 6B Matrix
                        </div>
                        <div className="text-xs text-[#64748B]">
                          Latest: {STRENGTH_BY_ID[state.observations[0]?.c[0] ?? "cur"]?.shortName}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onNavigateTab("class")}
                      className="px-3.5 py-1.5 text-xs font-medium text-[#0F172A] bg-[#F1F5F9] hover:bg-[#E2E8F0] rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      View
                    </button>
                  </div>
                </>
              )}

              {role === "principal" && (
                <>
                  <div className="py-3 first:pt-0 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-6 h-6 rounded-full bg-[#EFF6FF] text-[#2563EB] text-xs font-semibold flex items-center justify-center shrink-0">
                        1
                      </span>
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-[#0F172A] truncate">
                          Compare Play Lab vs Classroom
                        </div>
                        <div className="text-xs text-[#64748B]">Ask Ankur over anonymized notes</div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onNavigateTab("ask")}
                      className="px-3.5 py-1.5 text-xs font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Ask
                    </button>
                  </div>
                  <div className="py-3 last:pb-0 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-6 h-6 rounded-full bg-[#FEF3C7] text-[#B45309] text-xs font-semibold flex items-center justify-center shrink-0">
                        2
                      </span>
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-[#0F172A] truncate">
                          Check AI & Audit Log
                        </div>
                        <div className="text-xs text-[#64748B]">{state.audit.length} logged actions</div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onNavigateTab("settings")}
                      className="px-3.5 py-1.5 text-xs font-medium text-[#0F172A] bg-[#F1F5F9] hover:bg-[#E2E8F0] rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Open
                    </button>
                  </div>
                </>
              )}

              {role === "parent" && (
                <>
                  <div className="py-3 first:pt-0 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-6 h-6 rounded-full bg-[#EFF6FF] text-[#2563EB] text-xs font-semibold flex items-center justify-center shrink-0">
                        1
                      </span>
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-[#0F172A] truncate">
                          Read {meera.name}'s Term Story
                        </div>
                        <div className="text-xs text-[#64748B]">English · हिन्दी · ಕನ್ನಡ</div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onNavigateTab("story")}
                      className="px-3.5 py-1.5 text-xs font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Read
                    </button>
                  </div>
                  <div className="py-3 last:pb-0 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-6 h-6 rounded-full bg-[#FEF3C7] text-[#B45309] text-xs font-semibold flex items-center justify-center shrink-0">
                        2
                      </span>
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-[#0F172A] truncate">
                          Add a Home Moment
                        </div>
                        <div className="text-xs text-[#64748B]">Includes Specificity Helper</div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onNavigateTab("home")}
                      className="px-3.5 py-1.5 text-xs font-medium text-[#0F172A] bg-[#F1F5F9] hover:bg-[#E2E8F0] rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Add
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              onNavigateTab(
                role === "student"
                  ? "missions"
                  : role === "teacher"
                  ? "today"
                  : role === "principal"
                  ? "ask"
                  : "story",
              )
            }
            className="w-full py-2 text-xs font-medium text-[#0F172A] bg-[#F1F5F9] hover:bg-[#E2E8F0] rounded-xl transition-colors cursor-pointer"
          >
            {role === "student" ? "Open All Missions" : "Open Workspace"}
          </button>
        </section>
      </div>
    </div>
  );
}
