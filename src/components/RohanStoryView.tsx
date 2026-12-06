import { useState } from "react";
import { ArrowRight, BookOpen, Compass, ShieldCheck, Users } from "lucide-react";
import { STORY_ROHAN } from "../data/seedData";
import type { Language, UserRole } from "../types";
import { ResilientImage, SproutMark } from "./SproutMark";

interface RohanStoryViewProps {
  language: Language;
  onLanguageChange: (lang: Language) => void;
  onSelectRole: (role: UserRole) => void;
  onDismiss: () => void;
}

const ROLE_CARDS: {
  role: UserRole;
  title: string;
  subtitle: string;
  detail: string;
  icon: typeof BookOpen;
}[] = [
  {
    role: "teacher",
    title: "Teacher",
    subtitle: "Class 6B daily noticing",
    detail: "1-minute observation logging, voice recall, and live Play Lab board.",
    icon: BookOpen,
  },
  {
    role: "student",
    title: "Child",
    subtitle: "Play Lab missions",
    detail: "Monsoon Rescue, Bridge Builder, and Broken Machine challenges.",
    icon: Compass,
  },
  {
    role: "parent",
    title: "Parent",
    subtitle: "Child's story & home moments",
    detail: "Read your child's term story in English, Hindi, or Kannada.",
    icon: Users,
  },
  {
    role: "principal",
    title: "Principal",
    subtitle: "School overview & Ask Ankur",
    detail: "Ask evidence questions, inspect DPDP guardrails, and toggle AI.",
    icon: ShieldCheck,
  },
];

export function RohanStoryView({
  language,
  onLanguageChange,
  onSelectRole,
  onDismiss,
}: RohanStoryViewProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const copy = STORY_ROHAN[language];
  const step = copy.steps[stepIndex];
  const isLast = stepIndex === copy.steps.length - 1;

  return (
    <div className="min-h-screen bg-[#F7F9FC] text-[#0F172A] flex flex-col">
      <header className="max-w-6xl w-full mx-auto px-6 py-5 flex items-center justify-between gap-8 border-b border-[#0F172A]/8">
        <div className="flex items-center gap-3 whitespace-nowrap shrink-0">
          <SproutMark size={30} />
          <span className="font-display text-xl font-semibold tracking-tight text-[#0F172A]">
            Ankur
          </span>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#E2E8F0] rounded-lg">
          {(["en", "hi", "kn"] as Language[]).map((code) => (
            <button
              key={code}
              type="button"
              onClick={() => onLanguageChange(code)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                language === code
                  ? "bg-white text-[#0F172A] shadow-xs"
                  : "text-[#475569] hover:text-[#0F172A]"
              }`}
            >
              {STORY_ROHAN[code].langLabel}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={onDismiss}
          className="px-4 py-2 text-xs font-medium text-[#0F172A] bg-white border border-[#0F172A]/12 rounded-lg hover:bg-[#F1F5F9] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {copy.skip}
        </button>
      </header>

      <main className="max-w-6xl w-full mx-auto px-6 py-10 flex-1 flex flex-col justify-center gap-10">
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch bg-white border border-[#0F172A]/10 rounded-2xl overflow-hidden">
          <div className="lg:col-span-6 relative min-h-[280px] bg-[#E2E8F0]">
            <ResilientImage
              src="/src/assets/images/story_rohan_discovery_1795627617497.jpg"
              alt="Class 6 students collaborating around a flood map and bamboo bridge model in a sunlit courtyard"
              title="Rohan's term in Class 6B"
              className="w-full h-full object-cover"
            />
          </div>

          <div className="lg:col-span-6 p-7 sm:p-9 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-xs text-[#64748B] font-medium">
                <span className="text-[#2563EB]">{copy.title}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">
                  {stepIndex + 1} / {copy.steps.length}
                </span>
                <span aria-hidden="true">·</span>
                <span>{step.context}</span>
              </div>

              <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#0F172A] text-balance">
                {step.heading}
              </h1>

              <p className="text-[15px] sm:text-base leading-relaxed text-[#334155]">
                {step.body}
              </p>
            </div>

            <div className="space-y-5 pt-4 border-t border-[#0F172A]/8">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                  {copy.steps.map((s, idx) => (
                    <button
                      key={s.heading}
                      type="button"
                      aria-label={`Story chapter ${idx + 1}`}
                      onClick={() => setStepIndex(idx)}
                      className={`h-2 rounded-full transition-all cursor-pointer ${
                        idx === stepIndex ? "w-7 bg-[#2563EB]" : "w-2 bg-[#0F172A]/15 hover:bg-[#0F172A]/30"
                      }`}
                    />
                  ))}
                </div>

                {!isLast ? (
                  <button
                    type="button"
                    onClick={() => setStepIndex((i) => Math.min(copy.steps.length - 1, i + 1))}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>{copy.next}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onSelectRole("teacher")}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>Open Teacher workspace</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )}
              </div>
              <p className="text-xs text-[#64748B]">{copy.subtitle}</p>
            </div>
          </div>
        </section>

        <section className="space-y-4">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="font-display text-xl font-semibold text-[#0F172A]">
              {copy.enter}
            </h2>
            <span className="text-xs text-[#64748B]">
              Class 6B pilot sandbox · Made-up student data · No marks or rankings
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {ROLE_CARDS.map((card) => {
              const Icon = card.icon;
              return (
                <button
                  key={card.role}
                  type="button"
                  onClick={() => onSelectRole(card.role)}
                  className="text-left bg-white border border-[#0F172A]/10 hover:border-[#2563EB] rounded-xl p-5 transition-colors flex flex-col justify-between gap-4 group cursor-pointer"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-[#2563EB]">
                        {card.subtitle}
                      </span>
                      <Icon className="w-4 h-4 text-[#64748B] group-hover:text-[#2563EB] transition-colors" />
                    </div>
                    <div className="text-lg font-semibold text-[#0F172A]">
                      {card.title}
                    </div>
                    <p className="text-sm text-[#475569] leading-snug">
                      {card.detail}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#2563EB]">
                    <span>Enter as {card.title}</span>
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}
