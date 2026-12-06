 
# 🌱 Ankur

> **Discover every child’s natural strengths through play.**

[![TypeScript](https://img.shields.io/badge/TypeScript-87.3%25-3178C6)](...)
[![License](https://img.shields.io/badge/license-TBD-lightgrey)](...)
[![NEP 2020](https://img.shields.io/badge/aligned-NEP%202020-orange)](...)

**Ankur** is a play-based discovery platform for Indian schools, aligned with the NEP 2020 and NCERT PARAKH Holistic Progress Card (HPC) principles.

It helps teachers, students, parents, and school leaders notice how children approach challenges—using interactive missions instead of marks, ranking, or IQ-style labels.

---

## ✨ Why Ankur?

Children do not need to be labelled. They need opportunities to demonstrate, reflect, and grow.

Ankur turns classroom observations into:

- 🎮 Interactive play missions
- 🌱 Evidence-backed strength profiles
- 📖 Warm, bilingual family stories
- 🤝 Teacher guidance grounded in observed moments
- 🔐 Privacy-first AI assistance

---

## 🎮 How It Works

```text
Play a mission
      ↓
Observe a child’s choices
      ↓
Capture a meaningful moment
      ↓
Understand their strengths
      ↓
Share an evidence-based story
Example mission
Monsoon Rescue

A child helps a community prepare for heavy rain. Along the way, they choose when to cooperate, plan resources, ask for help, or try a new idea.

Ankur does not judge the answer. It notices the approach.

👥 Four Workspaces
Workspace	What it helps people do
Teacher	Record 1-minute observations and review Class 6B strength patterns
Student Play Lab	Complete missions and build a personal “My Sprouts” profile
Parent	Read term stories in English, Hindi, or Kannada
Principal	Review anonymized school insights and AI/privacy settings
📖 Conversation-Based Stories
Stories should feel like an interactive conversation instead of a long report.

Text
🌧️ The rain has started…

A bridge in the village is blocked.
What will you try first?

[Help a teammate]  [Look for another route]  [Ask for a hint]
After each choice, Ankur continues with a short scene and one reflection:

“You tried another route after the bridge became blocked.”

The child can then choose how that moment felt:

“That was easy”
“I needed help”
“I want to try again”
🧩 Built For Engagement
One short decision per screen
Two or three clear choices
Friendly illustrations and motion
Read-aloud and bilingual prompts
Optional story branching
Visible progress without rankings
A small, satisfying story ending
Evidence details hidden behind “Why is this here?”
🔐 Privacy and AI Guardrails
Ankur is designed around privacy and responsible use:

Student names are removed before Gemini requests
AI calls happen through server-side proxy routes
School-level administrators can disable AI
A deterministic rule engine provides fallback responses
Rank, marks, IQ, and career-prediction language is blocked
Microphone input is processed locally in the browser
Research exports use pseudonymous Child 01–10 identifiers
Evidence and fairness checks reduce unsupported conclusions
🛠️ Tech Stack
Area	Technology
Frontend	React 19, TypeScript, Vite, Tailwind CSS
Icons and motion	Lucide, Motion
Backend	Express, TypeScript
AI	Google Gemini through server-side routes
Voice	Whisper WASM running in a local Web Worker
Charts	Interactive radar and strength visualizations
Database	PLpgSQL-backed persistence
📁 Project Structure
Text
.
├── server.ts                 # Express server, APIs, guardrails
├── index.html                # SPA entry point
├── public/
│   └── ankur-blueprint.html  # Story blueprint and technical specification
├── src/
│   ├── App.tsx               # Workspaces and role switcher
│   ├── components/           # UI workspaces, Play Lab, and charts
│   ├── data/                 # Missions, strengths, and translations
│   ├── hooks/                # Persistent application state
│   ├── services/             # Client API and voice integrations
│   ├── utils/                # Evidence rules and rule-based fallbacks
│   └── workers/              # Local Whisper worker
└── tests/
    └── phase1_validity.test.ts
🚀 Getting Started
1. Configure the environment
Copy .env.example and add the required values:

bash
GEMINI_API_KEY="your-gemini-api-key"
APP_URL="http://localhost:3000"

# Optional Meta WhatsApp Cloud API credentials
WHATSAPP_ACCESS_TOKEN=""
WHATSAPP_PHONE_NUMBER_ID=""
WHATSAPP_VERIFY_TOKEN=""
2. Install and run
bash
npm install
npm run dev
Open:

Text
http://localhost:3000
The API health check is available at:

Text
GET /api/health
🧪 Quality and Validation
bash
# TypeScript validation
npm run lint

# Phase 1 psychometric and validity tests
npx tsx tests/phase1_validity.test.ts

# Production build
npm run build

# Start the production server
npm start
🗺️ Recommended Next Screens
For the first experience
Mission selection
A short illustrated introduction
Three decision-based story moments
One child reflection
A personalised story ending
Optional parent or teacher sharing
For the conversation prototype
Start with one mission and one story path. Test:

Whether children understand every choice
Whether the story is short enough
Whether the UI feels playful rather than evaluative
Whether teachers trust the observations
Whether AI and rule-based output stay consistent
🌈 Design Principles
Play first: interactions should feel natural, not like a test
Observe, don’t rank: strengths are contextual, not fixed labels
Say less: keep the interface short and let children explore
Make AI understandable: show why evidence supports a story
Protect students: pseudonymize, redact, and minimize data
Support growth: describe possible next steps rather than fixed identities
