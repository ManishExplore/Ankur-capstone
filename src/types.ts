export type StrengthId = "cur" | "per" | "pla" | "dia" | "ide" | "col" | "com" | "ada";

export type ObservationContext = "class" | "play" | "home";

export type ObservationSignal = "can" | "persist" | "choose";

export type UserRole = "teacher" | "student" | "parent" | "principal";

export type Language = "en" | "hi" | "kn";

export type ChildLanguage = "en" | "kn";

export type MissionId = "rescue" | "bridge" | "machine";

export type GuidedChallengeMode = "voice" | "creative" | "performance";

export interface GuidedChallengeAssessment {
  evidence: string;
  reflection?: string;
  strengths: StrengthId[];
  signal: ObservationSignal;
  source: "ai" | "rules";
}

export interface GuidedChallengeClip {
  id: string;
  startSeconds: number;
  durationSeconds: number;
}

export type Gender = "girl" | "boy" | "other";

export type MarksBand = "emerging" | "middle" | "high";

export type ObserverType = "tablet" | "teacher" | "parent";

export interface StrengthDef {
  id: StrengthId;
  name: string;
  shortName: string;
  cue: string;
  childFriendly: string;
  colorHex: string;
}

export interface Student {
  id: string;
  name: string;
  code: string;
  classLabel: string;
  parentName?: string;
  parentPhone?: string;
  homeLanguage: Language;
  gender: Gender;
  marksBand: MarksBand;
  seatNote: string;
}

export interface Observation {
  id: string;
  sid: string;
  c: StrengthId[];
  ctx: ObservationContext;
  text: string;
  sig: ObservationSignal;
  status: "confirmed" | "draft";
  when: string;
  wk: number;
  by?: "teacher" | "parent" | "playlab";
  who?: string;
  where?: string;
  often?: string;
  date?: string;
  ack?: boolean;
  seq: number;
  // Phase 1 raw moment ingredients for offline recalibration
  rulesVersion?: string;
  observerType?: ObserverType;
  isTeam?: boolean;
  isFamiliar?: boolean;
  missionId?: MissionId;
  guidedChallenge?: {
    mode: GuidedChallengeMode;
    source: GuidedChallengeAssessment["source"];
    clip?: GuidedChallengeClip;
    coverage?: { checked: number; captured: number };
  };
}

export interface PlayPick {
  id: string;
  sid: string;
  mid: MissionId;
  type: StrengthId;
  wk: number;
  fam: boolean;
  summary: string;
  seq: number;
  optionKey?: string;
  stepKey?: string;
  isTeam?: boolean;
  rulesVersion?: string;
}

export interface PlayActionEvent {
  tsMs: number;
  offsetSec: number;
  actionType:
    | "session_start"
    | "turn_switch"
    | "plan_choice"
    | "twist_choice"
    | "design_select"
    | "bridge_test"
    | "part_inspect"
    | "stop_or_reset"
    | "session_complete";
  detail: string;
  turnStudentId: string;
}

export interface PlaySessionRecord {
  id: string;
  sid: string;
  mid: MissionId;
  wk: number;
  startedAt: number;
  sharedTablet: boolean;
  language: ChildLanguage;
  events: PlayActionEvent[];
  computedTags: Partial<Record<StrengthId, 0 | 1 | 2>>;
  retestOfSessionId?: string;
}

export interface ChoiceCheckRun {
  id: string;
  mid: MissionId;
  stepKey: string;
  optionKey: string;
  optionLabel: string;
  language: ChildLanguage;
  ts: string;
}

export interface VoiceCheckRecord {
  id: string;
  language: ChildLanguage;
  wer: number;
  wordCount: number;
  deviceType: string;
  ts: string;
}

export interface PlaySession {
  active: boolean;
  code: string;
  missionId: MissionId;
  slot: string;
  joinedIds: string[];
  teams: { name: string; memberIds: string[] }[];
  startedAt: number;
}

export interface SchoolSettings {
  schoolName: string;
  classLabel: string;
  yearStartMonth: string;
  examMonths: string;
  regionalLanguage: Language;
  reminderTime: string;
  aiEnabled: boolean;
  parentCardShared: Record<string, boolean>;
  parentConsent: Record<string, boolean>;
  hpcReleased: boolean;
}

export interface AuditEntry {
  id: string;
  ts: string;
  actorRole: UserRole;
  action: string;
  detail: string;
}

export interface AnkurAppState {
  observations: Observation[];
  picks: PlayPick[];
  playSessions: PlaySessionRecord[];
  choiceCheckRuns: ChoiceCheckRun[];
  voiceChecks: VoiceCheckRecord[];
  translationReviewed: Record<string, boolean>;
  session: PlaySession;
  school: SchoolSettings;
  audit: AuditEntry[];
  storyCache: Record<string, GeneratedStory>;
}

export interface GeneratedStory {
  headline: string;
  paragraphs: string[];
  homePrompt: string;
  citedIds: string[];
  source: "ai" | "rules";
  guardrailPassed: boolean;
  language: Language;
  generatedAt: string;
}
