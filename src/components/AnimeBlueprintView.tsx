import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Cpu,
  Download,
  ExternalLink,
  Scale,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import type { StrengthId, UserRole } from "../types";
import { ResilientImage } from "./SproutMark";

interface AnimeBlueprintViewProps {
  onBack: () => void;
  onNavigateRole: (role: UserRole, tab: string) => void;
}

type EpisodeId =
  | "purpose"
  | "journeys"
  | "setup"
  | "rubric"
  | "adoption"
  | "tech"
  | "trust"
  | "audit"
  | "pitch";

const EPISODES: { id: EpisodeId; num: string; label: string }[] = [
  { id: "purpose", num: "01", label: "Purpose & PR" },
  { id: "journeys", num: "02", label: "Journeys & Features" },
  { id: "setup", num: "03", label: "Setup Guide" },
  { id: "rubric", num: "04", label: "Exact Rubric & Math" },
  { id: "adoption", num: "05", label: "Adoption & Reading" },
  { id: "tech", num: "06", label: "Tech & Data Flow" },
  { id: "trust", num: "07", label: "AI vs Rules & Trust" },
  { id: "audit", num: "08", label: "Risks & Audit" },
  { id: "pitch", num: "09", label: "Pitch Deck" },
];

const WEIGHTS: Record<StrengthId, { D: number; I: number; S: number; C: number }> = {
  cur: { D: 0.2, I: 0.2, S: 0.1, C: 0.8 },
  per: { D: 0.65, I: 0.1, S: 0.55, C: 0.25 },
  pla: { D: 0.25, I: 0.1, S: 0.25, C: 0.85 },
  dia: { D: 0.3, I: 0.1, S: 0.15, C: 0.9 },
  ide: { D: 0.45, I: 0.8, S: 0.15, C: 0.25 },
  col: { D: 0.15, I: 0.55, S: 0.85, C: 0.1 },
  com: { D: 0.3, I: 0.85, S: 0.45, C: 0.2 },
  ada: { D: 0.55, I: 0.4, S: 0.55, C: 0.2 },
};

const SIG_BOOST = { can: 1.0, persist: 1.15, choose: 1.25 } as const;

export function AnimeBlueprintView({
  onBack,
  onNavigateRole,
}: AnimeBlueprintViewProps) {
  const [episode, setEpisode] = useState<EpisodeId>("purpose");
  const [simObs, setSimObs] = useState<
    { ctx: "class" | "play" | "home"; str: StrengthId; sig: "can" | "persist" | "choose" }[]
  >([]);

  const simContexts = new Set(simObs.map((o) => o.ctx));
  const simStage =
    simContexts.size >= 2 || simObs.length >= 3
      ? "Consistent"
      : simObs.length === 2
      ? "Noticed"
      : simObs.length === 1
      ? "Emerging"
      : "No moments yet";
  const simHpcReady = simObs.length >= 3 && simContexts.size >= 2;

  const simDisc = (() => {
    const totals = { D: 0.6, I: 0.6, S: 0.6, C: 0.6 };
    for (const o of simObs) {
      const w = WEIGHTS[o.str];
      const boost = SIG_BOOST[o.sig];
      totals.D += w.D * boost;
      totals.I += w.I * boost;
      totals.S += w.S * boost;
      totals.C += w.C * boost;
      if (o.sig === "persist") totals.S += 0.35;
      if (o.sig === "choose") totals.D += 0.35;
    }
    const grand = totals.D + totals.I + totals.S + totals.C;
    const keys: ("C" | "D" | "S" | "I")[] = ["C", "D", "S", "I"];
    const items = keys.map((k) => {
      const exact = (totals[k] / grand) * 100;
      return { k, exact, floor: Math.floor(exact), raw: totals[k].toFixed(2) };
    });
    let rem = 100 - items.reduce((s, it) => s + it.floor, 0);
    [...items]
      .sort((a, b) => b.exact - b.floor - (a.exact - a.floor))
      .forEach((it) => {
        if (rem > 0) {
          it.floor += 1;
          rem -= 1;
        }
      });
    const pct = Object.fromEntries(items.map((it) => [it.k, it.floor])) as Record<
      "C" | "D" | "S" | "I",
      number
    >;
    const raw = Object.fromEntries(items.map((it) => [it.k, it.raw])) as Record<
      "C" | "D" | "S" | "I",
      string
    >;
    return { pct, raw };
  })();

  return (
    <div className="space-y-6">
      {/* Top Action Strip */}
      <div className="bg-white border-2 border-[#0F172A] rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4 shadow-[4px_4px_0_#0F172A]">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#0F172A] bg-[#F1F5F9] hover:bg-[#E2E8F0] rounded-xl cursor-pointer whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to App</span>
          </button>
          <div>
            <div className="text-[11px] font-mono font-semibold text-[#2563EB]">
              ANKUR ANIME CHRONICLE · JOURNEYS, EXACT RUBRIC MATH, SETUP &amp; ADOPTION
            </div>
            <h1 className="font-display text-xl sm:text-2xl font-semibold text-[#0F172A]">
              Master Blueprint, Psychometry &amp; Stakeholder Handbook
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href="/ankur-blueprint.html"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold text-[#0F172A] bg-white hover:bg-[#F8FAFC] border-2 border-[#0F172A] rounded-xl transition-colors whitespace-nowrap shrink-0"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Open Standalone HTML</span>
          </a>
          <a
            href="/ankur-blueprint.html"
            download="ankur-blueprint-pr-tech-spec.html"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-[#0F172A] bg-[#FBBF24] hover:bg-[#F59E0B] border-2 border-[#0F172A] rounded-xl transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download HTML</span>
          </a>
        </div>
      </div>

      {/* Episode Selector Strip */}
      <div className="flex flex-wrap gap-2">
        {EPISODES.map((ep) => (
          <button
            key={ep.id}
            type="button"
            onClick={() => setEpisode(ep.id)}
            className={`px-3.5 py-2 text-xs font-semibold rounded-xl border-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              episode === ep.id
                ? "bg-[#2563EB] text-white border-[#0F172A]"
                : "bg-white text-[#334155] border-[#0F172A]/15 hover:border-[#2563EB]"
            }`}
          >
            <span className="font-mono mr-1.5 opacity-80">{ep.num}.</span>
            {ep.label}
          </button>
        ))}
      </div>

      {/* EPISODE 01: PURPOSE, VISION, VALUES, PRINCIPLES & PR */}
      {episode === "purpose" && (
        <div className="bg-white border-2 border-[#0F172A] rounded-2xl overflow-hidden shadow-[5px_5px_0_#0F172A]">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
            <div className="lg:col-span-7 p-6 sm:p-8 space-y-5">
              <div className="text-xs font-mono font-semibold text-[#2563EB]">
                EPISODE 01 · PURPOSE, VISION, VALUES &amp; PRESS RELEASE
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#0F172A] leading-tight">
                Before marks label a child, notice how their mind sprouts.
              </h2>
              <div className="bg-[#EFF6FF] border-2 border-[#0F172A] rounded-2xl p-4 text-sm text-[#0F172A]">
                <strong className="text-[#2563EB]">Storyteller (Class 6B Courtyard):</strong>{" "}
                “A 20-minute written test only catches what a child memorised under a ticking clock. Ankur watches across Classroom, Play Lab, and Home — turning 1-minute moments into an NEP 2020 Holistic Progress Story with zero marks or rankings.”
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#0F172A]/12 space-y-1">
                  <div className="text-xs font-semibold text-[#2563EB]">Purpose</div>
                  <div className="text-sm font-semibold text-[#0F172A]">Notice Before Narrowing</div>
                  <p className="text-xs text-[#475569] leading-relaxed">
                    Discover natural problem-solving strengths in ages 10–13 before exam numbers define self-worth.
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-[#ECFDF5] border border-[#059669]/25 space-y-1">
                  <div className="text-xs font-semibold text-[#059669]">Vision</div>
                  <div className="text-sm font-semibold text-[#0F172A]">Every School a Discovery Studio</div>
                  <p className="text-xs text-[#475569] leading-relaxed">
                    Unite 1-minute teacher noticing, interactive Play Labs, and home-language family stories into living Progress Cards.
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-[#FEF3C7] border border-[#D97706]/25 space-y-1">
                  <div className="text-xs font-semibold text-[#B45309]">Core Values</div>
                  <div className="text-sm font-semibold text-[#0F172A]">Dignity Over Labels</div>
                  <p className="text-xs text-[#475569] leading-relaxed">
                    Zero ranks, zero percentiles, zero career predictions, and respectful regional languages (EN / HI / KN).
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#0F172A]/12 space-y-1">
                  <div className="text-xs font-semibold text-[#0284C7]">Operating Principles</div>
                  <div className="text-sm font-semibold text-[#0F172A]">Multi-Context Evidence</div>
                  <p className="text-xs text-[#475569] leading-relaxed">
                    2+ independent contexts for Consistent · Human teacher authority · Offline rules fallback · DPDP name redaction.
                  </p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 bg-[#E2E8F0] min-h-[280px] border-t-2 lg:border-t-0 lg:border-l-2 border-[#0F172A]">
              <ResilientImage
                src="/src/assets/images/anime_ankur_awakening_1795947121040.jpg"
                alt="Class 6 students testing a bamboo truss bridge and water wheel in an anime courtyard"
                title="Episode 01: The Courtyard Discovery"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      )}

      {/* EPISODE 02: JOURNEYS & DETAILED FEATURES */}
      {episode === "journeys" && (
        <div className="bg-white border-2 border-[#0F172A] rounded-2xl overflow-hidden shadow-[5px_5px_0_#0F172A]">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
            <div className="lg:col-span-7 p-6 sm:p-8 space-y-5">
              <div className="text-xs font-mono font-semibold text-[#2563EB]">
                EPISODE 02 · STEP-BY-STEP ROLE JOURNEYS &amp; FEATURE DEEP DIVE
              </div>
              <h2 className="font-display text-2xl font-semibold text-[#0F172A]">
                Four Connected Journeys Around Every Child
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[
                  {
                    role: "teacher" as UserRole,
                    tab: "today",
                    title: "1. Teacher Journey (Ritu)",
                    steps: [
                      "Noticing tab: pick child, context, signal, and speak/type a 1-minute observation.",
                      "Tap 'Suggest strengths' (name-redacted Gemini) or paste a multi-child recall note.",
                      "Class 6B tab: scan the 10×8 matrix & open any child's Radar + DISC drawer.",
                      "Play Lab & Reports: run code 6B-402 live & share WhatsApp Parent Cards.",
                    ],
                    cta: "Open Teacher Noticing",
                  },
                  {
                    role: "student" as UserRole,
                    tab: "missions",
                    title: "2. Student Journey (Meera / Rohan)",
                    steps: [
                      "Join active Play Lab session via code 6B-402.",
                      "Play Monsoon Rescue (choices), Bridge Builder (rebuild iterations), or Broken Machine (root-cause debugging).",
                      "Missions stream Play Picks + observations straight to Teacher.",
                      "Open My Sprouts for personal 8-Strength Web & DISC Compass.",
                    ],
                    cta: "Open Student Play Lab",
                  },
                  {
                    role: "parent" as UserRole,
                    tab: "story",
                    title: "3. Parent Journey (Priya / Neha)",
                    steps: [
                      "Term Story: switch between English, Hindi, and Kannada; tap citation IDs.",
                      "Inspect 3-Context Balance Donut & Parent-friendly DISC Compass.",
                      "Home Moment: log real home action & test the Specificity Helper.",
                      "Parent Card: toggle DPDP consent & share cleanly over WhatsApp.",
                    ],
                    cta: "Open Parent Portal",
                  },
                  {
                    role: "principal" as UserRole,
                    tab: "overview",
                    title: "4. Principal Journey (Deshmukh)",
                    steps: [
                      "Overview: inspect Moments, 3-Context Donut, Weekly Momentum & Class DISC Mix.",
                      "Ask Ankur: query anonymized Class 6B patterns with citations & next steps.",
                      "Settings: set calendar, regional language, reminder time, WhatsApp webhook.",
                      "Approve Discovery Day Release or toggle AI On/Off + review Audit Log.",
                    ],
                    cta: "Open Principal Console",
                  },
                ].map((p) => (
                  <div
                    key={p.title}
                    className="p-4 rounded-xl bg-[#F8FAFC] border border-[#0F172A]/12 flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="text-sm font-semibold text-[#0F172A]">{p.title}</div>
                      <ul className="mt-2 space-y-1 text-xs text-[#475569] list-disc pl-4 leading-relaxed">
                        {p.steps.map((s) => (
                          <li key={s}>{s}</li>
                        ))}
                      </ul>
                    </div>
                    <button
                      type="button"
                      onClick={() => onNavigateRole(p.role, p.tab)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:underline cursor-pointer"
                    >
                      <span>{p.cta}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5 bg-[#E2E8F0] min-h-[280px] border-t-2 lg:border-t-0 lg:border-l-2 border-[#0F172A]">
              <ResilientImage
                src="/src/assets/images/anime_personas_squad_1795947121012.jpg"
                alt="Anime illustration of student, teacher, mother, and principal together"
                title="The Class 6B Squad"
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          <div className="p-6 sm:p-8 border-t border-[#0F172A]/12 space-y-3">
            <h3 className="text-sm font-semibold text-[#0F172A]">Detailed Feature Architecture</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#0F172A]/10">
                <strong className="text-[#0F172A]">In-Browser Whisper Voice</strong>
                <p className="text-[#475569] mt-1">
                  Runs quantized <span className="font-mono">whisper-tiny</span> WASM locally at 16 kHz. Zero audio leaves the device and zero voice tokens are billed.
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#0F172A]/10">
                <strong className="text-[#0F172A]">Multi-Tab Live Sync</strong>
                <p className="text-[#475569] mt-1">
                  Combines <span className="font-mono">BroadcastChannel</span> + Express <span className="font-mono">/api/sync</span> (1.2s polling) so Play Lab actions reach Teacher screens live.
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#0F172A]/10">
                <strong className="text-[#0F172A]">Support Agent &amp; Feedback</strong>
                <p className="text-[#475569] mt-1">
                  Server-wired Gemini guide (<span className="font-mono">/api/support/chat</span>) + persistent role/rating feedback collector (<span className="font-mono">/api/feedback</span>).
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* EPISODE 03: HOW-TO SETUP GUIDE */}
      {episode === "setup" && (
        <div className="bg-white border-2 border-[#0F172A] rounded-2xl p-6 sm:p-8 space-y-5 shadow-[5px_5px_0_#0F172A]">
          <div className="text-xs font-mono font-semibold text-[#2563EB]">
            EPISODE 03 · HOW-TO SETUP GUIDE (PILOT, SCHOOL SETTINGS &amp; SERVER DEPLOYMENT)
          </div>
          <h2 className="font-display text-2xl font-semibold text-[#0F172A]">
            Three Ways to Set Up Ankur
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-5 rounded-xl bg-[#ECFDF5] border border-[#059669]/25 space-y-2">
              <div className="text-xs font-bold text-[#065F46]">1. Instant Pilot Mode (Zero Setup)</div>
              <ol className="text-xs text-[#0F172A] space-y-1.5 list-decimal pl-4 leading-relaxed">
                <li>Pre-loaded Class 6B (10 coded students, 31 moments) runs right away in your browser.</li>
                <li>Open Play Lab with code <span className="font-mono font-semibold">6B-402</span> across two browser tabs for live sync.</li>
                <li>Tap the Mic button once to download ~40 MB Whisper WASM into browser cache (works offline after).</li>
                <li>WhatsApp Parent Card links work immediately via <span className="font-mono">wa.me</span>.</li>
              </ol>
            </div>

            <div className="p-5 rounded-xl bg-[#EFF6FF] border border-[#2563EB]/25 space-y-2">
              <div className="text-xs font-bold text-[#1E40AF]">2. School Setup (Principal → Settings)</div>
              <ol className="text-xs text-[#0F172A] space-y-1.5 list-decimal pl-4 leading-relaxed">
                <li>Configure School Name, Class Label, Academic Start Month, and Exam Reflection Months.</li>
                <li>Pick default Regional Language (<span className="font-mono">EN / HI / KN</span>) and 15:45 daily reminder time.</li>
                <li>Toggle AI Processing ON (redacted Gemini) or OFF (100% deterministic local rules).</li>
                <li>Approve Discovery Day Release once Term Stories Ready reaches class target.</li>
              </ol>
            </div>

            <div className="p-5 rounded-xl bg-[#FEF3C7] border border-[#D97706]/25 space-y-2">
              <div className="text-xs font-bold text-[#92400E]">3. Self-Hosting &amp; Server Secrets</div>
              <ol className="text-xs text-[#0F172A] space-y-1.5 list-decimal pl-4 leading-relaxed">
                <li>Run <span className="font-mono">npm install</span> then <span className="font-mono">npm run dev</span> (port <span className="font-mono">3000</span>) or <span className="font-mono">npm run build &amp;&amp; npm start</span>.</li>
                <li>Set <span className="font-mono">GEMINI_API_KEY</span> in server environment secrets (never in client code).</li>
                <li>Optional Meta Cloud API: add <span className="font-mono">WHATSAPP_ACCESS_TOKEN</span>, <span className="font-mono">WHATSAPP_PHONE_NUMBER_ID</span>, and <span className="font-mono">WHATSAPP_VERIFY_TOKEN</span>.</li>
                <li>Swap <span className="font-mono">.ankur-live-state.json</span> &amp; <span className="font-mono">.ankur-feedback.json</span> for Postgres/Firestore in district scale.</li>
              </ol>
            </div>
          </div>
        </div>
      )}

      {/* EPISODE 04: EXACT RUBRIC, KID-FRIENDLY DISC MATH & RESEARCH */}
      {episode === "rubric" && (
        <div className="bg-white border-2 border-[#0F172A] rounded-2xl p-6 sm:p-8 space-y-6 shadow-[5px_5px_0_#0F172A]">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="text-xs font-mono font-semibold text-[#2563EB]">
                EPISODE 04 · EXACT RUBRIC &amp; DISC MATHEMATICAL SPECIFICATION + RESEARCH SELECTION
              </div>
              <h2 className="font-display text-2xl font-semibold text-[#0F172A] mt-1">
                Exact Calculations &amp; Psychometric Justification
              </h2>
            </div>
            <Scale className="w-6 h-6 text-[#059669]" />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 space-y-4">
              <div className="p-4 rounded-xl bg-[#0F1F3D] text-[#E2E8F0] font-mono text-xs space-y-2 leading-relaxed">
                <div className="text-[#FBBF24] font-semibold">1. Exact Rubric Equations (ruleEngine.ts)</div>
                <div>M(s,c) = &#123; o ∈ O | o.sid = s ∧ c ∈ o.c &#125;;  N = |M|, K = |&#123; o.ctx &#125;|</div>
                <div>• None (—): N = 0  |  Emerging (●): N = 1  |  Noticed (●●): N = 2 ∧ K = 1</div>
                <div className="text-[#34D399]">• Consistent (◆): K ≥ 2 ∨ N ≥ 3  |  HPC Ready(s) ⇔ Total(s) ≥ 3 ∧ Contexts(s) ≥ 2</div>
                <div className="pt-2 border-t border-white/15 text-[#38BDF8] font-semibold">2. Exact Ipsative DISC Equations (discEngine.ts)</div>
                <div>• Floor: E_k⁽⁰⁾ = 0.60 ∀ k ∈ &#123;C,D,S,I&#125; (prevents harsh 0% labels)</div>
                <div>• Signal Boost: can = 1.00× | persist = 1.15× (+0.35 S) | choose = 1.25× (+0.35 D) | PlayPick = 0.70×</div>
                <div>• Hamilton Rounding: exact_k = (E_k / ΣE) × 100 → floor + largest remainder ⇒ Σ% ≡ 100%</div>
              </div>

              {/* Exact Weight Matrix */}
              <div className="overflow-x-auto border border-[#0F172A]/12 rounded-xl">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#F8FAFC] text-[#64748B]">
                    <tr>
                      <th className="py-2 px-3">Strength (c)</th>
                      <th className="py-2 px-2 font-mono">D</th>
                      <th className="py-2 px-2 font-mono">I</th>
                      <th className="py-2 px-2 font-mono">S</th>
                      <th className="py-2 px-2 font-mono">C</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#0F172A]/8 font-mono">
                    {[
                      ["Curiosity (cur)", "0.20", "0.20", "0.10", "0.80"],
                      ["Persistence (per)", "0.65", "0.10", "0.55", "0.25"],
                      ["Planning (pla)", "0.25", "0.10", "0.25", "0.85"],
                      ["Diagnosis (dia)", "0.30", "0.10", "0.15", "0.90"],
                      ["Ideas (ide)", "0.45", "0.80", "0.15", "0.25"],
                      ["Collaboration (col)", "0.15", "0.55", "0.85", "0.10"],
                      ["Communication (com)", "0.30", "0.85", "0.45", "0.20"],
                      ["Adaptability (ada)", "0.55", "0.40", "0.55", "0.20"],
                    ].map(([name, d, i, s, c]) => (
                      <tr key={name}>
                        <td className="py-1.5 px-3 font-sans font-medium text-[#0F172A]">{name}</td>
                        <td className="py-1.5 px-2">{d}</td>
                        <td className="py-1.5 px-2">{i}</td>
                        <td className="py-1.5 px-2">{s}</td>
                        <td className="py-1.5 px-2">{c}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Interactive Rubric & DISC Simulator */}
              <div className="p-4 rounded-xl bg-[#F8FAFC] border-2 border-[#0F172A] space-y-3">
                <div className="text-xs font-semibold text-[#0F172A]">
                  Interactive Exact-Math Rubric &amp; Kid-Friendly DISC Simulator
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setSimObs((p) => [...p, { ctx: "class", str: "pla", sig: "can" }])}
                    className="px-3 py-1.5 text-xs font-medium bg-white border border-[#0F172A]/15 hover:border-[#2563EB] rounded-lg cursor-pointer"
                  >
                    + Class Planning (can)
                  </button>
                  <button
                    type="button"
                    onClick={() => setSimObs((p) => [...p, { ctx: "play", str: "per", sig: "persist" }])}
                    className="px-3 py-1.5 text-xs font-medium bg-white border border-[#0F172A]/15 hover:border-[#2563EB] rounded-lg cursor-pointer"
                  >
                    + Play Bridge Rebuild (persist)
                  </button>
                  <button
                    type="button"
                    onClick={() => setSimObs((p) => [...p, { ctx: "play", str: "dia", sig: "choose" }])}
                    className="px-3 py-1.5 text-xs font-medium bg-white border border-[#0F172A]/15 hover:border-[#2563EB] rounded-lg cursor-pointer"
                  >
                    + Machine Debug (choose)
                  </button>
                  <button
                    type="button"
                    onClick={() => setSimObs((p) => [...p, { ctx: "home", str: "col", sig: "choose" }])}
                    className="px-3 py-1.5 text-xs font-medium bg-white border border-[#0F172A]/15 hover:border-[#2563EB] rounded-lg cursor-pointer"
                  >
                    + Home Collaboration (choose)
                  </button>
                  <button
                    type="button"
                    onClick={() => setSimObs([])}
                    className="px-3 py-1.5 text-xs font-medium text-[#64748B] hover:text-[#0F172A] cursor-pointer"
                  >
                    Reset
                  </button>
                </div>
                <div className="text-xs text-[#334155] space-y-1">
                  <div>
                    <strong>Stage:</strong>{" "}
                    <span className="font-semibold text-[#2563EB]">{simStage}</span> ({simObs.length} moments · {simContexts.size} contexts) ·{" "}
                    <strong>HPC Ready:</strong> {simHpcReady ? "Yes" : "Needs ≥3 moments & ≥2 contexts"}
                  </div>
                  <div className="font-mono text-[11px] text-[#64748B]">
                    Raw E_k: C={simDisc.raw.C} D={simDisc.raw.D} S={simDisc.raw.S} I={simDisc.raw.I}
                  </div>
                  <div>
                    <strong>Ipsative DISC Blend (Σ=100%):</strong> Curious Detective {simDisc.pct.C}% · Bold Trailblazer {simDisc.pct.D}% · Steady Anchor {simDisc.pct.S}% · Warm Spark {simDisc.pct.I}%
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 space-y-3">
              <div className="rounded-xl overflow-hidden border border-[#0F172A]/12">
                <ResilientImage
                  src="/src/assets/images/anime_disc_compass_1795947122087.jpg"
                  alt="Four-quadrant discovery compass anime illustration"
                  title="Kid-Friendly DISC Compass"
                  className="w-full h-44 object-cover"
                />
              </div>
              <div className="text-xs font-semibold text-[#0F172A]">Why We Selected This Rubric Over Marks or Likert Scales:</div>
              <div className="grid grid-cols-1 gap-2 text-xs">
                <div className="p-3 rounded-xl bg-[#EFF6FF]">
                  <strong className="text-[#1E40AF]">APA / AERA / NCME (2014):</strong>{" "}
                  Rejects timed 1–100 exams for construct-irrelevant anxiety; enforces observable behavioral evidence.
                </div>
                <div className="p-3 rounded-xl bg-[#ECFDF5]">
                  <strong className="text-[#065F46]">NEP 2020 PARAKH &amp; Bronfenbrenner:</strong>{" "}
                  Requires 2+ independent microsystems (Class, Play Lab, Home) before marking Consistent or HPC Ready.
                </div>
                <div className="p-3 rounded-xl bg-[#FEF3C7]">
                  <strong className="text-[#92400E]">Shute Stealth Assessment, Vygotsky ZPD &amp; Dweck:</strong>{" "}
                  Play Lab tracks rebuilds (<span className="font-mono">1.15× persist</span>) positively without "Fail" timers or fixed labels.
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* EPISODE 05: ADOPTION METRICS & HOW TO READ IT */}
      {episode === "adoption" && (
        <div className="bg-white border-2 border-[#0F172A] rounded-2xl p-6 sm:p-8 space-y-6 shadow-[5px_5px_0_#0F172A]">
          <div className="text-xs font-mono font-semibold text-[#2563EB]">
            EPISODE 05 · ADOPTION METRICS FORMULAS &amp; STAKEHOLDER READING GUIDE
          </div>
          <h2 className="font-display text-2xl font-semibold text-[#0F172A]">
            How Adoption Is Calculated &amp; What&apos;s In It for School, Teacher &amp; Parent
          </h2>

          <div className="overflow-x-auto border border-[#0F172A]/12 rounded-xl">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F8FAFC] text-[#64748B]">
                <tr>
                  <th className="py-2.5 px-3">Adoption Metric</th>
                  <th className="py-2.5 px-3">Calculation Formula</th>
                  <th className="py-2.5 px-3">Healthy Target</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#0F172A]/8">
                <tr>
                  <td className="py-2 px-3 font-semibold">HPC Readiness Rate</td>
                  <td className="py-2 px-3 font-mono">(|&#123;s : T(s)≥3 ∧ C(s)≥2&#125;| / |S|) × 100%</td>
                  <td className="py-2 px-3">≥ 85% by Week 6</td>
                </tr>
                <tr>
                  <td className="py-2 px-3 font-semibold">Context Balance Split</td>
                  <td className="py-2 px-3 font-mono">(Count(ctx) / |O|) × 100% across Class / Play / Home</td>
                  <td className="py-2 px-3">≥ 20% per context</td>
                </tr>
                <tr>
                  <td className="py-2 px-3 font-semibold">Weekly Momentum</td>
                  <td className="py-2 px-3 font-mono">W(k) = |&#123; o ∈ O : o.wk = k &#125;|</td>
                  <td className="py-2 px-3">Steady/rising trend</td>
                </tr>
                <tr>
                  <td className="py-2 px-3 font-semibold">Parent Engagement</td>
                  <td className="py-2 px-3 font-mono">Consent% = Consented/|S|; Home% = |O_home|/|O|</td>
                  <td className="py-2 px-3">≥ 75% &amp; ≥ 1 home note/child</td>
                </tr>
                <tr>
                  <td className="py-2 px-3 font-semibold">Hidden Talent Lift</td>
                  <td className="py-2 px-3 font-mono">Students Consistent in Play/Home with 0 in Class</td>
                  <td className="py-2 px-3">≥ 30% of cohort</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl bg-[#EFF6FF] border border-[#2563EB]/25 space-y-2">
              <div className="text-xs font-bold text-[#1E40AF]">For Schools &amp; Principals</div>
              <p className="text-xs text-[#334155]">
                <strong>What&apos;s in it:</strong> Effortless NEP 2020 PARAKH compliance, zero term-end paperwork crush, and full DPDP AI governance.
              </p>
              <p className="text-xs text-[#475569]">
                <strong>How to read:</strong> Watch <em>Term Stories Ready</em> (target 10/10) before Discovery Day Release; if the <em>Home</em> donut slice dips &lt;20%, trigger a parent WhatsApp nudge.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-[#ECFDF5] border border-[#059669]/25 space-y-2">
              <div className="text-xs font-bold text-[#065F46]">For Teachers</div>
              <p className="text-xs text-[#334155]">
                <strong>What&apos;s in it:</strong> 20-second Whisper dictation, auto-collected Play Lab evidence, and instant draft Parent Cards.
              </p>
              <p className="text-xs text-[#475569]">
                <strong>How to read:</strong> Scan Matrix symbols (<span className="font-mono">—</span> invite next week, <span className="font-mono">●</span> Emerging, <span className="font-mono">●●</span> Noticed, <span className="font-mono">◆</span> Consistent) and use child DISC blends to pair complementary lab teammates.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-[#FEF3C7] border border-[#D97706]/25 space-y-2">
              <div className="text-xs font-bold text-[#92400E]">For Parents</div>
              <p className="text-xs text-[#334155]">
                <strong>What&apos;s in it:</strong> Warm EN/HI/KN stories with real citations, concrete home curiosity prompts, and zero ranking anxiety.
              </p>
              <p className="text-xs text-[#475569]">
                <strong>How to read:</strong> Click any ID badge (like <span className="font-mono">o35</span>) to verify the exact moment; treat DISC % as <em>current favorite energies</em>, never test marks.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* EPISODE 06: TECH SPEC & DATA FLOW */}
      {episode === "tech" && (
        <div className="bg-white border-2 border-[#0F172A] rounded-2xl p-6 sm:p-8 space-y-5 shadow-[5px_5px_0_#0F172A]">
          <div className="text-xs font-mono font-semibold text-[#2563EB]">
            EPISODE 06 · TECHNICAL SPECIFICATION &amp; DATA FLOW
          </div>
          <h2 className="font-display text-2xl font-semibold text-[#0F172A]">
            How Data Travels Safely From Classroom Tablet to Family Story
          </h2>
          <p className="text-sm text-[#475569]">
            React 19 + TypeScript + Tailwind CSS v4 + Custom SVG Charts · Express (<span className="font-mono">server.ts</span>) · Gemini (<span className="font-mono">@google/genai</span>) · Free Offline Whisper WASM (<span className="font-mono">@huggingface/transformers</span>).
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            {[
              {
                step: "1. Browser Workspace",
                tone: "bg-[#EFF6FF] border-[#2563EB]/30",
                items: [
                  "Teacher / Student / Parent / Principal UI",
                  "Rubric & DISC math computed locally",
                  "Whisper tiny WASM voice (zero cloud audio)",
                ],
              },
              {
                step: "2. DPDP Redaction Prism",
                tone: "bg-[#ECFDF5] border-[#059669]/30",
                items: [
                  "Names stripped to Child 01..10 before AI transit",
                  "Respects Principal AI On/Off toggle",
                  "Local ruleEngine runs 100% offline when Off",
                ],
              },
              {
                step: "3. Express Server Proxy",
                tone: "bg-[#F8FAFC] border-[#0F172A]/15",
                items: [
                  "/api/ai/tag, /story, /ask, /recall, /check-example",
                  "/api/support/chat & /api/feedback",
                  "Guardrail regex blocks grades, ranks & careers",
                ],
              },
              {
                step: "4. Gemini + Family Output",
                tone: "bg-[#0F1F3D] text-white border-[#0F172A]",
                items: [
                  "gemini-4-hydrogen with strict JSON schema",
                  "Server-only API key (never in browser)",
                  "EN / HI / KN story + WhatsApp wa.me share",
                ],
              },
            ].map((b) => (
              <div key={b.step} className={`p-4 rounded-xl border ${b.tone} space-y-2`}>
                <div className="text-xs font-bold">{b.step}</div>
                <ul className="text-xs space-y-1 opacity-90 list-disc pl-4">
                  {b.items.map((it) => (
                    <li key={it}>{it}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* EPISODE 07: AI VS NON-AI & TRUST */}
      {episode === "trust" && (
        <div className="bg-white border-2 border-[#0F172A] rounded-2xl overflow-hidden shadow-[5px_5px_0_#0F172A]">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
            <div className="lg:col-span-7 p-6 sm:p-8 space-y-5">
              <div className="text-xs font-mono font-semibold text-[#2563EB]">
                EPISODE 07 · WHAT IS AI VS. WHAT IS NOT AI &amp; TRUST ARCHITECTURE
              </div>
              <h2 className="font-display text-2xl font-semibold text-[#0F172A]">
                Clear Separation Builds School &amp; Parent Trust
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-[#ECFDF5] border border-[#059669]/25 space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#065F46]">
                    <ShieldCheck className="w-4 h-4" />
                    <span>NOT AI (Deterministic / Local)</span>
                  </div>
                  <ul className="text-xs text-[#0F172A] space-y-1.5 list-disc pl-4">
                    <li>Rubric progression (Emerging / Noticed / Consistent)</li>
                    <li>Kid-friendly DISC style blend math</li>
                    <li>In-browser Whisper speech-to-text (WASM, local)</li>
                    <li>Name redaction &amp; banned-word guardrail filter</li>
                    <li>Full Rule Engine fallback when AI is switched Off</li>
                  </ul>
                </div>

                <div className="p-4 rounded-xl bg-[#EFF6FF] border border-[#2563EB]/25 space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#1E40AF]">
                    <Cpu className="w-4 h-4" />
                    <span>AI-Powered (Gemini via Server)</span>
                  </div>
                  <ul className="text-xs text-[#0F172A] space-y-1.5 list-disc pl-4">
                    <li>1-minute note strength suggestion</li>
                    <li>Multi-child paragraph recall splitting</li>
                    <li>EN / HI / KN Term Story synthesis with citations</li>
                    <li>Parent specificity helper for home notes</li>
                    <li>Ask Ankur &amp; Ankur Support Guide chat</li>
                  </ul>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 bg-[#E2E8F0] min-h-[260px] border-t-2 lg:border-t-0 lg:border-l-2 border-[#0F172A]">
              <ResilientImage
                src="/src/assets/images/anime_shield_guardian_1795947121989.jpg"
                alt="Anime privacy shield blocking grading marks while passing clean glowing student ribbons"
                title="DPDP Privacy & Guardrails"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      )}

      {/* EPISODE 08: RISKS, VULNERABILITIES & HONEST AUDIT */}
      {episode === "audit" && (
        <div className="bg-white border-2 border-[#0F172A] rounded-2xl p-6 sm:p-8 space-y-5 shadow-[5px_5px_0_#0F172A]">
          <div className="text-xs font-mono font-semibold text-[#2563EB]">
            EPISODE 08 · RISK CONTROLS, VULNERABILITIES &amp; HONEST SELF-AUDIT
          </div>
          <h2 className="font-display text-2xl font-semibold text-[#0F172A]">
            What&apos;s Working Well vs. What Needs Hardening Before District Scale
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="p-5 rounded-xl bg-[#ECFDF5] border border-[#059669]/25 space-y-2">
              <div className="text-sm font-semibold text-[#065F46]">What&apos;s Good Right Now</div>
              <ul className="text-xs text-[#0F172A] space-y-1.5 list-disc pl-4 leading-relaxed">
                <li>Complete 4-persona loop (Teacher, Student, Parent, Principal) synced live.</li>
                <li>Easy-to-digest SVG charts (Radar Web, Context Donut, DISC Compass, Stacked Bars).</li>
                <li>Zero cloud audio exposure thanks to local WASM Whisper transcription.</li>
                <li>Citation IDs + strict no-marks/no-ranks guardrails + Principal AI kill switch.</li>
              </ul>
            </div>

            <div className="p-5 rounded-xl bg-[#FEF3C7] border border-[#D97706]/25 space-y-2">
              <div className="text-sm font-semibold text-[#92400E]">What Needs Improvement (Roadmap)</div>
              <ul className="text-xs text-[#0F172A] space-y-1.5 list-disc pl-4 leading-relaxed">
                <li>Replace demo JSON/localStorage with PostgreSQL/Firestore + School SSO &amp; RBAC.</li>
                <li>Extend guardrail checks natively into Hindi &amp; Kannada phrasing.</li>
                <li>Conduct empirical inter-rater &amp; longitudinal psychometric validation across partner schools.</li>
                <li>Add Meta-verified WhatsApp Business templates &amp; CBSE/PARAKH PDF export.</li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* EPISODE 09: PITCH DECK */}
      {episode === "pitch" && (
        <div className="bg-[#0F1F3D] text-white border-2 border-[#0F172A] rounded-2xl p-6 sm:p-8 space-y-6 shadow-[6px_6px_0_#2563EB]">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs font-mono font-semibold text-[#FBBF24]">
                EPISODE 09 · SCHOOL BOARD &amp; INVESTOR PITCH LOGIC
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-white mt-1">
                Turning NEP 2020 Mandate into Every Child&apos;s Discovery Moment
              </h2>
            </div>
            <Sparkles className="w-6 h-6 text-[#FBBF24]" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-5 rounded-xl bg-white/6 border border-white/15 space-y-1.5">
              <div className="text-xs font-mono text-[#FBBF24]">01 · PROBLEM</div>
              <div className="text-base font-semibold">Marks Miss 80% of Strengths</div>
              <p className="text-xs text-[#CBD5E1] leading-relaxed">
                Written exams hide curiosity, debugging, and teamwork—while NEP 2020 Holistic Progress Cards bury teachers in paperwork.
              </p>
            </div>
            <div className="p-5 rounded-xl bg-white/6 border border-white/15 space-y-1.5">
              <div className="text-xs font-mono text-[#34D399]">02 · SOLUTION</div>
              <div className="text-base font-semibold">60s Voice + Play Lab + Family</div>
              <p className="text-xs text-[#CBD5E1] leading-relaxed">
                Teachers speak 1-minute notes, students solve hands-on missions, and families add regional-language stories over WhatsApp.
              </p>
            </div>
            <div className="p-5 rounded-xl bg-white/6 border border-white/15 space-y-1.5">
              <div className="text-xs font-mono text-[#38BDF8]">03 · MOAT &amp; GTM</div>
              <div className="text-base font-semibold">6-Week Class 6 Pilot Wedge</div>
              <p className="text-xs text-[#CBD5E1] leading-relaxed">
                Zero-ranking psychometry, offline-capable Whisper WASM, and parent WhatsApp engagement drive bottom-up school adoption.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-white/15">
            <div className="flex items-center gap-2 text-xs text-[#CBD5E1]">
              <Users className="w-4 h-4 text-[#38BDF8]" />
              <span>Ready to inspect every workflow live in Class 6B</span>
            </div>
            <div className="flex items-center gap-3">
              <a
                href="/ankur-blueprint.html"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white border border-white/25 hover:bg-white/10 rounded-xl"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Open Standalone HTML</span>
              </a>
              <button
                type="button"
                onClick={() => onNavigateRole("teacher", "today")}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#0F172A] bg-[#FBBF24] hover:bg-[#F59E0B] rounded-xl cursor-pointer"
              >
                <span>Open Live Demo</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
