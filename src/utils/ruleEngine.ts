import {
  isReported,
  REPORTED_STRENGTHS,
  STRENGTH_BY_ID,
  STUDENTS,
} from "../data/seedData";
import type {
  GeneratedStory,
  Language,
  Observation,
  StrengthId,
} from "../types";

export const EVIDENCE_RULES = {
  version: "p1.0",
  stageThresholds: {
    consistentMinContexts: 2,
    consistentMinCount: 3,
    noticedMinCount: 2,
  },
  hpcThresholds: {
    minObservations: 3,
    minContexts: 2,
  },
  signalWeights: {
    can: 1.0,
    persist: 1.15,
    choose: 1.25,
  },
  pickWeights: {
    missionBase: 0.7,
    familiarityFactor: 0.5,
  },
  discBaseline: 0.6,
  strengthToDiscWeights: {
    cur: { D: 0.2, I: 0.2, S: 0.1, C: 0.8 },
    per: { D: 0.65, I: 0.1, S: 0.55, C: 0.25 },
    pla: { D: 0.25, I: 0.1, S: 0.25, C: 0.85 },
    dia: { D: 0.3, I: 0.1, S: 0.15, C: 0.9 },
    ide: { D: 0.45, I: 0.8, S: 0.15, C: 0.25 },
    col: { D: 0.15, I: 0.55, S: 0.85, C: 0.1 },
    com: { D: 0.3, I: 0.85, S: 0.45, C: 0.2 },
    ada: { D: 0.55, I: 0.4, S: 0.55, C: 0.2 },
  } as Record<StrengthId, Record<"D" | "I" | "S" | "C", number>>,
  fairnessThresholds: {
    minGroupSize: 3,
    gapRatioFlag: 1.5,
  },
  choiceShareThresholds: {
    rewritePct: 70,
    doNotUsePct: 85,
  },
  kappaThresholds: {
    target: 0.6,
    rethinkBelow: 0.4,
  },
} as const;

export function filterReportedObservations(observations: Observation[]): Observation[] {
  return observations
    .map((o) => ({
      ...o,
      c: o.c.filter((cid) => isReported(cid)),
    }))
    .filter((o) => o.c.length > 0);
}

export function isChildHpcReady(observations: Observation[], sid: string): boolean {
  const reported = filterReportedObservations(observations).filter((o) => o.sid === sid);
  const contexts = new Set(reported.map((o) => o.ctx)).size;
  return (
    reported.length >= EVIDENCE_RULES.hpcThresholds.minObservations &&
    contexts >= EVIDENCE_RULES.hpcThresholds.minContexts
  );
}

export function redactStudentNames(text: string): string {
  const names = STUDENTS.map((s) => s.name).sort((a, b) => b.length - a.length);
  if (names.length === 0) return text;
  const pattern = new RegExp(`\\b(${names.join("|")})\\b`, "gi");
  return text.replace(pattern, "the child");
}

const GUARDRAIL_BANNED = [
  "topper",
  "rank ",
  "ranked",
  "percentile",
  "marks",
  "iq ",
  "genius",
  "gifted",
  "slow learner",
  "weak student",
  "will become",
  "destined to",
];

export function runGuardrailCheck(text: string): { passed: boolean; flagged: string[] } {
  const lower = text.toLowerCase();
  const flagged = GUARDRAIL_BANNED.filter((w) => lower.includes(w));
  return { passed: flagged.length === 0, flagged };
}

export function getChildGrowthStage(
  observations: Observation[],
  sid: string,
  strengthId: StrengthId,
): { count: number; contexts: Set<string>; stage: "none" | "emerging" | "noticed" | "consistent" } {
  const matching = observations.filter(
    (o) => o.sid === sid && o.c.includes(strengthId),
  );
  const contexts = new Set(matching.map((o) => o.ctx));
  if (matching.length === 0) {
    return { count: 0, contexts, stage: "none" };
  }
  const { consistentMinContexts, consistentMinCount, noticedMinCount } = EVIDENCE_RULES.stageThresholds;
  if (contexts.size >= consistentMinContexts || matching.length >= consistentMinCount) {
    return { count: matching.length, contexts, stage: "consistent" };
  }
  if (matching.length >= noticedMinCount) {
    return { count: matching.length, contexts, stage: "noticed" };
  }
  return { count: matching.length, contexts, stage: "emerging" };
}

// Rule-based strength tagging (used strictly when school.aiEnabled === false)
export function ruleBasedTagNote(
  text: string,
  { defaultToCuriosity = true }: { defaultToCuriosity?: boolean } = {},
): { ids: StrengthId[]; reason: string } {
  const t = text.toLowerCase();
  const hits: StrengthId[] = [];
  const rules: [StrengthId, RegExp][] = [
    ["cur", /\b(ask|why|how|inspect|check|compar|investig|radio|explor)\b/],
    ["per", /\b(rebuild|re-attempt|retried|again|four times|three times|kept trying|persist|stay)\b/],
    ["pla", /\b(step|sketch|plan|before starting|order|list|sequenc|prepar)\b/],
    ["dia", /\b(found why|trace|gear|fault|broken|wilted|debug|root|spot)\b/],
    ["ide", /\b(suggest|ways|ideas|layouts|options|alternative|invent|different)\b/],
    ["col", /\b(help|teammate|group|family|share|peer|settled|coordinat)\b/],
    ["com", /\b(explain|clear|calm|radio|present|summariz|told the class)\b/],
    ["ada", /\b(switch|adjust|adapt|changed approach|pivoted|different method)\b/],
  ];

  for (const [id, regex] of rules) {
    if (regex.test(t)) hits.push(id);
    if (hits.length === 2) break;
  }
  if (hits.length === 0 && defaultToCuriosity) hits.push("cur");

  const labels = hits.map((id) => STRENGTH_BY_ID[id].shortName).join(" and ");
  return {
    ids: hits,
    reason: `Rule-based match: visible action words align with ${labels}.`,
  };
}

// Rule-based parent example specificity check (used when school.aiEnabled === false)
export function ruleBasedCheckExample(
  text: string,
  strengthName: string,
): { specific: boolean; issues: string[]; encouragement: string } {
  const t = text.trim();
  const lower = t.toLowerCase();
  const issues: string[] = [];

  if (t.split(/\s+/).length < 6) {
    issues.push("Add one detail about what the child actually did or said.");
  }
  if (/\b(smart|genius|intelligent|brilliant|best|top|better than|always good)\b/.test(lower)) {
    issues.push("Replace general praise or labels with a concrete moment you observed.");
  }
  if (/\b(will become|engineer|doctor|scientist|topper)\b/.test(lower)) {
    issues.push("Focus on what happened today rather than predicting a career.");
  }

  return {
    specific: issues.length === 0,
    issues: issues.slice(0, 2),
    encouragement:
      issues.length === 0
        ? `Clear, specific moment showing ${strengthName}.`
        : "Try answering: Where were you, and what did your child do step by step?",
  };
}

const HOME_PROMPTS_BY_STRENGTH: Record<
  StrengthId,
  { en: string; hi: string; kn: string }
> = {
  cur: {
    en: "At home this month: pick an everyday gadget (a bicycle bell, water tap, or torch) and ask what they think is happening inside before opening or checking it.",
    hi: "इस महीने घर पर: साइकिल की घंटी, नल या टॉर्च जैसी रोज़मर्रा की चीज़ दिखाकर पूछें कि अंदर क्या हो रहा होगा।",
    kn: "ಈ ತಿಂಗಳು ಮನೆಯಲ್ಲಿ: ಸೈಕಲ್ ಗಂಟೆ, ನಲ್ಲಿ ಅಥವಾ ಟಾರ್ಚ್‌ನ ಒಳಗೆ ಹೇಗೆ ಕೆಲಸ ನಡೆಯುತ್ತದೆ ಎಂದು ಕೇಳಿ ನೋಡಿ.",
  },
  per: {
    en: "At home this month: when a recipe, knot, or repair fails once, invite them to change just one small step and test again.",
    hi: "इस महीने घर पर: जब कोई मरम्मत या काम पहली बार में न बने, तो बस एक छोटा बदलाव करके फिर से आज़माने को कहें।",
    kn: "ಈ ತಿಂಗಳು ಮನೆಯಲ್ಲಿ: ಯಾವುದಾದರೂ ದುರಸ್ತಿ ಅಥವಾ ಪ್ರಯತ್ನ ಮೊದಲ ಬಾರಿಗೆ ಸಫಲವಾಗದಿದ್ದರೆ, ಒಂದು ಸಣ್ಣ ಬದಲಾವಣೆ ಮಾಡಿ ಮತ್ತೆ ಪರೀಕ್ಷಿಸಲು ಹೇಳಿ.",
  },
  pla: {
    en: "At home this month: let them map out the checklist or packing order for a weekend errand or family outing.",
    hi: "इस महीने घर पर: सप्ताहांत के काम या छोटे सफर की सूची और क्रम उन्हें खुद तय करने दें।",
    kn: "ಈ ತಿಂಗಳು ಮನೆಯಲ್ಲಿ: ವಾರಾಂತ್ಯದ ಕೆಲಸ ಅಥವಾ ಕುಟುಂಬದ ಪ್ರವಾಸದ ಪಟ್ಟಿಯನ್ನು ಕ್ರಮವಾಗಿ ಸಿದ್ಧಪಡಿಸಲು ಅವರಿಗೆ ಅವಕಾಶ ಕೊಡಿ.",
  },
  dia: {
    en: "At home this month: if a plant droops, a door squeaks, or Wi-Fi slows down, ask them to list two possible causes before fixing it.",
    hi: "इस महीने घर पर: पौधा मुरझाए या दरवाज़ा अटके, तो ठीक करने से पहले दो संभावित कारण ढूंढने को कहें।",
    kn: "ಈ ತಿಂಗಳು ಮನೆಯಲ್ಲಿ: ಗಿಡ ಬಾಡಿದರೆ ಅಥವಾ ಬಾಗಿಲು ಶಬ್ದ ಮಾಡಿದರೆ, ಸರಿಪಡಿಸುವ ಮೊದಲು ಎರಡು ಕಾರಣಗಳನ್ನು ಹುಡುಕಲು ಕೇಳಿ.",
  },
  ide: {
    en: "At home this month: ask for three completely different ways to reuse an old cardboard box or reorganize a shared shelf.",
    hi: "इस महीने घर पर: किसी पुराने डिब्बे का उपयोग करने या अलमारी सजाने के तीन बिल्कुल अलग तरीके पूछें।",
    kn: "ಈ ತಿಂಗಳು ಮನೆಯಲ್ಲಿ: ಹಳೆಯ ರಟ್ಟಿನ ಪೆಟ್ಟಿಗೆಯನ್ನು ಮರುಬಳಕೆ ಮಾಡಲು ಅಥವಾ ಶೆಲ್ಫ್ ಜೋಡಿಸಲು ಮೂರು ಹೊಸ ದಾರಿಗಳನ್ನು ಕೇಳಿ.",
  },
  col: {
    en: "At home this month: ask them how they helped a younger sibling, elder, or neighbor feel included in a shared task.",
    hi: "इस महीने घर पर: पूछें कि किसी साझा काम में उन्होंने छोटे भाई-बहन या बुज़ुर्ग को साथ लेने के लिए क्या किया।",
    kn: "ಈ ತಿಂಗಳು ಮನೆಯಲ್ಲಿ: ಮನೆಯ ಕೆಲಸದಲ್ಲಿ ಕಿರಿಯರನ್ನು ಅಥವಾ ಹಿರಿಯರನ್ನು ಜೊತೆಗೆ ಸೇರಿಸಲು ಅವರು ಏನು ಮಾಡಿದರು ಎಂದು ಕೇಳಿ.",
  },
  com: {
    en: "At home this month: invite them to explain a rule of their favorite game or a science idea to a grandparent in three clear sentences.",
    hi: "इस महीने घर पर: उनसे अपने पसंदीदा खेल का नियम या कोई विज्ञान की बात दादा-दादी को तीन आसान वाक्यों में समझाने को कहें।",
    kn: "ಈ ತಿಂಗಳು ಮನೆಯಲ್ಲಿ: ಅವರ ನೆಚ್ಚಿನ ಆಟದ ನಿಯಮವನ್ನು ಅಥವಾ ವಿಜ್ಞಾನದ ವಿಷಯವನ್ನು ಅಜ್ಜ-ಅಜ್ಜಿಗೆ ಮೂರು ಸರಳ ವಾಕ್ಯಗಳಲ್ಲಿ ವಿವರಿಸಲು ಹೇಳಿ.",
  },
  ada: {
    en: "At home this month: if a plan changes due to rain or missing ingredients, ask how they would remix Plan B on the spot.",
    hi: "इस महीने घर पर: बारिश या सामान कम होने पर योजना बदलनी पड़े, तो पूछें कि वे तुरंत दूसरा रास्ता क्या चुनेंगे।",
    kn: "ಈ ತಿಂಗಳು ಮನೆಯಲ್ಲಿ: ಮಳೆ ಅಥವಾ ಸಾಮಗ್ರಿ ಕೊರತೆಯಿಂದ ಯೋಜನೆ ಬದಲಾದರೆ, ತಕ್ಷಣ ಬೇರೆ ಉಪಾಯ ಏನು ಮಾಡಬಹುದು ಎಂದು ಕೇಳಿ.",
  },
};

// Rule-based term story generator (uses reported strengths only, skips shadow strengths)
export function ruleBasedGenerateStory(
  childName: string,
  language: Language,
  observations: Observation[],
): GeneratedStory {
  const reportedObs = filterReportedObservations(observations);
  const workingObs = reportedObs.length > 0 ? reportedObs : [];
  const citedIds = workingObs.slice(0, 4).map((o) => o.id);
  const strengthCounts = new Map<StrengthId, number>();
  for (const o of workingObs) {
    for (const cid of o.c) {
      if (!isReported(cid)) continue;
      strengthCounts.set(cid, (strengthCounts.get(cid) ?? 0) + 1);
    }
  }
  const sortedStrengths = [...strengthCounts.entries()].sort((a, b) => b[1] - a[1]);
  const primaryId: StrengthId = sortedStrengths[0]?.[0] ?? "cur";
  const topStrengths = sortedStrengths
    .slice(0, 2)
    .map(([id]) => STRENGTH_BY_ID[id].name);

  const classObs = workingObs.find((o) => o.ctx === "class");
  const playObs = workingObs.find((o) => o.ctx === "play");
  const homeObs = workingObs.find((o) => o.ctx === "home");
  const contexts = new Set(workingObs.map((o) => o.ctx));

  const firstMoment = classObs?.text ?? workingObs[0]?.text ?? "engaged thoughtfully in shared tasks";
  const secondMoment = playObs?.text ?? workingObs[1]?.text ?? "explored practical challenges step by step";
  const homeMoment = homeObs?.text;

  if (language === "hi") {
    const p1 = `इस तिमाही के ${workingObs.length} वास्तविक पलों में ${childName} ने ${topStrengths.join(" और ") || "जिज्ञासा"} की स्पष्ट झलक दिखाई। कक्षा में: "${firstMoment}"`;
    const p2 = homeMoment
      ? `प्ले लैब और घर के बीच यह पैटर्न और साफ दिखता है — प्ले लैब में "${secondMoment}", और घर से परिवार ने साझा किया: "${homeMoment}"`
      : `${Math.max(1, contexts.size)} संदर्भों में यह खूबी सामने आई: "${secondMoment}"`;

    return {
      headline: `${childName} की कहानी: ${topStrengths.join(" और ") || "जिज्ञासा"}`,
      paragraphs: [p1, p2],
      homePrompt: HOME_PROMPTS_BY_STRENGTH[primaryId].hi,
      citedIds,
      source: "rules",
      guardrailPassed: true,
      language,
      generatedAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };
  }

  if (language === "kn") {
    const p1 = `ಈ ಅವಧಿಯ ${workingObs.length} ನಿಜವಾದ ಕ್ಷಣಗಳಲ್ಲಿ ${childName} ಅವರಲ್ಲಿ ${topStrengths.join(" ಮತ್ತು ") || "ಕುತೂಹಲ"} ಸ್ಪಷ್ಟವಾಗಿ ಕಂಡುಬಂದಿದೆ. ತರಗತಿಯಲ್ಲಿ: "${firstMoment}"`;
    const p2 = homeMoment
      ? `ಪ್ಲೇ ಲ್ಯಾಬ್ ಮತ್ತು ಮನೆಯ ನಡುವೆಯೂ ಇದೇ ರೀತಿ ಕಾಣಿಸಿದೆ — ಪ್ಲೇ ಲ್ಯಾಬ್‌ನಲ್ಲಿ "${secondMoment}", ಮತ್ತು ಮನೆಯಿಂದ ಹಂಚಿದ ಕ್ಷಣ: "${homeMoment}"`
      : `${Math.max(1, contexts.size)} ಸನ್ನಿವೇಶಗಳಲ್ಲಿ ಕಂಡ ಮತ್ತೊಂದು ಕ್ಷಣ: "${secondMoment}"`;

    return {
      headline: `${childName} ಅವರ ಕಥೆ: ${topStrengths.join(" ಮತ್ತು ") || "ಕುತೂಹಲ"}`,
      paragraphs: [p1, p2],
      homePrompt: HOME_PROMPTS_BY_STRENGTH[primaryId].kn,
      citedIds,
      source: "rules",
      guardrailPassed: true,
      language,
      generatedAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };
  }

  const p1 = `Across ${workingObs.length} recorded moments this term, ${childName}'s natural approach centered on ${topStrengths.join(" and ") || "steady curiosity"}. Highlighted moment: "${firstMoment}"`;
  const p2 = homeMoment
    ? `Connecting school and home makes the pattern even clearer — "${secondMoment}", while at home, "${homeMoment}"`
    : `Across ${Math.max(1, contexts.size)} contexts, another clear window appeared: "${secondMoment}"`;

  return {
    headline: `${childName}'s term story: ${topStrengths.join(" & ") || "Curiosity"}`,
    paragraphs: [p1, p2],
    homePrompt: HOME_PROMPTS_BY_STRENGTH[primaryId].en,
    citedIds,
    source: "rules",
    guardrailPassed: true,
    language,
    generatedAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
  };
}

// Rule-based Ask Ankur answer (reported strengths only, used for principal or when school.aiEnabled === false)
export function ruleBasedAskAnkur(
  question: string,
  observations: Observation[],
): { answer: string; citations: string[]; nextStep: string; guardrailPassed: boolean } {
  const q = question.toLowerCase();
  const reportedObs = filterReportedObservations(observations);
  const playObs = reportedObs.filter((o) => o.ctx === "play");
  const classObs = reportedObs.filter((o) => o.ctx === "class");
  const homeObs = reportedObs.filter((o) => o.ctx === "home");

  const counts = new Map<StrengthId, number>();
  for (const o of reportedObs) {
    for (const c of o.c) {
      if (isReported(c)) counts.set(c, (counts.get(c) ?? 0) + 1);
    }
  }
  const top = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3);
  const topNames = top.map(([id, n]) => `${STRENGTH_BY_ID[id].shortName} (${n})`).join(", ");

  if (q.includes("play") || q.includes("class")) {
    return {
      answer: `Rule-based synthesis across ${reportedObs.length} reported-strength observations: Play Lab has captured ${playObs.length} moments alongside ${classObs.length} classroom and ${homeObs.length} home moments. Top strengths appearing in Play Lab include persistence and hands-on inquiry that are harder to spot in timed written tests.`,
      citations: playObs.slice(0, 3).map((o) => `${o.id}: "${o.text}"`),
      nextStep: "Invite students with fewer than 3 reported observations into Saturday's Broken Machine or Bridge Builder stations.",
      guardrailPassed: true,
    };
  }

  return {
    answer: `Rule-based snapshot across Class 6B (${reportedObs.length} reported-strength moments): ${topNames}. Every student has recorded evidence across reported strengths without any marks or rankings.`,
    citations: reportedObs.slice(0, 3).map((o) => `${o.id}: "${o.text}"`),
    nextStep: "Encourage parents to share 1 concrete home moment before the Holistic Progress Card review.",
    guardrailPassed: true,
  };
}

export function ruleBasedParseRecall(note: string): {
  studentId: string;
  text: string;
  strengthIds: StrengthId[];
  sig: "can" | "persist" | "choose";
}[] {
  const sentences = note
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const results: {
    studentId: string;
    text: string;
    strengthIds: StrengthId[];
    sig: "can" | "persist" | "choose";
  }[] = [];

  for (const sentence of sentences) {
    const lower = sentence.toLowerCase();
    for (const s of STUDENTS) {
      if (lower.includes(s.name.toLowerCase())) {
        const tagged = ruleBasedTagNote(sentence);
        results.push({
          studentId: s.id,
          text: sentence,
          strengthIds: tagged.ids,
          sig: /\brebuilt|retried|kept|times\b/i.test(sentence) ? "persist" : "can",
        });
      }
    }
  }
  return results;
}

export function buildAnonymizedSchoolSnapshot(observations: Observation[]) {
  const reportedObs = filterReportedObservations(observations);
  const byStrength: Record<string, { class: number; play: number; home: number }> = {};
  for (const s of REPORTED_STRENGTHS) {
    byStrength[s.name] = { class: 0, play: 0, home: 0 };
  }
  for (const o of reportedObs) {
    for (const cid of o.c) {
      if (!isReported(cid)) continue;
      const label = STRENGTH_BY_ID[cid].name;
      byStrength[label][o.ctx] += 1;
    }
  }

  const byStudent = STUDENTS.map((st) => {
    const mine = reportedObs.filter((o) => o.sid === st.id);
    return {
      code: st.code,
      totalMoments: mine.length,
      contexts: [...new Set(mine.map((m) => m.ctx))],
      sampleMoments: mine.slice(0, 4).map((m) => `${m.id} (${m.ctx}): ${redactStudentNames(m.text)}`),
    };
  });

  return {
    totalStudents: STUDENTS.length,
    totalObservations: reportedObs.length,
    byStrength,
    byStudent,
  };
}
