import type {
  AnkurAppState,
  Language,
  MissionId,
  Observation,
  PlayPick,
  PlaySessionRecord,
  StrengthDef,
  StrengthId,
  Student,
} from "../types";

export const STRENGTHS: StrengthDef[] = [
  {
    id: "cur",
    name: "Curiosity & Inquiry",
    shortName: "Curiosity",
    cue: "Asks why, inspects parts, checks multiple possibilities before deciding",
    childFriendly: "You love asking why things work and checking every clue.",
    colorHex: "#0284C7",
  },
  {
    id: "per",
    name: "Persistence & Iteration",
    shortName: "Persistence",
    cue: "Observed from behaviour only — keeps trying, rebuilding, or checking clues after setbacks (never self-rated)",
    childFriendly: "When a bridge falls or a clue misses, you keep testing and trying another step.",
    colorHex: "#059669",
  },
  {
    id: "pla",
    name: "Planning & Structure",
    shortName: "Planning",
    cue: "Sketches, sequences steps, prepares materials before starting",
    childFriendly: "You think ahead and map out the steps before jumping in.",
    colorHex: "#0F766E",
  },
  {
    id: "dia",
    name: "Diagnosis & Root Cause",
    shortName: "Diagnosis",
    cue: "Traces faults, compares clues, isolates what stopped a system",
    childFriendly: "You spot the tiny detail or hidden fault others miss.",
    colorHex: "#B45309",
  },
  {
    id: "ide",
    name: "Idea Generation",
    shortName: "Ideas",
    cue: "Suggests multiple ways, invents alternative layouts or methods",
    childFriendly: "You come up with fresh ways and options when one plan feels stuck.",
    colorHex: "#D97706",
  },
  {
    id: "col",
    name: "Collaboration & Care",
    shortName: "Collaboration",
    cue: "Helps teammates finish, looks out for quieter peers or families",
    childFriendly: "You notice who needs a hand and help the group move together.",
    colorHex: "#BE123C",
  },
  {
    id: "com",
    name: "Clear Communication",
    shortName: "Communication",
    cue: "Explains calmly, translates steps clearly for others",
    childFriendly: "You help everyone understand the plan with calm, clear words.",
    colorHex: "#1D4ED8",
  },
  {
    id: "ada",
    name: "Adaptability & Pivoting",
    shortName: "Adaptability",
    cue: "Switches approach smoothly when conditions or constraints change",
    childFriendly: "When the rules or weather shift, you adjust your plan smoothly.",
    colorHex: "#4D7C0F",
  },
];

export const STRENGTH_BY_ID = Object.fromEntries(
  STRENGTHS.map((s) => [s.id, s]),
) as Record<StrengthId, StrengthDef>;

export const STRENGTH_STATUS: {
  reported: StrengthId[];
  shadow: StrengthId[];
} = {
  reported: ["pla", "dia", "per", "cur", "ide", "col"],
  shadow: ["ada", "com"],
};

export function isReported(id: StrengthId): boolean {
  return STRENGTH_STATUS.reported.includes(id);
}

export const REPORTED_STRENGTHS: StrengthDef[] = STRENGTHS.filter((s) => isReported(s.id));
export const SHADOW_STRENGTHS: StrengthDef[] = STRENGTHS.filter((s) => !isReported(s.id));

export const STUDENTS: Student[] = [
  { id: "aar", name: "Aarav", code: "Child 01", classLabel: "6B", parentName: "Neha Kulkarni", parentPhone: "+919800000101", homeLanguage: "en", gender: "boy", marksBand: "emerging", seatNote: "Quiet in large discussions; methodical in lab notebooks" },
  { id: "mee", name: "Meera", code: "Child 02", classLabel: "6B", parentName: "Priya Sharma", parentPhone: "+919800000102", homeLanguage: "en", gender: "girl", marksBand: "emerging", seatNote: "Often stays back during break to test models" },
  { id: "kab", name: "Kabir", code: "Child 03", classLabel: "6B", parentName: "Rohan Verma", parentPhone: "+919800000103", homeLanguage: "hi", gender: "boy", marksBand: "middle", seatNote: "Checks on deskmates when group work speeds up" },
  { id: "zoy", name: "Zoya", code: "Child 04", classLabel: "6B", parentName: "Farah Khan", parentPhone: "+919800000104", homeLanguage: "en", gender: "girl", marksBand: "high", seatNote: "Sketches margins full of alternate designs" },
  { id: "ish", name: "Ishaan", code: "Child 05", classLabel: "6B", parentName: "Suresh Nair", parentPhone: "+919800000105", homeLanguage: "kn", gender: "boy", marksBand: "emerging", seatNote: "Rarely gives up on multi-step arithmetic puzzles" },
  { id: "diy", name: "Diya", code: "Child 06", classLabel: "6B", parentName: "Kavita Rao", parentPhone: "+919800000106", homeLanguage: "kn", gender: "girl", marksBand: "high", seatNote: "Notices discrepancies in science observations quickly" },
  { id: "ana", name: "Ananya", code: "Child 07", classLabel: "6B", parentName: "Meenakshi Iyer", parentPhone: "+919800000107", homeLanguage: "en", gender: "girl", marksBand: "middle", seatNote: "Summarizes group ideas without talking over peers" },
  { id: "vih", name: "Vihaan", code: "Child 08", classLabel: "6B", parentName: "Deepak Joshi", parentPhone: "+919800000108", homeLanguage: "hi", gender: "boy", marksBand: "emerging", seatNote: "Asks unexpected follow-up questions during demonstrations" },
  { id: "arj", name: "Arjun", code: "Child 09", classLabel: "6B", parentName: "Sunita Hegde", parentPhone: "+919800000109", homeLanguage: "kn", gender: "boy", marksBand: "middle", seatNote: "Keeps teams coordinated during field activities" },
  { id: "kav", name: "Kavya", code: "Child 10", classLabel: "6B", parentName: "Lakshmi Menon", parentPhone: "+919800000110", homeLanguage: "en", gender: "girl", marksBand: "high", seatNote: "Tries unusual shortcuts and adapts quickly if blocked" },
];

export const STUDENT_BY_ID = Object.fromEntries(
  STUDENTS.map((s) => [s.id, s]),
) as Record<string, Student>;

export const INITIAL_OBSERVATIONS: Observation[] = [
  // Aarav (aar) — Planning & Diagnosis
  { id: "o32", sid: "aar", c: ["pla"], ctx: "class", text: "Wrote numbered circuit steps in his lab notebook before touching a single wire.", sig: "can", status: "confirmed", when: "Science lab, week 1", wk: 1, by: "teacher", seq: 1700000001 },
  { id: "o33", sid: "aar", c: ["pla"], ctx: "play", text: "Sketched the bamboo truss joints and sorted supply boats by weight before building.", sig: "can", status: "confirmed", when: "Play Lab, week 2", wk: 2, by: "playlab", seq: 1700000002 },
  { id: "o34", sid: "aar", c: ["dia"], ctx: "home", text: "Sorted kitchen spice jars by size and drew a shelf map for his grandmother.", sig: "choose", status: "confirmed", when: "Home, week 4", wk: 4, by: "parent", who: "Neha Kulkarni (mother)", where: "Home", often: "A few times", date: "2 Oct", ack: true, seq: 1700000003 },

  // Meera (mee) — Curiosity & Persistence
  { id: "o35", sid: "mee", c: ["per"], ctx: "play", text: "Rebuilt the Play Lab bamboo bridge four times, changing one joint each try until it held.", sig: "persist", status: "confirmed", when: "Play Lab, week 2", wk: 2, by: "playlab", seq: 1700000004 },
  { id: "o36", sid: "mee", c: ["cur"], ctx: "class", text: "Measured courtyard shadows at noon and 3 PM to ask why the angles shifted.", sig: "can", status: "confirmed", when: "Science, week 2", wk: 2, by: "teacher", seq: 1700000005 },
  { id: "o37", sid: "mee", c: ["cur"], ctx: "play", text: "Checked all four valley roads on the monsoon map before picking the dry ridge route.", sig: "choose", status: "confirmed", when: "Monsoon rescue, week 3", wk: 3, by: "playlab", seq: 1700000006 },
  { id: "o38", sid: "mee", c: ["cur"], ctx: "home", text: "Opened an old broken transistor radio and traced every wire to ask how the speaker worked.", sig: "choose", status: "confirmed", when: "Home, week 4", wk: 4, by: "parent", who: "Priya Sharma (mother)", where: "Home", often: "Often", date: "4 Oct", ack: true, seq: 1700000007 },

  // Kabir (kab) — Collaboration & Diagnosis
  { id: "o39", sid: "kab", c: ["col"], ctx: "class", text: "Noticed his bench partner fell behind on the weather chart and split the coloring calmly.", sig: "can", status: "confirmed", when: "Geography, week 3", wk: 3, by: "teacher", seq: 1700000008 },
  { id: "o40", sid: "kab", c: ["col"], ctx: "play", text: "Checked that every hillside family had dry blankets and water before ending the rescue turn.", sig: "can", status: "confirmed", when: "Play Lab, week 4", wk: 4, by: "playlab", seq: 1700000009 },
  { id: "o41", sid: "kab", c: ["col", "dia"], ctx: "home", text: "Helped his younger cousin spot why a cardboard marble ramp wobbled and taped side braces.", sig: "choose", status: "confirmed", when: "Home, week 5", wk: 5, by: "parent", who: "Rohan Verma (father)", where: "Home", often: "A few times", date: "11 Oct", ack: true, seq: 1700000010 },

  // Zoya (zoy) — Idea Generation & Communication
  { id: "o42", sid: "zoy", c: ["ide"], ctx: "class", text: "Suggested measuring the verandah using knotted string, floor tiles, and her own footsteps.", sig: "can", status: "confirmed", when: "Math lab, week 4", wk: 4, by: "teacher", seq: 1700000011 },
  { id: "o43", sid: "zoy", c: ["ide"], ctx: "play", text: "Sketched five distinct hilltop shelter layouts to keep medical tents upwind of cooking fires.", sig: "can", status: "confirmed", when: "Play Lab, week 5", wk: 5, by: "playlab", seq: 1700000012 },
  { id: "o44", sid: "zoy", c: ["com", "ide"], ctx: "home", text: "Designed two comic-strip posters explaining kitchen composting to her younger brother.", sig: "choose", status: "confirmed", when: "Home, week 6", wk: 6, by: "parent", who: "Farah Khan (mother)", where: "Home", often: "Often", date: "15 Oct", ack: true, seq: 1700000013 },

  // Ishaan (ish) — Persistence & Planning
  { id: "o45", sid: "ish", c: ["per"], ctx: "class", text: "Re-worked a three-step fraction puzzle quietly during break until his estimate matched.", sig: "persist", status: "confirmed", when: "Math, week 5", wk: 5, by: "teacher", seq: 1700000014 },
  { id: "o46", sid: "ish", c: ["per", "pla"], ctx: "play", text: "Tested three different counterweight stone sizes on the bamboo bridge before locking pegs.", sig: "persist", status: "confirmed", when: "Play Lab, week 6", wk: 6, by: "playlab", seq: 1700000015 },
  { id: "o47", sid: "ish", c: ["per"], ctx: "home", text: "Kept adjusting his jammed bicycle chain link by link for thirty minutes until it pedaled smoothly.", sig: "persist", status: "confirmed", when: "Home, week 6", wk: 6, by: "parent", who: "Suresh Nair (father)", where: "Outdoors", often: "A few times", date: "18 Oct", ack: true, seq: 1700000016 },

  // Diya (diy) — Diagnosis & Persistence
  { id: "o48", sid: "diy", c: ["dia"], ctx: "class", text: "Noticed the shaded bean pot had damp soil and moldy roots while the sunny pot stayed dry.", sig: "can", status: "confirmed", when: "Biology, week 2", wk: 2, by: "teacher", seq: 1700000017 },
  { id: "o49", sid: "diy", c: ["dia"], ctx: "play", text: "Isolated the slipped brass pinion gear that stalled the entire courtyard water wheel.", sig: "can", status: "confirmed", when: "Broken Machine, week 3", wk: 3, by: "playlab", seq: 1700000018 },
  { id: "o50", sid: "diy", c: ["dia", "cur"], ctx: "home", text: "Compared warm vs cold water bowls to figure out why dosa batter rose faster near the stove.", sig: "choose", status: "confirmed", when: "Home, week 5", wk: 5, by: "parent", who: "Kavita Rao (mother)", where: "Home", often: "Often", date: "12 Oct", ack: true, seq: 1700000019 },

  // Ananya (ana) — Communication & Collaboration
  { id: "o51", sid: "ana", c: ["com"], ctx: "class", text: "Summarized four classmates' competing volcano models into one clear board diagram.", sig: "can", status: "confirmed", when: "Science, week 2", wk: 2, by: "teacher", seq: 1700000020 },
  { id: "o52", sid: "ana", c: ["com"], ctx: "play", text: "Broadcast calm two-sentence radio updates so both riverbank teams knew boat arrival times.", sig: "can", status: "confirmed", when: "Play Lab, week 4", wk: 4, by: "playlab", seq: 1700000021 },
  { id: "o53", sid: "ana", c: ["col", "com"], ctx: "home", text: "Color-coded and wrote large-print morning/evening labels on her grandfather's medicine box.", sig: "choose", status: "confirmed", when: "Home, week 6", wk: 6, by: "parent", who: "Meenakshi Iyer (mother)", where: "Home", often: "A few times", date: "19 Oct", ack: true, seq: 1700000022 },

  // Vihaan (vih) — Curiosity & Idea Generation
  { id: "o54", sid: "vih", c: ["cur"], ctx: "class", text: "Asked why echoes fade faster in an empty classroom with curtains open versus closed.", sig: "can", status: "confirmed", when: "Physics, week 3", wk: 3, by: "teacher", seq: 1700000023 },
  { id: "o55", sid: "vih", c: ["cur", "ide"], ctx: "play", text: "Checked upstream rain gauges before proposing an early warning bell at the lower weir.", sig: "choose", status: "confirmed", when: "Monsoon rescue, week 5", wk: 5, by: "playlab", seq: 1700000024 },
  { id: "o56", sid: "vih", c: ["cur"], ctx: "home", text: "Timed rainwater flowing down three street slopes after evening rain to see which drain clogged.", sig: "choose", status: "confirmed", when: "Home, week 6", wk: 6, by: "parent", who: "Deepak Joshi (father)", where: "Outdoors", often: "Often", date: "20 Oct", ack: true, seq: 1700000025 },

  // Arjun (arj) — Collaboration & Adaptability
  { id: "o57", sid: "arj", c: ["col"], ctx: "class", text: "Organized bench teams during clay-model cleanup so every group finished before the bell.", sig: "can", status: "confirmed", when: "Craft lab, week 4", wk: 4, by: "teacher", seq: 1700000026 },
  { id: "o58", sid: "arj", c: ["col", "ada"], ctx: "play", text: "Rerouted boat crews mid-mission when the east road flooded so outer hamlets stayed supplied.", sig: "can", status: "confirmed", when: "Play Lab, week 5", wk: 5, by: "playlab", seq: 1700000027 },
  { id: "o59", sid: "arj", c: ["col"], ctx: "home", text: "Set up a fair batting rotation board with chalk so younger kids in the lane got equal turns.", sig: "choose", status: "confirmed", when: "Home, week 6", wk: 6, by: "parent", who: "Sunita Hegde (mother)", where: "Outdoors", often: "Often", date: "21 Oct", ack: true, seq: 1700000028 },

  // Kavya (kav) — Adaptability & Idea Generation
  { id: "o60", sid: "kav", c: ["ada"], ctx: "class", text: "Switched from wet glue to interlocking cardboard notches when her wind-vane tower leaned.", sig: "persist", status: "confirmed", when: "Design lab, week 3", wk: 3, by: "teacher", seq: 1700000029 },
  { id: "o61", sid: "kav", c: ["ide", "ada"], ctx: "play", text: "Suggested using school terrace lanterns as visual relays when simulated radio batteries ran low.", sig: "choose", status: "confirmed", when: "Monsoon rescue, week 4", wk: 4, by: "playlab", seq: 1700000030 },
  { id: "o62", sid: "kav", c: ["ide"], ctx: "home", text: "Turned a bent umbrella rib frame into a climbing trellis for balcony mint pots.", sig: "choose", status: "confirmed", when: "Home, week 6", wk: 6, by: "parent", who: "Lakshmi Menon (mother)", where: "Home", often: "A few times", date: "22 Oct", ack: true, seq: 1700000031 },
];

export const INITIAL_PICKS: PlayPick[] = [
  { id: "p1", sid: "mee", mid: "rescue", type: "cur", wk: 3, fam: false, stepKey: "rescue_step1", optionKey: "compare_roads", summary: "Inspected all 4 roads on the flood map before selecting a path", seq: 1700000032 },
  { id: "p2", sid: "aar", mid: "rescue", type: "pla", wk: 3, fam: false, stepKey: "rescue_step1", optionKey: "supply_order", summary: "Sequenced supply boats before assigning camp tents", seq: 1700000033 },
  { id: "p3", sid: "kab", mid: "rescue", type: "col", wk: 3, fam: false, stepKey: "rescue_step2", optionKey: "check_families", summary: "Checked that every family had dry shelter before moving on", seq: 1700000034 },
  { id: "p4", sid: "zoy", mid: "rescue", type: "ide", wk: 3, fam: false, stepKey: "rescue_step2", optionKey: "tent_layouts", summary: "Tested 5 distinct hilltop tent arrangements", seq: 1700000035 },
  { id: "p5", sid: "diy", mid: "rescue", type: "dia", wk: 3, fam: false, stepKey: "rescue_step3", optionKey: "bridge_fault", summary: "Spotted why the lower wooden bridge flooded first", seq: 1700000036 },
  { id: "p6", sid: "ana", mid: "rescue", type: "com", wk: 3, fam: false, stepKey: "rescue_step3", optionKey: "radio_update", summary: "Sent clear radio instructions to both riverbanks", seq: 1700000037 },
  { id: "p7", sid: "vih", mid: "rescue", type: "cur", wk: 3, fam: false, stepKey: "rescue_step1", optionKey: "compare_roads", summary: "Compared upstream rainfall clues across the valley", seq: 1700000038 },
  { id: "p8", sid: "arj", mid: "rescue", type: "col", wk: 3, fam: true, stepKey: "rescue_step2", optionKey: "check_families", summary: "Coordinated boat crews so no zone was left waiting", seq: 1700000039 },
  { id: "p9", sid: "kav", mid: "rescue", type: "ide", wk: 3, fam: false, stepKey: "rescue_step2", optionKey: "tent_layouts", summary: "Proposed using school rooftops as a relay station", seq: 1700000040 },
];

export const MISSION_CHOICE_ITEMS: {
  mid: MissionId;
  stepKey: string;
  prompt: string;
  options: { optionKey: string; label: string; strengthId: StrengthId }[];
}[] = [
  {
    mid: "rescue",
    stepKey: "rescue_step1",
    prompt: "Monsoon Rescue · Step 1 (Valley Route)",
    options: [
      { optionKey: "compare_roads", label: "Compare all 4 valley roads first", strengthId: "cur" },
      { optionKey: "supply_order", label: "List supply checklist and boat order", strengthId: "pla" },
    ],
  },
  {
    mid: "rescue",
    stepKey: "rescue_step2",
    prompt: "Monsoon Rescue · Step 2 (Hilltop Camp)",
    options: [
      { optionKey: "check_families", label: "Check each family one by one", strengthId: "col" },
      { optionKey: "tent_layouts", label: "Sketch 5 hilltop tent layouts", strengthId: "ide" },
    ],
  },
  {
    mid: "rescue",
    stepKey: "rescue_step3",
    prompt: "Monsoon Rescue · Step 3 (Riverbank Twist)",
    options: [
      { optionKey: "bridge_fault", label: "Trace why low bridge flooded", strengthId: "dia" },
      { optionKey: "radio_update", label: "Send calm 3-point radio update", strengthId: "com" },
    ],
  },
];

export const INITIAL_PLAY_SESSIONS: PlaySessionRecord[] = [
  {
    id: "sess-101",
    sid: "diy",
    mid: "machine",
    wk: 3,
    startedAt: 1700000018000,
    sharedTablet: false,
    language: "kn",
    computedTags: { dia: 2, cur: 1 },
    events: [
      { tsMs: 1700000018000, offsetSec: 0, actionType: "session_start", detail: "Started Broken Machine mission", turnStudentId: "diy" },
      { tsMs: 1700000024000, offsetSec: 6, actionType: "part_inspect", detail: "Checked Waterwheel paddles (spun freely)", turnStudentId: "diy" },
      { tsMs: 1700000031000, offsetSec: 13, actionType: "part_inspect", detail: "Checked Overhead pulley (tension steady)", turnStudentId: "diy" },
      { tsMs: 1700000039000, offsetSec: 21, actionType: "part_inspect", detail: "Checked Small brass pinion (found wooden peg jam)", turnStudentId: "diy" },
      { tsMs: 1700000040000, offsetSec: 22, actionType: "session_complete", detail: "Solved Broken Machine after 3 systematic checks", turnStudentId: "diy" },
    ],
  },
  {
    id: "sess-102",
    sid: "mee",
    mid: "bridge",
    wk: 2,
    startedAt: 1700000004000,
    sharedTablet: true,
    language: "en",
    computedTags: { per: 2, pla: 1 },
    events: [
      { tsMs: 1700000004000, offsetSec: 0, actionType: "session_start", detail: "Started Bridge Builder on shared tablet", turnStudentId: "mee" },
      { tsMs: 1700000009000, offsetSec: 5, actionType: "design_select", detail: "Selected Flat beam + Loose wet rope", turnStudentId: "mee" },
      { tsMs: 1700000015000, offsetSec: 11, actionType: "bridge_test", detail: "Load test 1 failed — flat beam bent", turnStudentId: "mee" },
      { tsMs: 1700000020000, offsetSec: 16, actionType: "turn_switch", detail: "Switched active tablet turn to partner", turnStudentId: "aar" },
      { tsMs: 1700000028000, offsetSec: 24, actionType: "design_select", detail: "Switched to Triangle truss + Notched bamboo pegs", turnStudentId: "mee" },
      { tsMs: 1700000035000, offsetSec: 31, actionType: "bridge_test", detail: "Load test 2 held monsoon stream", turnStudentId: "mee" },
      { tsMs: 1700000036000, offsetSec: 32, actionType: "session_complete", detail: "Completed Bridge Builder in 2 iterations", turnStudentId: "mee" },
    ],
  },
];

export const MISSIONS: {
  id: MissionId;
  title: string;
  subtitle: string;
  duration: string;
  image: string;
  focusStrengths: string;
}[] = [
  {
    id: "rescue",
    title: "Monsoon Rescue",
    subtitle: "Inspect flooded roads, set up hilltop relief shelters, and coordinate calm radio updates.",
    duration: "8 min mission",
    image: "/src/assets/images/mission_monsoon_rescue_1795627617815.jpg",
    focusStrengths: "Curiosity · Planning · Collaboration · Communication",
  },
  {
    id: "bridge",
    title: "Bridge Builder",
    subtitle: "Design and test a bamboo truss bridge over a monsoon stream, adjusting joints after each load test.",
    duration: "6 min mission",
    image: "/src/assets/images/mission_bridge_builder_1795627617562.jpg",
    focusStrengths: "Persistence · Planning · Adaptability",
  },
  {
    id: "machine",
    title: "Broken Machine",
    subtitle: "Trace why the courtyard water-lifting gear train stalled by testing each gear, belt, and sluice.",
    duration: "6 min mission",
    image: "/src/assets/images/mission_broken_machine_1795627617886.jpg",
    focusStrengths: "Diagnosis · Curiosity · Iteration",
  },
];

export const STORY_ROHAN: Record<
  Language,
  {
    langLabel: string;
    title: string;
    subtitle: string;
    skip: string;
    next: string;
    enter: string;
    steps: { heading: string; context: string; body: string }[];
  }
> = {
  en: {
    langLabel: "English",
    title: "Rohan's term",
    subtitle: "How Class 6B sees every child in 90 seconds",
    skip: "Skip story",
    next: "Next",
    enter: "Choose a role to explore",
    steps: [
      {
        heading: "Week 1: Quiet in the second row",
        context: "Classroom · Before Ankur",
        body: "On paper, Rohan sits near the middle of Class 6B. He rarely raises his hand during rapid-fire quizzes, and his term sheet only ever mentions one number.",
      },
      {
        heading: "Week 3: Four roads on the monsoon map",
        context: "Play Lab · 15-minute challenge",
        body: "During Saturday Play Lab, Rohan checks four muddy roads before choosing a relief route and rebuilds a bamboo bridge four times, changing one joint each try. The tablet notes persistence and careful inquiry.",
      },
      {
        heading: "Week 5: One minute a day, plus home",
        context: "Teacher & Parent · Shared evidence",
        body: "His teacher logs a 20-second voice note after science lab. His mother adds a concrete moment from home: taking apart an old radio to trace every wire. No marks, no ranks — just a clear story in her own language.",
      },
    ],
  },
  hi: {
    langLabel: "हिन्दी",
    title: "रोहन की तिमाही",
    subtitle: "90 सेकंड में देखें कि कक्षा 6B हर बच्चे को कैसे पहचानती है",
    skip: "कहानी छोड़ें",
    next: "आगे बढ़ें",
    enter: "भूमिका चुनें",
    steps: [
      {
        heading: "सप्ताह 1: दूसरी कतार में शांत",
        context: "कक्षा · अंकुर से पहले",
        body: "कागज पर रोहन कक्षा 6B के बीच में कहीं दिखता है। वह तेज सवाल-जवाब में कम हाथ उठाता है, और रिपोर्ट कार्ड में केवल एक अंक दर्ज होता है।",
      },
      {
        heading: "सप्ताह 3: मानसून नक्शे पर चार रास्ते",
        context: "प्ले लैब · 15 मिनट की चुनौती",
        body: "शनिवार की प्ले लैब में रोहन रास्ता चुनने से पहले चार रास्तों की जांच करता है और हर बार एक जोड़ बदलकर पुल को चार बार दोबारा बनाता है। टैबलेट उसकी लगन और जिज्ञासा दर्ज करता है।",
      },
      {
        heading: "सप्ताह 5: दिन का एक मिनट, और घर की बात",
        context: "शिक्षक और अभिभावक · साझा प्रमाण",
        body: "शिक्षक विज्ञान के बाद 20 सेकंड का नोट जोड़ते हैं। मां घर का एक सच्चा पल साझा करती हैं — पुराना रेडियो खोलकर तार समझना। कोई अंक या रैंक नहीं, बस उनकी अपनी भाषा में एक स्पष्ट कहानी।",
      },
    ],
  },
  kn: {
    langLabel: "ಕನ್ನಡ",
    title: "ರೋಹನ್‌ನ ಅವಧಿ",
    subtitle: "90 ಸೆಕೆಂಡುಗಳಲ್ಲಿ 6B ತರಗತಿ ಪ್ರತಿ ಮಗುವನ್ನು ಹೇಗೆ ಗುರುತಿಸುತ್ತದೆ",
    skip: "ಕಥೆ ಬಿಟ್ಟುಬಿಡಿ",
    next: "ಮುಂದೆ",
    enter: "ಪಾತ್ರವನ್ನು ಆಯ್ಕೆಮಾಡಿ",
    steps: [
      {
        heading: "ವಾರ 1: ಎರಡನೇ ಸಾಲಿನಲ್ಲಿ ಮೌನ",
        context: "ತರಗತಿ · ಅಂಕುರ್‌ಗಿಂತ ಮೊದಲು",
        body: "ಅಂಕಪಟ್ಟಿಯಲ್ಲಿ ರೋಹನ್ ಮಧ್ಯದಲ್ಲಿ ಕಾಣುತ್ತಾನೆ. ವೇಗದ ಪ್ರಶ್ನೋತ್ತರಗಳಲ್ಲಿ ಅವನು ಕೈ ಎತ್ತುವುದು ಕಡಿಮೆ, ಮತ್ತು ಅವನ ವರದಿಯಲ್ಲಿ ಕೇವಲ ಒಂದು ಸಂಖ್ಯೆ ಮಾತ್ರ ಇರುತ್ತದೆ.",
      },
      {
        heading: "ವಾರ 3: ಮಳೆಗಾಲದ ನಕ್ಷೆಯಲ್ಲಿ ನಾಲ್ಕು ದಾರಿಗಳು",
        context: "ಪ್ಲೇ ಲ್ಯಾಬ್ · 15 ನಿಮಿಷದ ಚಟುವಟಿಕೆ",
        body: "ಶನಿವಾರದ ಪ್ಲೇ ಲ್ಯಾಬ್‌ನಲ್ಲಿ ರೋಹನ್ ದಾರಿ ಆಯುವ ಮೊದಲು ನಾಲ್ಕು ರಸ್ತೆಗಳನ್ನು ಪರಿಶೀಲಿಸುತ್ತಾನೆ ಮತ್ತು ಪ್ರತಿ ಬಾರಿ ಒಂದು ಭಾಗ ಬದಲಿಸಿ ಸೇತುವೆಯನ್ನು ನಾಲ್ಕು ಬಾರಿ ಕಟ್ಟುತ್ತಾನೆ. ಟ್ಯಾಬ್ಲೆಟ್ ಅವನ ಸಹನೆ ಮತ್ತು ಕುತೂಹಲವನ್ನು ದಾಖಲಿಸುತ್ತದೆ.",
      },
      {
        heading: "ವಾರ 5: ದಿನಕ್ಕೆ ಒಂದು ನಿಮಿಷ, ಜೊತೆಗೆ ಮನೆ",
        context: "ಶಿಕ್ಷಕರು ಮತ್ತು ಪೋಷಕರು · ಹಂಚಿದ ಸಾಕ್ಷ್ಯ",
        body: "ವಿಜ್ಞಾನ ತರಗತಿಯ ನಂತರ ಶಿಕ್ಷಕರು 20 ಸೆಕೆಂಡಿನ ಟಿಪ್ಪಣಿ ಸೇರಿಸುತ್ತಾರೆ. ತಾಯಿ ಮನೆಯ ಒಂದು ನಿಜವಾದ ಕ್ಷಣವನ್ನು ಹಂಚಿಕೊಳ್ಳುತ್ತಾರೆ — ಹಳೆಯ ರೇಡಿಯೋ ಬಿಚ್ಚಿ ತಂತಿಗಳನ್ನು ನೋಡುವುದು. ಯಾವುದೇ ಅಂಕ ಅಥವಾ ರ‍್ಯಾಂಕ್ ಇಲ್ಲ — ಅವರದೇ ಭಾಷೆಯಲ್ಲಿ ಸ್ಪಷ್ಟ ಕಥೆ.",
      },
    ],
  },
};

export const GUIDED_TOUR_STEPS: {
  role: "teacher" | "student" | "parent" | "principal";
  tab: string;
  title: string;
  summary: string;
}[] = [
  {
    role: "teacher",
    tab: "today",
    title: "1. Teacher Today (1-minute daily noticing)",
    summary: "Log a single concrete observation in 20 seconds, dictate via voice, or tap 'Suggest strengths' so Gemini maps visible actions to natural strengths (with student names redacted).",
  },
  {
    role: "teacher",
    tab: "class",
    title: "2. Class 6B Matrix & Child Profiles",
    summary: "Scan how strengths surface across Classroom, Play Lab, and Home without marks or rankings. Click any child to inspect cited evidence and their NEP 2020 Holistic Progress Card.",
  },
  {
    role: "student",
    tab: "missions",
    title: "3. Student Play Lab Missions",
    summary: "Children join with class code 6B-402 and play Monsoon Rescue, Bridge Builder, or Broken Machine. Choices and iterations stream live back to the teacher's Play Lab board.",
  },
  {
    role: "parent",
    tab: "story",
    title: "4. Parent Story in English, Hindi, or Kannada",
    summary: "Parents read an evidence-cited term story in their preferred language and share concrete home moments using the Specificity Helper.",
  },
  {
    role: "principal",
    tab: "ask",
    title: "5. Principal Ask Ankur & DPDP Controls",
    summary: "School leaders query anonymized evidence across Class 6B, verify zero-ranking guardrails, and toggle AI processing on or off at the school level.",
  },
];

export const PRESENTER_CUTS: Record<
  "5min" | "12min",
  {
    label: string;
    schoolNote: string;
    beats: { time: string; title: string; role: "teacher" | "student" | "parent" | "principal"; tab: string; talkingPoint: string }[];
  }
> = {
  "5min": {
    label: "5-minute pitch cut (80-student pilot context)",
    schoolNote: "Simulated school: Vidya Niketan High, Class 6A & 6B (80 children)",
    beats: [
      {
        time: "0:00 – 1:00",
        title: "The problem: invisible strengths",
        role: "teacher",
        tab: "class",
        talkingPoint: "Show Class 6B's discovery matrix: Meera and Aarav look quiet in quiz marks, yet Play Lab + Classroom reveal deep persistence and planning.",
      },
      {
        time: "1:00 – 2:30",
        title: "1-minute teacher noticing + AI tagging",
        role: "teacher",
        tab: "today",
        talkingPoint: "Type or dictate a 1-sentence moment. Note that student names are redacted before AI suggests strengths, or rules run locally if AI is off.",
      },
      {
        time: "2:30 – 3:45",
        title: "Play Lab in action",
        role: "student",
        tab: "missions",
        talkingPoint: "Run a quick Bridge Builder or Monsoon Rescue step — show how choices create real evidence automatically.",
      },
      {
        time: "3:45 – 5:00",
        title: "Multilingual parent story & Ask Ankur",
        role: "parent",
        tab: "story",
        talkingPoint: "Switch Meera's story to Hindi or Kannada, highlight clickable citations, and show Principal Ask Ankur guardrail compliance.",
      },
    ],
  },
  "12min": {
    label: "12-minute deep walkthrough (80-student school)",
    schoolNote: "Simulated school: Vidya Niketan High, Class 6A & 6B (80 children, June academic cycle)",
    beats: [
      {
        time: "0:00 – 2:00",
        title: "Rohan's Term & NEP 2020 alignment",
        role: "teacher",
        tab: "class",
        talkingPoint: "Walk through why Holistic Progress Cards need multi-context evidence across Classroom, Play Lab, and Home without ranking.",
      },
      {
        time: "2:00 – 4:30",
        title: "Teacher daily workflow & multi-child recall",
        role: "teacher",
        tab: "today",
        talkingPoint: "Demonstrate single observation tagging plus end-of-period multi-child recall parsing.",
      },
      {
        time: "4:30 – 7:00",
        title: "Live Play Lab sync across devices",
        role: "teacher",
        tab: "playlab",
        talkingPoint: "Show class code 6B-402, switch to Student Play Lab (or open a second tab), and complete a Monsoon Rescue or Broken Machine step.",
      },
      {
        time: "7:00 – 9:30",
        title: "Parent Story & Specificity Helper",
        role: "parent",
        tab: "home",
        talkingPoint: "Test 'She is very smart' in the Home Moment helper to show gentle coaching toward concrete observable moments.",
      },
      {
        time: "9:30 – 12:00",
        title: "Principal governance, Ask Ankur & DPDP toggle",
        role: "principal",
        tab: "settings",
        talkingPoint: "Ask Ankur a cross-context question, inspect the append-only Audit Log, and demonstrate toggling AI off for strict offline/rule-based school policies.",
      },
    ],
  },
};

export function createInitialState(): AnkurAppState {
  return {
    observations: INITIAL_OBSERVATIONS,
    picks: INITIAL_PICKS,
    playSessions: INITIAL_PLAY_SESSIONS,
    choiceCheckRuns: [],
    voiceChecks: [
      {
        id: "vc-1",
        language: "en",
        wer: 0.08,
        wordCount: 12,
        deviceType: "School Tablet (Whisper)",
        ts: "10:15",
      },
      {
        id: "vc-2",
        language: "kn",
        wer: 0.14,
        wordCount: 7,
        deviceType: "School Tablet (Whisper)",
        ts: "10:18",
      },
    ],
    translationReviewed: {},
    session: {
      active: true,
      code: "6B-402",
      missionId: "rescue",
      slot: "Saturday Play Lab",
      joinedIds: ["mee", "aar", "kab", "zoy"],
      teams: [
        { name: "River Team", memberIds: ["mee", "aar", "kab"] },
        { name: "Bridge Team", memberIds: ["zoy", "ish", "diy"] },
        { name: "Signal Team", memberIds: ["ana", "vih", "arj", "kav"] },
      ],
      startedAt: Date.now(),
    },
    school: {
      schoolName: "Vidya Niketan Middle School",
      classLabel: "Class 6B",
      yearStartMonth: "June (Karnataka calendar)",
      examMonths: "October, March",
      regionalLanguage: "kn",
      reminderTime: "15:45",
      aiEnabled: true,
      parentCardShared: { mee: true, aar: false },
      parentConsent: { mee: true },
      hpcReleased: false,
    },
    audit: [
      {
        id: "aud-1",
        ts: "09:10",
        actorRole: "principal",
        action: "Academic calendar configured",
        detail: "June start · Kannada regional default · Class 6B pilot",
      },
      {
        id: "aud-2",
        ts: "10:25",
        actorRole: "parent",
        action: "Home moment verified",
        detail: "Priya Sharma shared a concrete observation for Meera",
      },
      {
        id: "aud-3",
        ts: "11:40",
        actorRole: "teacher",
        action: "Play Lab session opened",
        detail: "Monsoon Rescue · Class code 6B-402",
      },
    ],
    storyCache: {},
  };
}
