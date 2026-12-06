Ankur
Play-based discovery of every child's natural strengths for Indian schools (Class 6B pilot workspace).
Ankur is designed in alignment with NEP 2020 and NCERT PARAKH Holistic Progress Card (HPC) principles. It helps teachers, students, parents, and principals notice how children approach problems, collaborate, and stay curious across Classroom, Play Lab, and Home—without marks, percentages, rankings, or career predictions.
Key Capabilities
Four Role-Based Workspaces
Teacher Workspace: 1-minute daily noticing, end-of-period multi-child quick recall, optional Gemini-assisted strength tagging (with student names redacted), Class 6B strength matrix, child profile drawers, HPC draft view, and live Play Lab coordination (6B-402).
Student Play Lab: Interactive play-based missions (Monsoon Rescue, Bridge Builder, Broken Machine), My Sprouts profile, shared-tablet turn switching, bilingual English / ಕನ್ನಡ prompts, and Web Speech read-aloud (en-IN / kn-IN).
Parent Portal: Evidence-cited term stories in English, Hindi (हिन्दी), and Kannada (ಕನ್ನಡ), WhatsApp card sharing (wa.me links and optional Meta Cloud API integration), and a Home Moment Specificity Helper that gently coaches praise into concrete observable examples.
Principal Console: School-wide Ask Ankur Q&A grounded in anonymized evidence, private Fairness Check across student groups, DPDP / AI-off governance toggle, academic calendar settings, and an append-only Audit Log.
Charts, Play Compass & Storytelling Blueprint
Interactive Discovery Charts: Strength coverage bars, multi-context radar charts, and a non-judgmental Kid-Friendly DISC Play Compass (Bold Trailblazer, Warm Spark, Steady Anchor, Curious Detective).
Feedback & Support Agent: Built-in feedback drawer persisted via /api/feedback alongside an Ankur Guide support chat (/api/support/chat).
Anime Story Blueprint & Tech Spec: Accessible inside the portal and at /ankur-blueprint.html, covering product architecture, rubric math, psychometric rationale, data flow, risk controls, and walkthroughs.
Phase 1 Psychometric Validity & Fairness Controls
Six Reported + Two Shadow Strengths: Reports pla, dia, per, cur, ide, and col to families while collecting ada and com in teacher-only shadow mode ("Still gathering evidence (not shown to parents yet)").
Configurable Evidence Rules (EVIDENCE_RULES vp1.0): Centralizes all weights, baselines, familiarity factors, and stage thresholds, stamping raw moment ingredients onto new observations.
Pseudonymous Research CSV Exports: Downloads code-only (Child 01..10) observation moments and roster metadata with zero student names or parent free-text.
Blind Expert Coding & Re-Test Support: Logs action-only PlaySessionRecord timelines (never audio/video/free text), tracks shared-tablet turns, pairs 2-week re-test sessions, exports separate blind coding packs vs. Ankur tags, and runs a client-side Cohen's kappa calculator (>= 0.6 target, < 0.4 rethink).
Choice Pre-Test & Share Check: Lets teachers run anonymous mission choice pre-tests (saving zero observations) and flags skewed mission choices (> 70% rewrite, > 85% do not use).
Behaviour-Only Persistence: Measures persistence strictly from observed retries and checks after setbacks with zero child self-rating items.
Fairness Check: Compares observation rates and "showing often" shares by gender, marks band, and home language, suppressing groups < 3 ("Too few to compare"), flagging gaps > 1.5x, and auditing Play Lab familiarity half-weights (0.5x).
Bilingual Prompts & Local Voice WER Check: Ships reviewed en/kn child prompts (with Phase 2 hi slot kept empty), teacher translation-review tracking, local in-browser Whisper WASM dictation (src/workers/whisperWorker.ts), and pure-TypeScript Word Error Rate (WER) diagnostics storing only metadata (never audio).
Privacy & AI Guardrails
Name Redaction: Student names are stripped/pseudonymized before server-side Gemini calls.
School-Level AI Toggle: Principals can disable AI completely (school.aiEnabled = false), falling back seamlessly to deterministic rule-based synthesis in src/utils/ruleEngine.ts.
Anti-Ranking Guardrails: Both server (server.ts) and client guardrails scan generated outputs for prohibited ranking, marks, IQ, or career-prediction terms.
Local Voice Processing: Microphone dictation runs inside the browser via @huggingface/transformers Whisper (whisper-tiny) with zero external audio uploads.
Tech Stack & Project Structure
Frontend: React 19, TypeScript, Vite 8, Tailwind CSS v4, Lucide icons, Motion
Backend: Express + TypeScript (tsx server.ts on port 3000, serving Vite middleware in development and dist/ in production)
AI & Voice: @google/genai (server-side proxy routes under /api/ai/* and /api/support/chat), @huggingface/transformers (client Web Worker)
Text
.
├── server.ts                      # Express server, API routes, guardrails, Vite middleware
├── index.html                     # SPA entry point
├── public/
│   └── ankur-blueprint.html       # Interactive Anime Story Blueprint & Tech Spec
├── src/
│   ├── App.tsx                    # Root workspace & role switcher
│   ├── types.ts                   # Core TypeScript domain types
│   ├── data/
│   │   ├── seedData.ts            # Strengths, STRENGTH_STATUS, Class 6B roster, missions
│   │   └── childTranslations.ts   # English & Kannada child prompts (needsReview tracking)
│   ├── hooks/
│   │   └── useAnkurState.ts       # Persistent app state, live Play Lab sync, audit logging
│   ├── utils/
│   │   ├── ruleEngine.ts          # EVIDENCE_RULES, local tagger/story/Ask Ankur fallbacks
│   │   ├── discEngine.ts          # Non-judgmental Kid-Friendly DISC Play Compass
│   │   └── phase1Validity.ts      # Pseudonymous CSVs, Cohen's kappa, fairness, choice share, WER
│   ├── services/                  # Client API wrappers (AI, support, voice, WhatsApp)
│   ├── workers/
│   │   └── whisperWorker.ts       # Local in-browser Whisper WASM transcription worker
│   └── components/                # Role workspaces, charts, Play Lab, Phase 1 validity panels
└── tests/
    └── phase1_validity.test.ts    # Automated Phase 1 validity & psychometric checks
Setup & Commands
1. Environment Variables
Copy .env.example and configure secrets in your environment:
Bash
GEMINI_API_KEY="your-gemini-api-key"
APP_URL="http://localhost:3000"

# Optional Meta WhatsApp Cloud API credentials (server-side only)
WHATSAPP_ACCESS_TOKEN=""
WHATSAPP_PHONE_NUMBER_ID=""
WHATSAPP_VERIFY_TOKEN=""
2. Install Dependencies & Run Dev Server
Bash
npm install
npm run dev
The app and API listen on http://localhost:3000 (health check at GET /api/health).
3. Build, Lint & Run Validity Tests
Bash
# TypeScript check
npm run lint

# Run Phase 1 psychometric & validity test suite
npx tsx tests/phase1_validity.test.ts

# Production build & start
npm run build
npm start
