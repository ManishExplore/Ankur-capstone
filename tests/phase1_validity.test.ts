import assert from "node:assert/strict";
import {
  CHILD_STRENGTH_KN,
  CHILD_T,
  CHILD_T_ENTRIES,
  getChildText,
} from "../src/data/childTranslations";
import {
  INITIAL_OBSERVATIONS,
  INITIAL_PICKS,
  INITIAL_PLAY_SESSIONS,
  REPORTED_STRENGTHS,
  SHADOW_STRENGTHS,
  STRENGTH_BY_ID,
  STRENGTH_STATUS,
  STUDENTS,
  createInitialState,
  isReported,
} from "../src/data/seedData";
import { formatParentCardWhatsAppMessage } from "../src/services/whatsappClient";
import type { ChoiceCheckRun, Observation, PlayPick } from "../src/types";
import { computeChildDiscProfile } from "../src/utils/discEngine";
import {
  buildBlindTagsCsv,
  buildCodingPackCsv,
  buildFairnessVoiceCsv,
  buildMomentsExportCsv,
  buildRosterMetaCsv,
  cohensKappa,
  computeChoiceShareReport,
  computeCohensKappaFromCsv,
  computeFairnessReport,
  computeWordErrorRate,
  formatWerPlainLanguage,
  parseCsvRows,
} from "../src/utils/phase1Validity";
import {
  EVIDENCE_RULES,
  buildAnonymizedSchoolSnapshot,
  filterReportedObservations,
  getChildGrowthStage,
  ruleBasedAskAnkur,
  ruleBasedGenerateStory,
} from "../src/utils/ruleEngine";

function runTests() {
  // =========================================================================
  // 1. Report 6 strengths; hold 2 in shadow mode (ada, com)
  // =========================================================================
  assert.equal(isReported("ada"), false, "ada must be in shadow mode");
  assert.equal(isReported("com"), false, "com must be in shadow mode");
  for (const id of ["pla", "dia", "per", "cur", "ide", "col"] as const) {
    assert.equal(isReported(id), true, `${id} must be reported in Phase 1`);
  }
  assert.equal(REPORTED_STRENGTHS.length, 6);
  assert.equal(SHADOW_STRENGTHS.length, 2);

  // Teacher raw counts include shadow strengths (e.g., Ananya has com moments, Kavya has ada moments)
  const rawAnanyaCom = getChildGrowthStage(INITIAL_OBSERVATIONS, "ana", "com");
  assert.ok(rawAnanyaCom.count >= 2, "Teacher raw stage keeps ada/com evidence");

  // Parent/Student/Principal filtered observations & stories exclude ada/com
  const filtered = filterReportedObservations(INITIAL_OBSERVATIONS);
  for (const obs of filtered) {
    assert.ok(
      obs.c.every((cid) => cid !== "ada" && cid !== "com"),
      `Filtered observation ${obs.id} must not include shadow strengths`,
    );
  }

  const ananyaObs = INITIAL_OBSERVATIONS.filter((o) => o.sid === "ana");
  const ananyaStory = ruleBasedGenerateStory("Ananya", "en", ananyaObs);
  assert.ok(
    !ananyaStory.headline.includes("Clear Communication") &&
      !ananyaStory.headline.includes("Adaptability"),
    "Parent story headline must exclude shadow strengths",
  );
  assert.ok(
    !ananyaStory.homePrompt.includes("explain a rule of their favorite game"),
    "Parent story home prompt must not select shadow strength com",
  );

  const askRes = ruleBasedAskAnkur("Give me a snapshot of Class 6B", INITIAL_OBSERVATIONS);
  assert.ok(
    !askRes.answer.includes("Communication") && !askRes.answer.includes("Adaptability"),
    "Ask Ankur must exclude shadow strengths",
  );

  const snapshot = buildAnonymizedSchoolSnapshot(INITIAL_OBSERVATIONS);
  assert.equal(Object.keys(snapshot.byStrength).length, 6);
  assert.equal("Clear Communication" in snapshot.byStrength, false);
  assert.equal("Adaptability & Pivoting" in snapshot.byStrength, false);

  const discFiltered = computeChildDiscProfile(INITIAL_OBSERVATIONS, INITIAL_PICKS, "ana");
  const discRaw = computeChildDiscProfile(INITIAL_OBSERVATIONS, INITIAL_PICKS, "ana", {
    includeShadow: true,
  });
  assert.ok(
    discFiltered.evidenceCount < discRaw.evidenceCount,
    "DISC profile excludes shadow evidence by default unless includeShadow=true",
  );

  const waMsg = formatParentCardWhatsAppMessage({
    student: STUDENTS.find((s) => s.id === "ana")!,
    schoolName: "Vidya Niketan",
    observations: ananyaObs,
  });
  assert.ok(
    !waMsg.includes("Clear Communication") && !waMsg.includes("Adaptability"),
    "WhatsApp parent message must exclude shadow strengths",
  );

  // Flipping config dynamically restores all 8
  const originalReported = [...STRENGTH_STATUS.reported];
  const originalShadow = [...STRENGTH_STATUS.shadow];
  try {
    STRENGTH_STATUS.reported = ["pla", "dia", "per", "cur", "ide", "col", "ada", "com"];
    STRENGTH_STATUS.shadow = [];
    assert.equal(isReported("ada"), true);
    assert.equal(isReported("com"), true);
  } finally {
    STRENGTH_STATUS.reported = originalReported;
    STRENGTH_STATUS.shadow = originalShadow;
  }

  // =========================================================================
  // 2. Configurable EVIDENCE_RULES + pseudonymous CSV exports (zero names)
  // =========================================================================
  assert.equal(EVIDENCE_RULES.version, "p1.0");
  assert.equal(getChildGrowthStage(INITIAL_OBSERVATIONS, "mee", "cur").stage, "consistent");
  assert.equal(getChildGrowthStage(INITIAL_OBSERVATIONS, "aar", "pla").stage, "consistent");

  const momentsCsv = buildMomentsExportCsv(INITIAL_OBSERVATIONS, STUDENTS);
  const rosterCsv = buildRosterMetaCsv(STUDENTS);
  assert.ok(momentsCsv.includes("Child 01"));
  assert.ok(momentsCsv.includes("rules_version"));
  assert.ok(momentsCsv.includes("p1.0"));
  assert.ok(rosterCsv.includes("Child 01,6B,emerging,boy,en"));

  for (const s of STUDENTS) {
    assert.equal(momentsCsv.includes(s.name), false, `momentsCsv must not contain name ${s.name}`);
    assert.equal(rosterCsv.includes(s.name), false, `rosterCsv must not contain name ${s.name}`);
    if (s.parentName) {
      assert.equal(
        momentsCsv.includes(s.parentName),
        false,
        `momentsCsv must not contain parentName ${s.parentName}`,
      );
    }
  }
  // No parent free-text
  assert.equal(momentsCsv.includes("broken transistor radio"), false);
  assert.equal(momentsCsv.includes("dosa batter"), false);

  // =========================================================================
  // 3. Blind expert coding pack, re-test pairing, and Cohen's Kappa
  // =========================================================================
  const retestSessions = [
    ...INITIAL_PLAY_SESSIONS,
    {
      ...INITIAL_PLAY_SESSIONS[0],
      id: "sess-103",
      retestOfSessionId: "sess-101",
      wk: 5,
    },
  ];
  const codingCsv = buildCodingPackCsv(retestSessions, STUDENTS);
  const blindTagsCsv = buildBlindTagsCsv(retestSessions, STUDENTS);
  assert.ok(codingCsv.includes("sess-101"));
  assert.ok(codingCsv.includes("sess-103,sess-101"));
  assert.ok(codingCsv.includes("Small brass pinion"));
  assert.ok(codingCsv.includes("[Turn: Child 01]"), "Shared tablet turns use child codes");
  assert.equal(codingCsv.includes("ankur_"), false, "Coding pack stays blind to Ankur tags");
  assert.ok(blindTagsCsv.includes("ankur_dia"));

  // Exact Cohen's kappa check
  assert.equal(cohensKappa([2, 1, 0, 2, 1], [2, 1, 0, 2, 1]), 1);
  // Disagreement matrix test: A=[1,1,0,0,1], B=[1,0,1,0,0] -> Po=2/5=0.4, Pe=(3/5)*(2/5)+(2/5)*(3/5)=0.48 -> kappa = (0.4-0.48)/0.52 = -0.154
  assert.equal(cohensKappa([1, 1, 0, 0, 1], [1, 0, 1, 0, 0]), -0.154);

  const sampleKappaCsv = [
    "session_id,c1_pla,c2_pla,ankur_pla,c1_dia,c2_dia,ankur_dia",
    "s1,2,2,2,2,2,2",
    "s2,1,1,1,1,0,1",
    "s3,0,0,0,0,1,0",
    "s4,2,2,2,2,0,2",
    "s5,1,1,1,0,2,0",
  ].join("\n");
  const kappaRes = computeCohensKappaFromCsv(sampleKappaCsv, INITIAL_PLAY_SESSIONS);
  const plaRow = kappaRes.find((r) => r.strengthId === "pla")!;
  const diaRow = kappaRes.find((r) => r.strengthId === "dia")!;
  assert.equal(plaRow.c1VsC2, 1);
  assert.equal(plaRow.status, "target");
  assert.ok((diaRow.c1VsC2 ?? 1) < 0.4, "Disagreeing coders should trigger rethink status");
  assert.equal(diaRow.status, "rethink");

  // =========================================================================
  // 4. Choice pre-test and Choice Share report (>70% rewrite, >85% do not use)
  // =========================================================================
  const skewedChecks: ChoiceCheckRun[] = Array.from({ length: 8 }, (_, idx) => ({
    id: `cc-${idx}`,
    mid: "rescue",
    stepKey: "rescue_step1",
    optionKey: "compare_roads",
    optionLabel: "Compare all 4 valley roads first",
    language: "en",
    ts: "11:00",
  }));
  const twoOther: ChoiceCheckRun[] = [
    {
      id: "cc-8",
      mid: "rescue",
      stepKey: "rescue_step1",
      optionKey: "supply_order",
      optionLabel: "List supply checklist and boat order",
      language: "en",
      ts: "11:01",
    },
    {
      id: "cc-9",
      mid: "rescue",
      stepKey: "rescue_step1",
      optionKey: "supply_order",
      optionLabel: "List supply checklist and boat order",
      language: "en",
      ts: "11:02",
    },
  ];
  const emptyPicks: PlayPick[] = [];
  const report80 = computeChoiceShareReport(emptyPicks, [...skewedChecks, ...twoOther]);
  const step1_80 = report80.find((r) => r.stepKey === "rescue_step1")!;
  assert.equal(step1_80.options[0].pct, 80);
  assert.equal(step1_80.options[0].flag, "rewrite");

  const report90 = computeChoiceShareReport(emptyPicks, [
    ...skewedChecks,
    {
      id: "cc-extra",
      mid: "rescue",
      stepKey: "rescue_step1",
      optionKey: "compare_roads",
      optionLabel: "Compare all 4 valley roads first",
      language: "en",
      ts: "11:03",
    },
    twoOther[0],
  ]);
  const step1_90 = report90.find((r) => r.stepKey === "rescue_step1")!;
  assert.equal(step1_90.options[0].pct, 90);
  assert.equal(step1_90.options[0].flag, "do_not_use");

  // =========================================================================
  // 5. Persistence wording (behaviour-only, no self-rating anywhere)
  // =========================================================================
  const perDef = STRENGTH_BY_ID.per;
  assert.ok(perDef.cue.toLowerCase().includes("behaviour") || perDef.cue.toLowerCase().includes("setback"));
  assert.ok(!perDef.childFriendly.toLowerCase().includes("rate yourself"));
  for (const entry of Object.values(CHILD_T_ENTRIES)) {
    assert.equal(entry.en.toLowerCase().includes("rate yourself"), false);
    assert.equal(entry.en.toLowerCase().includes("how persistent are you"), false);
  }

  // =========================================================================
  // 6. Fairness report (<3 suppression, >1.5x gap flagging, familiarity check)
  // =========================================================================
  const baseFairness = computeFairnessReport(INITIAL_OBSERVATIONS, INITIAL_PICKS, STUDENTS);
  const langDim = baseFairness.find((d) => d.dimension === "homeLanguage")!;
  const hiGroup = langDim.groups.find((g) => g.groupKey === "hi")!;
  assert.equal(hiGroup.tooFew, true, "Hindi home group has 2 children (<3) and must be suppressed");

  const fairnessCsv = buildFairnessVoiceCsv(
    INITIAL_OBSERVATIONS,
    INITIAL_PICKS,
    STUDENTS,
    createInitialState().voiceChecks,
  );
  assert.ok(fairnessCsv.includes("too_few_to_compare"));
  assert.ok(fairnessCsv.includes("suppressed"));

  // Engineered >1.5x gender gap (boost girls heavily)
  const girlHeavyObs: Observation[] = [
    ...INITIAL_OBSERVATIONS,
    ...STUDENTS.filter((s) => s.gender === "girl").flatMap((g, idx): Observation[] => [
      { id: `eng-1-${idx}`, sid: g.id, c: ["cur"], ctx: "class", text: "test", sig: "can", status: "confirmed", when: "wk7", wk: 7, by: "teacher", seq: 1 },
      { id: `eng-2-${idx}`, sid: g.id, c: ["pla"], ctx: "play", text: "test", sig: "can", status: "confirmed", when: "wk7", wk: 7, by: "playlab", seq: 2 },
    ]),
  ];
  const gappedFairness = computeFairnessReport(girlHeavyObs, INITIAL_PICKS, STUDENTS);
  const genderDim = gappedFairness.find((d) => d.dimension === "gender")!;
  assert.equal(genderDim.flaggedGap, true, "Engineered >1.5x gender gap must be flagged");

  // =========================================================================
  // 7. Kannada & English prompts for children (with Phase 2 hi empty)
  // =========================================================================
  const keys = Object.keys(CHILD_T_ENTRIES) as (keyof typeof CHILD_T_ENTRIES)[];
  assert.ok(keys.length >= 25);
  for (const k of keys) {
    assert.ok(CHILD_T.en[k].length > 0, `Missing en translation for ${k}`);
    assert.ok(CHILD_T.kn[k].length > 0, `Missing kn translation for ${k}`);
    assert.equal(CHILD_T_ENTRIES[k].needsReview, true, `needsReview expected on ${k}`);
  }
  assert.equal(Object.keys(CHILD_T.hi).length, 0, "Phase 2 Hindi slot must stay empty");
  assert.equal(getChildText("kn", "rescueTitle"), CHILD_T.kn.rescueTitle);
  assert.equal(Object.keys(CHILD_STRENGTH_KN).length, 6);

  // =========================================================================
  // 8. Pure-TS Word Error Rate (WER)
  // =========================================================================
  const exactWer = computeWordErrorRate("She tested three bridge joints", "She tested three bridge joints");
  assert.equal(exactWer.wer, 0);
  assert.equal(exactWer.wordCount, 5);

  const subWer = computeWordErrorRate("Check every valley road", "Check any valley road");
  assert.equal(subWer.wordCount, 4);
  assert.equal(subWer.edits, 1);
  assert.equal(subWer.wer, 0.25);
  assert.ok(formatWerPlainLanguage(0.25, 4).includes("About 1 in 4 words needed correcting"));

  const parsedCheck = parseCsvRows(momentsCsv);
  assert.ok(parsedCheck.rows.length > 0);

  console.log("ALL PHASE 1 VALIDITY CHECKS PASSED (8/8 items verified).");
}

runTests();
