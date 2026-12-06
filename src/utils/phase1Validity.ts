import {
  isReported,
  MISSION_CHOICE_ITEMS,
  REPORTED_STRENGTHS,
  STUDENT_BY_ID,
} from "../data/seedData";
import type {
  ChoiceCheckRun,
  Observation,
  PlayPick,
  PlaySessionRecord,
  StrengthId,
  Student,
  VoiceCheckRecord,
} from "../types";
import { EVIDENCE_RULES, filterReportedObservations, getChildGrowthStage } from "./ruleEngine";

function csvCell(val: unknown): string {
  const s = String(val ?? "");
  if (s.includes(",") || s.includes('"') || s.includes("\n")) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function toCsv(headers: string[], rows: unknown[][]): string {
  return [
    headers.map(csvCell).join(","),
    ...rows.map((r) => r.map(csvCell).join(",")),
  ].join("\n");
}

export function downloadCsvFile(filename: string, csvContent: string): void {
  if (typeof document === "undefined") return;
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// Item 2: Pseudonymous Moments Export CSV (NO names, NO parent free-text)
export function buildMomentsExportCsv(
  observations: Observation[],
  students: Student[],
): string {
  const byId = Object.fromEntries(students.map((s) => [s.id, s]));
  const headers = [
    "observation_id",
    "child_code",
    "section",
    "strength",
    "reported_in_phase1",
    "signal",
    "context",
    "observer_type",
    "team",
    "familiar",
    "week",
    "mission_or_challenge",
    "rules_version",
    "computed_stage",
  ];

  const rows: unknown[][] = [];
  for (const obs of observations) {
    const st = byId[obs.sid];
    const observerType =
      obs.observerType ??
      (obs.by === "playlab" ? "tablet" : obs.by === "parent" ? "parent" : "teacher");
    for (const cid of obs.c) {
      const stageInfo = getChildGrowthStage(observations, obs.sid, cid);
      rows.push([
        obs.id,
        st?.code ?? obs.sid,
        st?.classLabel ?? "6B",
        cid,
        isReported(cid) ? "yes" : "shadow",
        obs.sig,
        obs.ctx,
        observerType,
        obs.isTeam ? "yes" : "no",
        obs.isFamiliar ? "yes" : "no",
        obs.wk,
        obs.missionId ?? (obs.ctx === "play" ? "playlab" : obs.ctx),
        obs.rulesVersion ?? EVIDENCE_RULES.version,
        stageInfo.stage,
      ]);
    }
  }
  return toCsv(headers, rows);
}

// Item 2: Pseudonymous Roster Metadata CSV (NO names, NO parent contacts)
export function buildRosterMetaCsv(students: Student[]): string {
  const headers = ["child_code", "section", "marks_band", "gender", "home_language"];
  const rows = students.map((s) => [
    s.code,
    s.classLabel,
    s.marksBand,
    s.gender,
    s.homeLanguage,
  ]);
  return toCsv(headers, rows);
}

// Item 3: Blind Expert Coding Pack CSV (no Ankur computed tags in this file!)
export function buildCodingPackCsv(
  sessions: PlaySessionRecord[],
  students: Student[],
): string {
  const byId = Object.fromEntries(students.map((s) => [s.id, s]));
  const reportedIds = REPORTED_STRENGTHS.map((s) => s.id);
  const headers = [
    "session_id",
    "retest_of_session_id",
    "child_code",
    "task",
    "shared_tablet",
    "language",
    "action_sequence",
    ...reportedIds.map((id) => `c1_${id}`),
    ...reportedIds.map((id) => `c2_${id}`),
    "notes",
  ];

  const rows = sessions.map((sess) => {
    const childCode = byId[sess.sid]?.code ?? sess.sid;
    const actionSeq = sess.events
      .map((ev) => {
        const turnCode = byId[ev.turnStudentId]?.code ?? ev.turnStudentId;
        const turnPrefix = sess.sharedTablet ? `[Turn: ${turnCode}] ` : "";
        return `+${ev.offsetSec}s ${turnPrefix}${ev.actionType}: ${ev.detail}`;
      })
      .join(" | ");
    return [
      sess.id,
      sess.retestOfSessionId ?? "",
      childCode,
      sess.mid,
      sess.sharedTablet ? "yes" : "no",
      sess.language,
      actionSeq,
      ...reportedIds.map(() => ""),
      ...reportedIds.map(() => ""),
      "",
    ];
  });

  return toCsv(headers, rows);
}

// Item 3: Separate file containing Ankur's computed 0/1/2 tags per session
export function buildBlindTagsCsv(
  sessions: PlaySessionRecord[],
  students: Student[],
): string {
  const byId = Object.fromEntries(students.map((s) => [s.id, s]));
  const reportedIds = REPORTED_STRENGTHS.map((s) => s.id);
  const headers = [
    "session_id",
    "retest_of_session_id",
    "child_code",
    "task",
    ...reportedIds.map((id) => `ankur_${id}`),
  ];
  const rows = sessions.map((sess) => [
    sess.id,
    sess.retestOfSessionId ?? "",
    byId[sess.sid]?.code ?? sess.sid,
    sess.mid,
    ...reportedIds.map((id) => sess.computedTags[id] ?? 0),
  ]);
  return toCsv(headers, rows);
}

// CSV parser supporting quoted fields
export function parseCsvRows(csvText: string): { headers: string[]; rows: Record<string, string>[] } {
  const lines: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < csvText.length; i++) {
    const ch = csvText[i];
    if (ch === '"') {
      if (inQuotes && csvText[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if ((ch === "\n" || ch === "\r") && !inQuotes) {
      if (ch === "\r" && csvText[i + 1] === "\n") i += 1;
      if (current.trim().length > 0) lines.push(current);
      current = "";
    } else {
      current += ch;
    }
  }
  if (current.trim().length > 0) lines.push(current);
  if (lines.length === 0) return { headers: [], rows: [] };

  const splitRow = (line: string): string[] => {
    const cells: string[] = [];
    let cell = "";
    let q = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (q && line[i + 1] === '"') {
          cell += '"';
          i += 1;
        } else {
          q = !q;
        }
      } else if (ch === "," && !q) {
        cells.push(cell.trim());
        cell = "";
      } else {
        cell += ch;
      }
    }
    cells.push(cell.trim());
    return cells;
  };

  const headers = splitRow(lines[0]);
  const rows = lines.slice(1).map((line) => {
    const vals = splitRow(line);
    const obj: Record<string, string> = {};
    headers.forEach((h, idx) => {
      obj[h] = vals[idx] ?? "";
    });
    return obj;
  });
  return { headers, rows };
}

export function cohensKappa(a: number[], b: number[]): number | null {
  const n = Math.min(a.length, b.length);
  if (n === 0) return null;

  const categories = Array.from(new Set([...a.slice(0, n), ...b.slice(0, n)]));
  let agree = 0;
  for (let i = 0; i < n; i++) {
    if (a[i] === b[i]) agree += 1;
  }
  const po = agree / n;

  let pe = 0;
  for (const cat of categories) {
    const countA = a.slice(0, n).filter((x) => x === cat).length;
    const countB = b.slice(0, n).filter((x) => x === cat).length;
    pe += (countA / n) * (countB / n);
  }

  if (1 - pe <= 1e-9) {
    return po === 1 ? 1 : 0;
  }
  return Number(((po - pe) / (1 - pe)).toFixed(3));
}

export interface KappaRowResult {
  strengthId: StrengthId;
  strengthName: string;
  n: number;
  c1VsC2: number | null;
  c1VsAnkur: number | null;
  c2VsAnkur: number | null;
  status: "target" | "borderline" | "rethink" | "insufficient";
}

export function computeCohensKappaFromCsv(
  csvText: string,
  sessions: PlaySessionRecord[],
): KappaRowResult[] {
  const { rows } = parseCsvRows(csvText);
  const bySession = new Map(sessions.map((s) => [s.id, s]));

  return REPORTED_STRENGTHS.map((str) => {
    const c1Vals: number[] = [];
    const c2Vals: number[] = [];
    const ankurC1Vals: number[] = [];
    const ankurC2Vals: number[] = [];

    for (const row of rows) {
      const c1Raw = row[`c1_${str.id}`];
      const c2Raw = row[`c2_${str.id}`];
      const c1 = c1Raw !== "" && !Number.isNaN(Number(c1Raw)) ? Number(c1Raw) : null;
      const c2 = c2Raw !== "" && !Number.isNaN(Number(c2Raw)) ? Number(c2Raw) : null;

      const sess = bySession.get(row.session_id);
      const ankurVal =
        row[`ankur_${str.id}`] !== undefined && row[`ankur_${str.id}`] !== ""
          ? Number(row[`ankur_${str.id}`])
          : (sess?.computedTags[str.id] ?? 0);

      if (c1 !== null && c2 !== null) {
        c1Vals.push(c1);
        c2Vals.push(c2);
      }
      if (c1 !== null) {
        ankurC1Vals.push(c1);
      }
      if (c2 !== null) {
        ankurC2Vals.push(c2);
      }
      void ankurVal;
    }

    // Re-collect aligned arrays against Ankur tags
    const c1ForAnkur: number[] = [];
    const ank1: number[] = [];
    const c2ForAnkur: number[] = [];
    const ank2: number[] = [];
    for (const row of rows) {
      const c1Raw = row[`c1_${str.id}`];
      const c2Raw = row[`c2_${str.id}`];
      const sess = bySession.get(row.session_id);
      const ankVal =
        row[`ankur_${str.id}`] !== undefined && row[`ankur_${str.id}`] !== ""
          ? Number(row[`ankur_${str.id}`])
          : (sess?.computedTags[str.id] ?? 0);
      if (c1Raw !== "" && !Number.isNaN(Number(c1Raw))) {
        c1ForAnkur.push(Number(c1Raw));
        ank1.push(ankVal);
      }
      if (c2Raw !== "" && !Number.isNaN(Number(c2Raw))) {
        c2ForAnkur.push(Number(c2Raw));
        ank2.push(ankVal);
      }
    }

    const c1VsC2 = cohensKappa(c1Vals, c2Vals);
    const c1VsAnkur = cohensKappa(c1ForAnkur, ank1);
    const c2VsAnkur = cohensKappa(c2ForAnkur, ank2);

    const kRef = c1VsC2;
    const status: KappaRowResult["status"] =
      kRef === null
        ? "insufficient"
        : kRef >= EVIDENCE_RULES.kappaThresholds.target
        ? "target"
        : kRef >= EVIDENCE_RULES.kappaThresholds.rethinkBelow
        ? "borderline"
        : "rethink";

    return {
      strengthId: str.id,
      strengthName: str.shortName,
      n: c1Vals.length,
      c1VsC2,
      c1VsAnkur,
      c2VsAnkur,
      status,
    };
  });
}

// Item 4: Choice-share check report (>70% Rewrite, >85% Do not use)
export interface ChoiceOptionShare {
  optionKey: string;
  label: string;
  strengthId: StrengthId;
  count: number;
  pct: number;
  flag: "ok" | "rewrite" | "do_not_use";
}

export interface ChoiceItemReport {
  mid: string;
  stepKey: string;
  prompt: string;
  totalResponses: number;
  options: ChoiceOptionShare[];
  highestFlag: "ok" | "rewrite" | "do_not_use";
}

export function computeChoiceShareReport(
  picks: PlayPick[],
  choiceCheckRuns: ChoiceCheckRun[],
): ChoiceItemReport[] {
  return MISSION_CHOICE_ITEMS.map((item) => {
    const matchingPicks = picks.filter((p) => p.stepKey === item.stepKey);
    const matchingChecks = choiceCheckRuns.filter((r) => r.stepKey === item.stepKey);
    const total = matchingPicks.length + matchingChecks.length;

    const options: ChoiceOptionShare[] = item.options.map((opt) => {
      const pickCount = matchingPicks.filter(
        (p) => p.optionKey === opt.optionKey || p.type === opt.strengthId,
      ).length;
      const checkCount = matchingChecks.filter((r) => r.optionKey === opt.optionKey).length;
      const count = pickCount + checkCount;
      const pct = total > 0 ? Math.round((count / total) * 100) : 0;
      const flag: ChoiceOptionShare["flag"] =
        total >= 3 && pct > EVIDENCE_RULES.choiceShareThresholds.doNotUsePct
          ? "do_not_use"
          : total >= 3 && pct > EVIDENCE_RULES.choiceShareThresholds.rewritePct
          ? "rewrite"
          : "ok";
      return {
        optionKey: opt.optionKey,
        label: opt.label,
        strengthId: opt.strengthId,
        count,
        pct,
        flag,
      };
    });

    const highestFlag: ChoiceItemReport["highestFlag"] = options.some(
      (o) => o.flag === "do_not_use",
    )
      ? "do_not_use"
      : options.some((o) => o.flag === "rewrite")
      ? "rewrite"
      : "ok";

    return {
      mid: item.mid,
      stepKey: item.stepKey,
      prompt: item.prompt,
      totalResponses: total,
      options,
      highestFlag,
    };
  });
}

// Item 6: Fairness measurement by group & familiarity half-weight comparison
export type FairnessDimension = "gender" | "marksBand" | "homeLanguage";

export interface FairnessGroupRow {
  groupKey: string;
  label: string;
  childCount: number;
  tooFew: boolean;
  obsPerChild: number;
  showingOftenPct: number;
  missionWeightWithFam: number;
  missionWeightWithoutFam: number;
}

export interface FairnessDimensionReport {
  dimension: FairnessDimension;
  title: string;
  groups: FairnessGroupRow[];
  obsRatio: number;
  showingOftenRatio: number;
  flaggedGap: boolean;
}

function getGroupLabel(dim: FairnessDimension, val: string): string {
  if (dim === "gender") {
    return val === "girl" ? "Girls" : val === "boy" ? "Boys" : "Other";
  }
  if (dim === "marksBand") {
    return val === "emerging"
      ? "Emerging marks band"
      : val === "middle"
      ? "Middle marks band"
      : "High marks band";
  }
  return val === "en"
    ? "English home"
    : val === "kn"
    ? "Kannada home"
    : val === "hi"
    ? "Hindi home"
    : "Other home";
}

export function computeFairnessReport(
  observations: Observation[],
  picks: PlayPick[],
  students: Student[],
): FairnessDimensionReport[] {
  const reportedObs = filterReportedObservations(observations);
  const minN = EVIDENCE_RULES.fairnessThresholds.minGroupSize;
  const flagThreshold = EVIDENCE_RULES.fairnessThresholds.gapRatioFlag;

  const dimensions: { dim: FairnessDimension; title: string; keys: string[] }[] = [
    { dim: "gender", title: "By Gender", keys: ["girl", "boy", "other"] },
    { dim: "marksBand", title: "By Marks Band", keys: ["emerging", "middle", "high"] },
    { dim: "homeLanguage", title: "By Home Language", keys: ["en", "kn", "hi"] },
  ];

  return dimensions.map(({ dim, title, keys }) => {
    const groups: FairnessGroupRow[] = keys
      .map((k) => {
        const members = students.filter((s) => s[dim] === k);
        if (members.length === 0) return null;
        const tooFew = members.length < minN;

        let totalObs = 0;
        let showingOftenChildren = 0;
        let famWeightedTotal = 0;
        let rawPickTotal = 0;

        for (const child of members) {
          const mine = reportedObs.filter((o) => o.sid === child.id);
          totalObs += mine.length;

          const hasNoticedOrConsistent = REPORTED_STRENGTHS.some((str) => {
            const st = getChildGrowthStage(reportedObs, child.id, str.id).stage;
            return st === "noticed" || st === "consistent";
          });
          if (hasNoticedOrConsistent) showingOftenChildren += 1;

          const myPicks = picks.filter((p) => p.sid === child.id && isReported(p.type));
          for (const p of myPicks) {
            rawPickTotal += 1;
            famWeightedTotal += p.fam
              ? EVIDENCE_RULES.pickWeights.familiarityFactor
              : 1;
          }
        }

        const obsPerChild = Number((totalObs / Math.max(1, members.length)).toFixed(2));
        const showingOftenPct = Math.round(
          (showingOftenChildren / Math.max(1, members.length)) * 100,
        );
        const missionWeightWithFam = Number(
          (famWeightedTotal / Math.max(1, members.length)).toFixed(2),
        );
        const missionWeightWithoutFam = Number(
          (rawPickTotal / Math.max(1, members.length)).toFixed(2),
        );

        return {
          groupKey: k,
          label: getGroupLabel(dim, k),
          childCount: members.length,
          tooFew,
          obsPerChild,
          showingOftenPct,
          missionWeightWithFam,
          missionWeightWithoutFam,
        };
      })
      .filter((g): g is FairnessGroupRow => g !== null);

    const comparable = groups.filter((g) => !g.tooFew);
    let obsRatio = 1;
    let showingOftenRatio = 1;

    if (comparable.length >= 2) {
      const obsVals = comparable.map((g) => g.obsPerChild);
      const minObs = Math.min(...obsVals);
      const maxObs = Math.max(...obsVals);
      obsRatio = minObs > 0 ? Number((maxObs / minObs).toFixed(2)) : maxObs > 0 ? 99 : 1;

      const pctVals = comparable.map((g) => g.showingOftenPct);
      const minPct = Math.min(...pctVals);
      const maxPct = Math.max(...pctVals);
      showingOftenRatio =
        minPct > 0 ? Number((maxPct / minPct).toFixed(2)) : maxPct > 0 ? 99 : 1;
    }

    return {
      dimension: dim,
      title,
      groups,
      obsRatio,
      showingOftenRatio,
      flaggedGap: obsRatio > flagThreshold || showingOftenRatio > flagThreshold,
    };
  });
}

// Item 6 + 8 Research Summary CSV (pseudonymous aggregate group splits + WER checks)
export function buildFairnessVoiceCsv(
  observations: Observation[],
  picks: PlayPick[],
  students: Student[],
  voiceChecks: VoiceCheckRecord[],
): string {
  const fairness = computeFairnessReport(observations, picks, students);
  const headers = [
    "section_type",
    "dimension_or_lang",
    "group_or_device",
    "child_or_word_count",
    "status",
    "metric_1",
    "metric_2",
    "metric_3",
  ];
  const rows: unknown[][] = [];

  for (const dim of fairness) {
    for (const g of dim.groups) {
      rows.push([
        "fairness_split",
        dim.dimension,
        g.groupKey,
        g.childCount,
        g.tooFew ? "too_few_to_compare" : dim.flaggedGap ? "gap_flagged" : "ok",
        g.tooFew ? "suppressed" : `obs_per_child=${g.obsPerChild}`,
        g.tooFew ? "suppressed" : `showing_often_pct=${g.showingOftenPct}`,
        g.tooFew ? "suppressed" : `fam_delta=${g.missionWeightWithFam}vs${g.missionWeightWithoutFam}`,
      ]);
    }
  }

  for (const vc of voiceChecks) {
    rows.push([
      "voice_wer_check",
      vc.language,
      vc.deviceType,
      vc.wordCount,
      vc.wer <= 0.2 ? "good" : "needs_typing_backup",
      `wer=${vc.wer}`,
      vc.ts,
      "",
    ]);
  }

  return toCsv(headers, rows);
}

// Item 8: Pure-TypeScript Word Error Rate (S + D + I) / N
export function computeWordErrorRate(
  referenceText: string,
  hypothesisText: string,
): { wer: number; wordCount: number; edits: number } {
  const normalizeWords = (s: string) =>
    s
      .toLowerCase()
      .replace(/[.,!?;:'"()[\]{}।]/g, " ")
      .trim()
      .split(/\s+/)
      .filter(Boolean);

  const ref = normalizeWords(referenceText);
  const hyp = normalizeWords(hypothesisText);

  if (ref.length === 0) {
    return { wer: 0, wordCount: 0, edits: hyp.length };
  }

  const dp: number[][] = Array.from({ length: ref.length + 1 }, () =>
    Array(hyp.length + 1).fill(0),
  );

  for (let i = 0; i <= ref.length; i++) dp[i][0] = i;
  for (let j = 0; j <= hyp.length; j++) dp[0][j] = j;

  for (let i = 1; i <= ref.length; i++) {
    for (let j = 1; j <= hyp.length; j++) {
      const cost = ref[i - 1] === hyp[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost,
      );
    }
  }

  const edits = dp[ref.length][hyp.length];
  const wer = Number((edits / ref.length).toFixed(2));
  return { wer, wordCount: ref.length, edits };
}

export function formatWerPlainLanguage(wer: number, wordCount: number): string {
  if (wordCount === 0) return "No reference words measured yet.";
  if (wer === 0) return "Matched every word clearly — voice typing works smoothly here.";
  const everyN = Math.max(1, Math.round(1 / wer));
  return `About 1 in ${everyN} words needed correcting — typing always works.`;
}
