import { isReported } from "../data/seedData";
import type { Observation, PlayPick, Student } from "../types";
import { EVIDENCE_RULES } from "./ruleEngine";

export type DiscStyleId = "D" | "I" | "S" | "C";

export interface DiscStyleMeta {
  id: DiscStyleId;
  code: string;
  kidTitle: string;
  subtitle: string;
  colorHex: string;
  tintBg: string;
  tintText: string;
  kidSummary: string;
  adultCue: string;
  growthTip: string;
}

export const DISC_STYLES: Record<DiscStyleId, DiscStyleMeta> = {
  D: {
    id: "D",
    code: "D",
    kidTitle: "Bold Trailblazer",
    subtitle: "Action & Initiative",
    colorHex: "#2563EB",
    tintBg: "bg-[#EFF6FF]",
    tintText: "text-[#1E40AF]",
    kidSummary:
      "You enjoy jumping straight into a challenge, testing prototypes right away, and trying bold new ideas.",
    adultCue:
      "Shows initiative when starting tasks, retries quickly after setbacks, and experiments hands-on.",
    growthTip:
      "Pairs wonderfully with pausing for 30 seconds to hear a quiet teammate's clue.",
  },
  I: {
    id: "I",
    code: "I",
    kidTitle: "Warm Spark",
    subtitle: "Sharing & Ideas",
    colorHex: "#D97706",
    tintBg: "bg-[#FEF3C7]",
    tintText: "text-[#92400E]",
    kidSummary:
      "You love brainstorming fresh possibilities, explaining ideas aloud, and keeping group energy bright.",
    adultCue:
      "Generates creative alternatives, clarifies ideas for peers, and sparks collaborative momentum.",
    growthTip:
      "Pairs wonderfully with writing down a quick 3-step checklist before building.",
  },
  S: {
    id: "S",
    code: "S",
    kidTitle: "Steady Anchor",
    subtitle: "Care & Teamwork",
    colorHex: "#059669",
    tintBg: "bg-[#ECFDF5]",
    tintText: "text-[#065F46]",
    kidSummary:
      "You bring calm focus to teams, check on friends who feel stuck, and stick steadily with multi-step work.",
    adultCue:
      "Supports peers thoughtfully, stays calm across tasks, and sustains steady effort after setbacks.",
    growthTip:
      "Pairs wonderfully with sharing your own idea early in group discussions.",
  },
  C: {
    id: "C",
    code: "C",
    kidTitle: "Curious Detective",
    subtitle: "Patterns & Planning",
    colorHex: "#0284C7",
    tintBg: "bg-[#E0F2FE]",
    tintText: "text-[#075985]",
    kidSummary:
      "You like asking why things work, inspecting tiny clues, and mapping steps carefully before deciding.",
    adultCue:
      "Inspects parts systematically, plans ahead, and traces root causes before acting.",
    growthTip:
      "Pairs wonderfully with testing an early rough draft before perfecting every detail.",
  },
};

export const DISC_ORDER: DiscStyleId[] = ["C", "D", "S", "I"];

export interface DiscStyleShare {
  id: DiscStyleId;
  meta: DiscStyleMeta;
  percent: number;
  rawScore: number;
}

export interface ChildDiscProfile {
  studentId: string;
  shares: DiscStyleShare[];
  primary: DiscStyleShare;
  secondary: DiscStyleShare;
  blendHeadline: string;
  nonJudgmentalNote: string;
  evidenceCount: number;
}

export function computeChildDiscProfile(
  observations: Observation[],
  picks: PlayPick[],
  studentId: string,
  options?: { includeShadow?: boolean },
): ChildDiscProfile {
  const includeShadow = options?.includeShadow ?? false;
  const allowStrength = (cid: keyof typeof EVIDENCE_RULES.strengthToDiscWeights) =>
    includeShadow || isReported(cid);

  const myObs = observations
    .filter((o) => o.sid === studentId)
    .map((o) => ({ ...o, c: o.c.filter(allowStrength) }))
    .filter((o) => o.c.length > 0);

  const myPicks = picks.filter((p) => p.sid === studentId && allowStrength(p.type));

  const baseline = EVIDENCE_RULES.discBaseline;
  const totals: Record<DiscStyleId, number> = {
    D: baseline,
    I: baseline,
    S: baseline,
    C: baseline,
  };

  for (const obs of myObs) {
    const signalBoost = EVIDENCE_RULES.signalWeights[obs.sig] ?? 1.0;
    for (const cid of obs.c) {
      const weights = EVIDENCE_RULES.strengthToDiscWeights[cid];
      if (!weights) continue;
      totals.D += weights.D * signalBoost;
      totals.I += weights.I * signalBoost;
      totals.S += weights.S * signalBoost;
      totals.C += weights.C * signalBoost;
    }
    if (obs.sig === "persist") totals.S += 0.35;
    if (obs.sig === "choose") totals.D += 0.35;
  }

  for (const pick of myPicks) {
    const weights = EVIDENCE_RULES.strengthToDiscWeights[pick.type];
    if (!weights) continue;
    const w =
      EVIDENCE_RULES.pickWeights.missionBase *
      (pick.fam ? EVIDENCE_RULES.pickWeights.familiarityFactor : 1);
    totals.D += weights.D * w;
    totals.I += weights.I * w;
    totals.S += weights.S * w;
    totals.C += weights.C * w;
  }

  const grand = totals.D + totals.I + totals.S + totals.C;
  const rawPercents = DISC_ORDER.map((id) => ({
    id,
    exact: (totals[id] / Math.max(0.01, grand)) * 100,
    floor: Math.floor((totals[id] / Math.max(0.01, grand)) * 100),
    rawScore: Number(totals[id].toFixed(2)),
  }));

  let remainder = 100 - rawPercents.reduce((sum, item) => sum + item.floor, 0);
  const byRemainder = [...rawPercents].sort(
    (a, b) => b.exact - b.floor - (a.exact - a.floor),
  );
  for (const item of byRemainder) {
    if (remainder <= 0) break;
    item.floor += 1;
    remainder -= 1;
  }

  const shares: DiscStyleShare[] = rawPercents.map((item) => ({
    id: item.id,
    meta: DISC_STYLES[item.id],
    percent: item.floor,
    rawScore: item.rawScore,
  }));

  const sorted = [...shares].sort((a, b) => b.percent - a.percent);
  const primary = sorted[0];
  const secondary = sorted[1];

  return {
    studentId,
    shares,
    primary,
    secondary,
    blendHeadline: `${primary.meta.kidTitle} with ${secondary.meta.kidTitle} spark`,
    nonJudgmentalNote:
      "Every child carries all four play energies — this compass shows how they currently approach activities, never a fixed box or grade.",
    evidenceCount: myObs.length + myPicks.length,
  };
}

export function computeClassDiscSummary(
  observations: Observation[],
  picks: PlayPick[],
  students: Student[],
  options?: { includeShadow?: boolean },
): { id: DiscStyleId; meta: DiscStyleMeta; studentCount: number; avgPercent: number }[] {
  const profiles = students.map((s) =>
    computeChildDiscProfile(observations, picks, s.id, options),
  );
  return DISC_ORDER.map((id) => {
    const primaryCount = profiles.filter((p) => p.primary.id === id).length;
    const avgPercent = Math.round(
      profiles.reduce(
        (sum, p) => sum + (p.shares.find((sh) => sh.id === id)?.percent ?? 25),
        0,
      ) / Math.max(1, profiles.length),
    );
    return {
      id,
      meta: DISC_STYLES[id],
      studentCount: primaryCount,
      avgPercent,
    };
  });
}
