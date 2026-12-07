import { useState } from "react";
import {
  Award,
  BookOpen,
  ChevronDown,
  ClipboardCheck,
  Compass,
  ExternalLink,
  FileText,
  Gamepad2,
  HelpCircle,
  Home,
  LayoutDashboard,
  LifeBuoy,
  MessageSquareHeart,
  Presentation,
  RotateCcw,
  Settings,
  Sparkles,
  Users,
} from "lucide-react";
import { AnimeBlueprintView } from "./components/AnimeBlueprintView";
import { GuideAndPresenterModal } from "./components/GuidedTourAndPresenter";
import { ParentPortal, type ParentTab } from "./components/ParentPortal";
import { PrincipalConsole, type PrincipalTab } from "./components/PrincipalConsole";
import { RohanStoryView } from "./components/RohanStoryView";
import { RoleHomeBento } from "./components/RoleHomeBento";
import { SproutMark } from "./components/SproutMark";
import { StudentPlayLab, type StudentTab } from "./components/StudentPlayLab";
import { SupportFeedbackDrawer } from "./components/SupportFeedbackDrawer";
import { TeacherWorkspace, type TeacherTab } from "./components/TeacherWorkspace";
import { VoiceCommandBar } from "./components/VoiceCommandBar";
import { useAnkurState } from "./hooks/useAnkurState";
import type { ParsedVoiceCommand } from "./services/voiceClient";
import type { Language, StrengthId, UserRole } from "./types";

const ROLE_LABELS: Record<UserRole, string> = {
  teacher: "Teacher",
  student: "Student",
  principal: "Principal",
  parent: "Parent",
};

export default function App() {
  const {
    state,
    addObservation,
    addPlayPick,
    recordPlaySession,
    markSessionRetest,
    recordChoiceCheckRun,
    addVoiceCheck,
    toggleTranslationReviewed,
    logAuditEvent,
    joinPlaySession,
    updateSession,
    updateSchool,
    cacheStory,
    resetDemo,
  } = useAnkurState();

  const [showStory, setShowStory] = useState<boolean>(false);
  const [showBlueprint, setShowBlueprint] = useState<boolean>(false);
  const [supportOpen, setSupportOpen] = useState<boolean>(false);
  const [supportTab, setSupportTab] = useState<"support" | "feedback">("support");
  const [storyLang, setStoryLang] = useState<Language>("en");
  const [role, setRole] = useState<UserRole>("teacher");
  const [viewMode, setViewMode] = useState<"home" | "workspace">("home");
  const [teacherTab, setTeacherTab] = useState<TeacherTab>("today");
  const [studentTab, setStudentTab] = useState<StudentTab>("missions");
  const [selectedMission, setSelectedMission] = useState<import("./types").MissionId | null>(null);
  const [choiceCheckMode, setChoiceCheckMode] = useState<boolean>(false);
  const [parentTab, setParentTab] = useState<ParentTab>("story");
  const [principalTab, setPrincipalTab] = useState<PrincipalTab>("overview");
  const [menuOpen, setMenuOpen] = useState<boolean>(false);
  const [modalMode, setModalMode] = useState<"tour" | "presenter" | null>(null);
  const [voiceFocusStudent, setVoiceFocusStudent] = useState<{ seq: number; studentId: string } | null>(null);
  const [voiceParentTarget, setVoiceParentTarget] = useState<{
    seq: number;
    studentId?: string;
    language?: Language;
  } | null>(null);
  const [voiceQuestion, setVoiceQuestion] = useState<{ seq: number; text: string } | null>(null);

  const handleSelectRole = (nextRole: UserRole) => {
    setRole(nextRole);
    setViewMode("home");
    setSelectedMission(null);
    setChoiceCheckMode(false);
    setShowStory(false);
    setShowBlueprint(false);
    setMenuOpen(false);
  };

  const handleNavigate = (targetRole: UserRole, tab: string) => {
    setRole(targetRole);
    setShowStory(false);
    setShowBlueprint(false);
    setMenuOpen(false);
    if (tab === "home") {
      setViewMode("home");
      return;
    }
    setViewMode("workspace");
    if (targetRole === "teacher") setTeacherTab(tab as TeacherTab);
    if (targetRole === "student") {
      setSelectedMission(null);
      setStudentTab(tab as StudentTab);
    }
    if (targetRole === "parent") setParentTab(tab as ParentTab);
    if (targetRole === "principal") setPrincipalTab(tab as PrincipalTab);
  };

  const handleExecuteVoiceCommand = (cmd: ParsedVoiceCommand) => {
    const seq = Date.now();
    if (cmd.action === "open_story") {
      setRole("parent");
      setViewMode("workspace");
      setParentTab("story");
      setVoiceParentTarget({
        seq,
        studentId: cmd.studentId || "mee",
        language: cmd.language,
      });
      return;
    }

    if (cmd.action === "log_observation" && cmd.studentId && cmd.observationText) {
      const validStrengths: StrengthId[] = (cmd.strengthIds ?? []).filter((s): s is StrengthId =>
        ["cur", "per", "pla", "dia", "ide", "col", "com", "ada"].includes(s),
      );
      addObservation(
        {
          sid: cmd.studentId,
          c: validStrengths.length ? validStrengths.slice(0, 2) : ["cur"],
          ctx: cmd.ctx || "class",
          text: cmd.observationText,
          sig: cmd.sig || "can",
          status: "confirmed",
          when: "Today · Voice command",
          wk: 7,
          by: "teacher",
        },
        "teacher",
      );
      setRole("teacher");
      setViewMode("workspace");
      setTeacherTab("class");
      setVoiceFocusStudent({ seq, studentId: cmd.studentId });
      return;
    }

    if (cmd.action === "ask_ankur" && cmd.question) {
      setRole("principal");
      setViewMode("workspace");
      setPrincipalTab("ask");
      setVoiceQuestion({ seq, text: cmd.question });
      return;
    }

    if (cmd.action === "navigate" && cmd.role) {
      const targetTab = cmd.tab || "home";
      handleNavigate(cmd.role, targetTab);
      if (cmd.role === "teacher" && cmd.studentId) {
        setViewMode("workspace");
        setTeacherTab("class");
        setVoiceFocusStudent({ seq, studentId: cmd.studentId });
      }
    }
  };

  if (showStory) {
    return (
      <RohanStoryView
        language={storyLang}
        onLanguageChange={setStoryLang}
        onSelectRole={handleSelectRole}
        onDismiss={() => setShowStory(false)}
      />
    );
  }

  const navItems =
    role === "teacher"
      ? [
          { id: "home", label: "Home", icon: Home, active: viewMode === "home", onClick: () => setViewMode("home") },
          { id: "today", label: "Noticing", icon: ClipboardCheck, active: viewMode === "workspace" && teacherTab === "today", onClick: () => { setViewMode("workspace"); setTeacherTab("today"); } },
          { id: "class", label: "Class 6B", icon: Users, active: viewMode === "workspace" && teacherTab === "class", onClick: () => { setViewMode("workspace"); setTeacherTab("class"); } },
          { id: "playlab", label: "Play Lab", icon: Gamepad2, active: viewMode === "workspace" && teacherTab === "playlab", onClick: () => { setViewMode("workspace"); setTeacherTab("playlab"); } },
          { id: "more", label: "Reports", icon: Award, active: viewMode === "workspace" && teacherTab === "more", onClick: () => { setViewMode("workspace"); setTeacherTab("more"); } },
        ]
      : role === "student"
      ? [
          { id: "home", label: "Home", icon: Home, active: viewMode === "home", onClick: () => setViewMode("home") },
          { id: "missions", label: "Missions", icon: Gamepad2, active: viewMode === "workspace" && studentTab === "missions", onClick: () => { setSelectedMission(null); setViewMode("workspace"); setStudentTab("missions"); } },
          { id: "sprouts", label: "My Sprouts", icon: Compass, active: viewMode === "workspace" && studentTab === "sprouts", onClick: () => { setViewMode("workspace"); setStudentTab("sprouts"); } },
        ]
      : role === "principal"
      ? [
          { id: "home", label: "Home", icon: Home, active: viewMode === "home", onClick: () => setViewMode("home") },
          { id: "overview", label: "Reports", icon: LayoutDashboard, active: viewMode === "workspace" && principalTab === "overview", onClick: () => { setViewMode("workspace"); setPrincipalTab("overview"); } },
          { id: "ask", label: "Ask Ankur", icon: Sparkles, active: viewMode === "workspace" && principalTab === "ask", onClick: () => { setViewMode("workspace"); setPrincipalTab("ask"); } },
          { id: "settings", label: "Settings", icon: Settings, active: viewMode === "workspace" && principalTab === "settings", onClick: () => { setViewMode("workspace"); setPrincipalTab("settings"); } },
        ]
      : [
          { id: "home", label: "Home", icon: Home, active: viewMode === "home", onClick: () => setViewMode("home") },
          { id: "story", label: "Term Story", icon: FileText, active: viewMode === "workspace" && parentTab === "story", onClick: () => { setViewMode("workspace"); setParentTab("story"); } },
          { id: "homeMoment", label: "Home Moment", icon: MessageSquareHeart, active: viewMode === "workspace" && parentTab === "home", onClick: () => { setViewMode("workspace"); setParentTab("home"); } },
          { id: "card", label: "Parent Card", icon: Award, active: viewMode === "workspace" && parentTab === "card", onClick: () => { setViewMode("workspace"); setParentTab("card"); } },
        ];

  return (
    <div className="min-h-screen bg-[#F7F9FC] text-[#0F172A] flex flex-col">
      {/* Sleek Horizontal Top Bar (3-Zone Contract) */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-xs border-b border-[#0F172A]/8">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => {
              setShowBlueprint(false);
              setViewMode("home");
            }}
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <SproutMark size={28} />
            <span className="font-display text-xl font-semibold tracking-tight text-[#0F172A]">
              Ankur
            </span>
          </button>

          {/* Zone 2: 3–5 Clean Single-Line Role Nav Links */}
          <nav className="hidden md:flex items-center gap-6">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setShowBlueprint(false);
                    item.onClick();
                  }}
                  className={`inline-flex items-center gap-1.5 py-1.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    !showBlueprint && item.active
                      ? "text-[#2563EB] border-[#2563EB]"
                      : "text-[#475569] border-transparent hover:text-[#0F172A]"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Voice Command + Portal Switcher */}
          <div className="flex items-center gap-2 shrink-0">
            <VoiceCommandBar onExecuteCommand={handleExecuteVoiceCommand} />
            <div className="relative shrink-0">
              <button
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-[#0F172A] bg-[#F1F5F9] hover:bg-[#E2E8F0] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>{ROLE_LABELS[role]} Portal</span>
                <ChevronDown className="w-3.5 h-3.5 text-[#64748B]" />
              </button>

            {menuOpen && (
              <div className="absolute right-0 mt-2 w-60 bg-white border border-[#0F172A]/10 rounded-2xl shadow-lg py-2 z-40">
                <div className="px-3.5 py-1.5 text-[11px] font-medium text-[#64748B]">
                  Switch Dashboard
                </div>
                {(["teacher", "student", "principal", "parent"] as UserRole[]).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => handleSelectRole(r)}
                    className={`w-full text-left px-3.5 py-2 text-xs hover:bg-[#F1F5F9] cursor-pointer ${
                      role === r ? "font-semibold text-[#2563EB]" : "text-[#0F172A]"
                    }`}
                  >
                    {ROLE_LABELS[r]} Dashboard
                  </button>
                ))}

                <div className="md:hidden border-t border-[#0F172A]/8 mt-1 pt-1">
                  <div className="px-3.5 py-1 text-[11px] font-medium text-[#64748B]">
                    Sections
                  </div>
                  {navItems.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        item.onClick();
                        setMenuOpen(false);
                      }}
                      className="w-full text-left px-3.5 py-1.5 text-xs text-[#0F172A] hover:bg-[#F1F5F9] cursor-pointer"
                    >
                      {item.label}
                    </button>
                  ))}
                </div>

                <div className="border-t border-[#0F172A]/8 mt-1 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      setShowBlueprint(true);
                    }}
                    className="w-full text-left px-3.5 py-2 text-xs text-[#1E40AF] font-medium hover:bg-[#EFF6FF] flex items-center gap-2 cursor-pointer"
                  >
                    <Compass className="w-3.5 h-3.5 text-[#2563EB]" />
                    <span>Purpose &amp; Anime Blueprint</span>
                  </button>
                  <a
                    href="/ankur-blueprint.html"
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => setMenuOpen(false)}
                    className="w-full text-left px-3.5 py-2 text-xs text-[#0F172A] hover:bg-[#F1F5F9] flex items-center gap-2"
                  >
                    <ExternalLink className="w-3.5 h-3.5 text-[#64748B]" />
                    <span>Open Blueprint HTML</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      setSupportTab("support");
                      setSupportOpen(true);
                    }}
                    className="w-full text-left px-3.5 py-2 text-xs text-[#0F172A] hover:bg-[#F1F5F9] flex items-center gap-2 cursor-pointer"
                  >
                    <LifeBuoy className="w-3.5 h-3.5 text-[#059669]" />
                    <span>Support &amp; Feedback Agent</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      setShowStory(true);
                    }}
                    className="w-full text-left px-3.5 py-2 text-xs text-[#0F172A] hover:bg-[#F1F5F9] flex items-center gap-2 cursor-pointer"
                  >
                    <BookOpen className="w-3.5 h-3.5 text-[#64748B]" />
                    <span>Rohan's 90s Story</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      setModalMode("tour");
                    }}
                    className="w-full text-left px-3.5 py-2 text-xs text-[#0F172A] hover:bg-[#F1F5F9] flex items-center gap-2 cursor-pointer"
                  >
                    <HelpCircle className="w-3.5 h-3.5 text-[#64748B]" />
                    <span>Guided Tour</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      setModalMode("presenter");
                    }}
                    className="w-full text-left px-3.5 py-2 text-xs text-[#0F172A] hover:bg-[#F1F5F9] flex items-center gap-2 cursor-pointer"
                  >
                    <Presentation className="w-3.5 h-3.5 text-[#64748B]" />
                    <span>Presenter Mode</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      resetDemo();
                      setMenuOpen(false);
                    }}
                    className="w-full text-left px-3.5 py-2 text-xs text-[#DC2626] hover:bg-[#FEF2F2] flex items-center gap-2 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset Pilot Data</span>
                  </button>
                </div>
              </div>
            )}
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-6xl w-full mx-auto px-6 py-8 flex-1 pb-20">
        {showBlueprint ? (
          <AnimeBlueprintView
            onBack={() => setShowBlueprint(false)}
            onNavigateRole={handleNavigate}
          />
        ) : viewMode === "home" ? (
          <RoleHomeBento
            role={role}
            state={state}
            onNavigateTab={(tab) => handleNavigate(role, tab)}
            onSwitchRole={handleSelectRole}
            onLaunchMission={(mid) => {
              setRole("student");
              setSelectedMission(mid);
              setStudentTab("missions");
              setViewMode("workspace");
            }}
            onOpenStory={() => setShowStory(true)}
            onOpenBlueprint={() => setShowBlueprint(true)}
          />
        ) : (
          <>
            {role === "teacher" && (
              <TeacherWorkspace
                state={state}
                activeTab={teacherTab}
                voiceFocusStudent={voiceFocusStudent}
                onTabChange={setTeacherTab}
                onAddObservation={(obs) => addObservation(obs, "teacher")}
                onUpdateSession={updateSession}
                onUpdateSchool={(patch, action) => updateSchool(patch, "teacher", action)}
                onOpenStudentSimulator={() => {
                  setChoiceCheckMode(false);
                  handleNavigate("student", "missions");
                }}
                onLaunchChoiceCheck={() => {
                  setChoiceCheckMode(true);
                  setRole("student");
                  setViewMode("workspace");
                  setStudentTab("missions");
                  setSelectedMission("rescue");
                }}
                onMarkSessionRetest={markSessionRetest}
                onAddVoiceCheck={addVoiceCheck}
                onToggleTranslationReviewed={toggleTranslationReviewed}
                onLogAudit={logAuditEvent}
              />
            )}

            {role === "student" && (
              <StudentPlayLab
                key={`${selectedMission ?? "list"}-${choiceCheckMode ? "cc" : "play"}`}
                state={state}
                activeTab={studentTab}
                initialMission={selectedMission}
                choiceCheckMode={choiceCheckMode}
                onExitChoiceCheck={() => {
                  setChoiceCheckMode(false);
                  setSelectedMission(null);
                  setRole("teacher");
                  setViewMode("workspace");
                  setTeacherTab("class");
                }}
                onTabChange={setStudentTab}
                onJoinSession={joinPlaySession}
                onRecordPick={addPlayPick}
                onRecordPlaySession={recordPlaySession}
                onRecordChoiceCheckRun={recordChoiceCheckRun}
                onSaveGuidedObservation={(observation) => addObservation(observation, "student")}
              />
            )}

            {role === "parent" && (
              <ParentPortal
                state={state}
                activeTab={parentTab}
                voiceTarget={voiceParentTarget}
                onTabChange={setParentTab}
                onAddObservation={(obs) => addObservation(obs, "parent")}
                onUpdateSchool={(patch, action) => updateSchool(patch, "parent", action)}
                onCacheStory={cacheStory}
              />
            )}

            {role === "principal" && (
              <PrincipalConsole
                state={state}
                activeTab={principalTab}
                voiceQuestion={voiceQuestion}
                onTabChange={setPrincipalTab}
                onUpdateSchool={(patch, action) => updateSchool(patch, "principal", action)}
                onLogAudit={logAuditEvent}
              />
            )}
          </>
        )}
      </main>

      <GuideAndPresenterModal
        mode={modalMode}
        onClose={() => setModalMode(null)}
        onNavigate={handleNavigate}
        onResetDemo={resetDemo}
      />

      <SupportFeedbackDrawer
        role={role}
        isOpen={supportOpen}
        initialTab={supportTab}
        onOpen={(nextTab) => {
          if (nextTab) setSupportTab(nextTab);
          setSupportOpen(true);
        }}
        onClose={() => setSupportOpen(false)}
      />
    </div>
  );
}
