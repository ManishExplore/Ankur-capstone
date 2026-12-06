import type { ChildLanguage, StrengthId } from "../types";

export interface ChildPromptEntry {
  en: string;
  kn: string;
  needsReview: boolean;
}

export const CHILD_T_ENTRIES = {
  welcomeTitle: {
    en: "Welcome back",
    kn: "ಮತ್ತೆ ಸ್ವಾಗತ",
    needsReview: true,
  },
  welcomeSubtitle: {
    en: "Pick a mission to explore at your own pace — no timers, marks, or rankings.",
    kn: "ನಿಮ್ಮ ವೇಗದಲ್ಲಿ ಆಟಗಳನ್ನು ಅನ್ವೇಷಿಸಿ — ಸಮಯದ ಒತ್ತಡ, ಅಂಕಗಳು ಅಥವಾ ಶ್ರೇಣಿಗಳಿಲ್ಲ.",
    needsReview: true,
  },
  choiceCheckBanner: {
    en: "Choice pre-test mode — testing how options feel. Nothing is saved to your profile or scores.",
    kn: "ಆಯ್ಕೆ ಪರೀಕ್ಷಾ ವಿಧಾನ — ಆಯ್ಕೆಗಳು ಹೇಗಿವೆ ಎಂದು ಮಾತ್ರ ನೋಡಲಾಗುತ್ತದೆ. ನಿಮ್ಮ ಪ್ರೊಫೈಲ್‌ಗೆ ಏನೂ ಉಳಿಸಲಾಗುವುದಿಲ್ಲ.",
    needsReview: true,
  },
  sharedTabletLabel: {
    en: "Sharing tablet with a friend",
    kn: "ಸ್ನೇಹಿತರೊಂದಿಗೆ ಟ್ಯಾಬ್ಲೆಟ್ ಹಂಚಿಕೊಳ್ಳುತ್ತಿದ್ದೀರಾ",
    needsReview: true,
  },
  activeTurnLabel: {
    en: "Whose turn right now",
    kn: "ಈಗ ಯಾರ ಸರದಿ",
    needsReview: true,
  },
  missionsPlayedLabel: {
    en: "Missions Played",
    kn: "ಆಡಿದ ಆಟಗಳು",
    needsReview: true,
  },
  strengthsSpottedLabel: {
    en: "Strengths Spotted",
    kn: "ಕಂಡುಬಂದ ಶಕ್ತಿಗಳು",
    needsReview: true,
  },
  startMissionBtn: {
    en: "Start Mission",
    kn: "ಆಟ ಪ್ರಾರಂಭಿಸಿ",
    needsReview: true,
  },
  backToMissionsBtn: {
    en: "Back to all missions",
    kn: "ಎಲ್ಲಾ ಆಟಗಳಿಗೆ ಹಿಂತಿರುಗಿ",
    needsReview: true,
  },
  readAloudBtn: {
    en: "Read aloud",
    kn: "ಗಟ್ಟಿಯಾಗಿ ಓದಿ",
    needsReview: true,
  },
  rescueTitle: {
    en: "Monsoon Rescue",
    kn: "ಮಳೆಗಾಲದ ರಕ್ಷಣಾ ಕಾರ್ಯ",
    needsReview: true,
  },
  rescueSubtitle: {
    en: "Inspect flooded roads, set up hilltop shelters, and guide rescue carts safely.",
    kn: "ಮಳೆಯ ರಸ್ತೆಗಳನ್ನು ಪರಿಶೀಲಿಸಿ, ಬೆಟ್ಟದ ಮೇಲೆ ಆಶ್ರಯ ಸ್ಥಾಪಿಸಿ ಮತ್ತು ಬಂಡಿಗಳಿಗೆ ದಾರಿ ತೋರಿಸಿ.",
    needsReview: true,
  },
  rescueStep1Label: {
    en: "Step 1 of 3 · Valley Route",
    kn: "ಹಂತ 1 / 3 · ಕಣಿವೆ ದಾರಿ",
    needsReview: true,
  },
  rescueStep1Question: {
    en: "Rain is rising near the lower bridge. How do you start?",
    kn: "ಕೆಳಗಿನ ಸೇತುವೆಯ ಬಳಿ ಮಳೆ ನೀರು ಏರುತ್ತಿದೆ. ನೀವು ಹೇಗೆ ಶುರು ಮಾಡುತ್ತೀರಿ?",
    needsReview: true,
  },
  rescueStep1OptA: {
    en: "Compare all four valley roads and check upstream rain first",
    kn: "ಮೊದಲು ನಾಲ್ಕು ಕಣಿವೆ ರಸ್ತೆಗಳನ್ನು ಹೋಲಿಸಿ ಮೇಲ್ಭಾಗದ ಮಳೆಯನ್ನು ಪರಿಶೀಲಿಸಿ",
    needsReview: true,
  },
  rescueStep1OptB: {
    en: "List the supply checklist and boat order before anyone leaves",
    kn: "ಯಾರೂ ಹೊರಡುವ ಮೊದಲು ಸಾಮಗ್ರಿ ಪಟ್ಟಿ ಮತ್ತು ದೋಣಿಗಳ ಕ್ರಮವನ್ನು ಬರೆಯಿರಿ",
    needsReview: true,
  },
  rescueStep2Label: {
    en: "Step 2 of 3 · Hilltop Camp",
    kn: "ಹಂತ 2 / 3 · ಬೆಟ್ಟದ ಶಿಬಿರ",
    needsReview: true,
  },
  rescueStep2Question: {
    en: "Eight families arrive at the hilltop. What is your move?",
    kn: "ಎಂಟು ಕುಟುಂಬಗಳು ಬೆಟ್ಟದ ತುದಿಗೆ ಬಂದಿವೆ. ನಿಮ್ಮ ಮುಂದಿನ ಹೆಜ್ಜೆ ಏನು?",
    needsReview: true,
  },
  rescueStep2OptA: {
    en: "Check each family one by one so no one is left waiting",
    kn: "ಯಾರೂ ಕಾಯದಂತೆ ಪ್ರತಿಯೊಂದು ಕುಟುಂಬವನ್ನು ಒಂದೊಂದಾಗಿ ವಿಚಾರಿಸಿ",
    needsReview: true,
  },
  rescueStep2OptB: {
    en: "Sketch five ways to arrange tents and water barrels on the hill",
    kn: "ಬೆಟ್ಟದ ಮೇಲೆ ಡೇರೆ ಮತ್ತು ನೀರಿನ ಬ್ಯಾರೆಲ್ ಜೋಡಿಸಲು ಐದು ಹೊಸ ವಿನ್ಯಾಸಗಳನ್ನು ಬರೆಯಿರಿ",
    needsReview: true,
  },
  rescueStep3Label: {
    en: "Step 3 of 3 · Twist Update",
    kn: "ಹಂತ 3 / 3 · ಹೊಸ ಬದಲಾವಣೆ",
    needsReview: true,
  },
  rescueStep3Question: {
    en: "The east riverbank sends an urgent twist. What do you do?",
    kn: "ಪೂರ್ವ ದಂಡೆಯಿಂದ ಹೊಸ ಮಾಹಿತಿ ಬಂದಿದೆ. ನೀವು ಏನು ಮಾಡುತ್ತೀರಿ?",
    needsReview: true,
  },
  rescueStep3OptA: {
    en: "Point out why the low bridge flooded and redirect carts uphill",
    kn: "ಕೆಳಸೇತುವೆ ಏಕೆ ಮುಳುಗಿತು ಎಂದು ಗುರುತಿಸಿ ಬಂಡಿಗಳನ್ನು ಮೇಲಿನ ದಾರಿಗೆ ತಿರುಗಿಸಿ",
    needsReview: true,
  },
  rescueStep3OptB: {
    en: "Send a calm 3-point update with clear landmarks to both riverbanks",
    kn: "ಎರಡೂ ದಂಡೆಗಳಿಗೆ ಸ್ಪಷ್ಟ ಗುರುತುಗಳೊಂದಿಗೆ ಶಾಂತವಾದ 3 ಅಂಶಗಳ ಸಂದೇಶ ಕಳುಹಿಸಿ",
    needsReview: true,
  },
  rescueDoneHeading: {
    en: "Valley safe — great work!",
    kn: "ಕಣಿವೆ ಸುರಕ್ಷಿತವಾಗಿದೆ — ಉತ್ತಮ ಪ್ರಯತ್ನ!",
    needsReview: true,
  },
  playAgainBtn: {
    en: "Play again",
    kn: "ಮತ್ತೆ ಆಡಿ",
    needsReview: true,
  },
  seeSproutsBtn: {
    en: "See My Sprouts",
    kn: "ನನ್ನ ಮೊಳಕೆಗಳನ್ನು ನೋಡಿ",
    needsReview: true,
  },
  bridgeTitle: {
    en: "Bridge Builder",
    kn: "ಸೇತುವೆ ನಿರ್ಮಾಣ",
    needsReview: true,
  },
  bridgeSubtitle: {
    en: "Design and test a bamboo truss bridge over a monsoon stream, adjusting joints after each load test.",
    kn: "ಮಳೆಗಾಲದ ಹಳ್ಳದ ಮೇಲೆ ಬಿದಿರಿನ ಸೇತುವೆ ಕಟ್ಟಿ, ಪ್ರತಿ ಪರೀಕ್ಷೆಯ ನಂತರ ಜೋಡಣೆಗಳನ್ನು ಸರಿಪಡಿಸಿ.",
    needsReview: true,
  },
  bridgeQuestion: {
    en: "Cross the monsoon stream safely",
    kn: "ಮಳೆಗಾಲದ ಹಳ್ಳವನ್ನು ಸುರಕ್ಷಿತವಾಗಿ ದಾಟಿ",
    needsReview: true,
  },
  bridgeFrameLabel: {
    en: "1. Frame shape",
    kn: "1. ಚೌಕಟ್ಟಿನ ಆಕಾರ",
    needsReview: true,
  },
  bridgeJointLabel: {
    en: "2. Joint fastening",
    kn: "2. ಕೀಲುಗಳ ಜೋಡಣೆ",
    needsReview: true,
  },
  bridgeFlat: { en: "Flat beam", kn: "ಸಮತಟ್ಟಾದ ತೊಲೆ", needsReview: true },
  bridgeArch: { en: "Low arch", kn: "ಕೆಳ ಕಮಾನು", needsReview: true },
  bridgeTruss: { en: "Triangle truss", kn: "ತ್ರಿಕೋನ ಚೌಕಟ್ಟು", needsReview: true },
  bridgeRope: { en: "Loose wet rope", kn: "ಸಡಿಲವಾದ ಒದ್ದೆ ಹಗ್ಗ", needsReview: true },
  bridgePegs: { en: "Notched bamboo pegs", kn: "ಗಟ್ಟಿಯಾದ ಬಿದಿರಿನ ಗೂಟಗಳು", needsReview: true },
  bridgeTestBtn: { en: "Test supply cart", kn: "ಸಾಮಗ್ರಿ ಬಂಡಿಯನ್ನು ಪರೀಕ್ಷಿಸಿ", needsReview: true },
  bridgeResetBtn: { en: "Reset", kn: "ಮತ್ತೆ ಆರಂಭಿಸಿ", needsReview: true },
  machineTitle: {
    en: "Broken Machine",
    kn: "ಕೆಟ್ಟ ಯಂತ್ರ",
    needsReview: true,
  },
  machineSubtitle: {
    en: "Trace why the courtyard water-lifting gear train stalled by testing each gear, belt, and sluice.",
    kn: "ಅಂಗಳದ ನೀರೆತ್ತುವ ಯಂತ್ರ ಏಕೆ ನಿಂತಿತು ಎಂದು ಪ್ರತಿಯೊಂದು ಭಾಗವನ್ನು ಪರೀಕ್ಷಿಸಿ ಕಂಡುಹಿಡಿಯಿರಿ.",
    needsReview: true,
  },
  machineQuestion: {
    en: "Why did the water wheel stop lifting?",
    kn: "ನೀರಿನ ಚಕ್ರ ಏಕೆ ತಿರುಗುವುದನ್ನು ನಿಲ್ಲಿಸಿತು?",
    needsReview: true,
  },
  machinePart1Name: { en: "1. Waterwheel paddles", kn: "1. ನೀರಿನ ಚಕ್ರದ ಹಲಗೆಗಳು", needsReview: true },
  machinePart1Finding: { en: "Paddles spin freely.", kn: "ಹಲಗೆಗಳು ಸುಲಭವಾಗಿ ತಿರುಗುತ್ತವೆ.", needsReview: true },
  machinePart2Name: { en: "2. Overhead pulley", kn: "2. ಮೇಲಿನ ರಾಟೆ", needsReview: true },
  machinePart2Finding: { en: "Rope tension is steady.", kn: "ಹಗ್ಗದ ಬಿಗಿ ಸರಿಯಾಗಿದೆ.", needsReview: true },
  machinePart3Name: { en: "3. Small brass pinion", kn: "3. ಸಣ್ಣ ಹಿತ್ತಾಳೆ ಹಲ್ಲುಚಕ್ರ", needsReview: true },
  machinePart3Finding: {
    en: "Found it! A wooden peg jammed two teeth on this pinion.",
    kn: "ಸಿಕ್ಕಿತು! ಒಂದು ಮರದ ತುಂಡು ಈ ಹಲ್ಲುಚಕ್ರದ ಎರಡು ಹಲ್ಲುಗಳನ್ನು ತಡೆದಿದೆ.",
    needsReview: true,
  },
  machinePart4Name: { en: "4. Upper trough", kn: "4. ಮೇಲಿನ ಕಾಲುವೆ", needsReview: true },
  machinePart4Finding: { en: "Water channel is clear.", kn: "ನೀರಿನ ದಾರಿ ಸ್ವಚ್ಛವಾಗಿದೆ.", needsReview: true },
  sproutsHeading: {
    en: "Your natural strengths so far",
    kn: "ಇದುವರೆಗೆ ಕಂಡ ನಿಮ್ಮ ಸಹಜ ಶಕ್ತಿಗಳು",
    needsReview: true,
  },
  momentsHeading: {
    en: "Moments recorded",
    kn: "ದಾಖಲಾದ ಕ್ಷಣಗಳು",
    needsReview: true,
  },
} as const;

export type ChildPromptKey = keyof typeof CHILD_T_ENTRIES;

// Phase 2 Hindi slot stays intentionally empty so no runtime machine translation is used.
export const CHILD_T: {
  en: Record<ChildPromptKey, string>;
  kn: Record<ChildPromptKey, string>;
  hi: Partial<Record<ChildPromptKey, string>>;
} = {
  en: Object.fromEntries(
    Object.entries(CHILD_T_ENTRIES).map(([k, v]) => [k, v.en]),
  ) as Record<ChildPromptKey, string>,
  kn: Object.fromEntries(
    Object.entries(CHILD_T_ENTRIES).map(([k, v]) => [k, v.kn]),
  ) as Record<ChildPromptKey, string>,
  hi: {},
};

export const CHILD_STRENGTH_KN: Partial<Record<StrengthId, { name: string; phrase: string }>> = {
  cur: {
    name: "ಕುತೂಹಲ ಮತ್ತು ಪ್ರಶ್ನಿಸುವ ಗುಣ",
    phrase: "ವಸ್ತುಗಳು ಹೇಗೆ ಕೆಲಸ ಮಾಡುತ್ತವೆ ಎಂದು ಕೇಳಲು ಮತ್ತು ಪ್ರತಿ ಸುಳಿವನ್ನು ಪರೀಕ್ಷಿಸಲು ನಿಮಗೆ ಇಷ್ಟ.",
  },
  per: {
    name: "ಸತತ ಪ್ರಯತ್ನ ಮತ್ತು ತಾಳ್ಮೆ",
    phrase: "ಸೇತುವೆ ಮುರಿದಾಗ ಅಥವಾ ಸುಳಿವು ತಪ್ಪಿದಾಗ, ನೀವು ನಿಲ್ಲದೆ ಮತ್ತೊಂದು ಹಂತವನ್ನು ಪರೀಕ್ಷಿಸುತ್ತೀರಿ.",
  },
  pla: {
    name: "ಯೋಜನೆ ಮತ್ತು ಕ್ರಮಬದ್ಧತೆ",
    phrase: "ಶುರು ಮಾಡುವ ಮೊದಲು ನೀವು ಮುಂದಾಲೋಚನೆ ಮಾಡಿ ಹಂತಗಳನ್ನು ಕ್ರಮವಾಗಿ ಜೋಡಿಸುತ್ತೀರಿ.",
  },
  dia: {
    name: "ತಪ್ಪು ಗುರುತಿಸುವಿಕೆ",
    phrase: "ಬೇರೆಯವರು ಗಮನಿಸದ ಸಣ್ಣ ತೊಂದರೆ ಅಥವಾ ಮೂಲ ಕಾರಣವನ್ನು ನೀವು ಬೇಗ ಗುರುತಿಸುತ್ತೀರಿ.",
  },
  ide: {
    name: "ಹೊಸ ಆಲೋಚನೆಗಳು",
    phrase: "ಒಂದು ಯೋಜನೆ ನಿಂತಾಗ ನೀವು ಹೊಸ ದಾರಿಗಳು ಮತ್ತು ವಿನ್ಯಾಸಗಳನ್ನು ಸೂಚಿಸುತ್ತೀರಿ.",
  },
  col: {
    name: "ಸಹಕಾರ ಮತ್ತು ಕಾಳಜಿ",
    phrase: "ಯಾರಿಗೆ ಸಹಾಯ ಬೇಕು ಎಂದು ಗಮನಿಸಿ, ಎಲ್ಲರನ್ನೂ ಜೊತೆಗೆ ಕರೆದೊಯ್ಯುತ್ತೀರಿ.",
  },
};

export function getChildText(lang: ChildLanguage, key: ChildPromptKey): string {
  return CHILD_T[lang][key] || CHILD_T.en[key];
}
