import { useState } from "react";
import { ArrowRight, Presentation, RotateCcw, X } from "lucide-react";
import { GUIDED_TOUR_STEPS, PRESENTER_CUTS } from "../data/seedData";
import type { UserRole } from "../types";

interface GuideAndPresenterProps {
  mode: "tour" | "presenter" | null;
  onClose: () => void;
  onNavigate: (role: UserRole, tab: string) => void;
  onResetDemo: () => void;
}

export function GuideAndPresenterModal({
  mode,
  onClose,
  onNavigate,
  onResetDemo,
}: GuideAndPresenterProps) {
  const [cut, setCut] = useState<"5min" | "12min">("5min");

  if (!mode) return null;

  return (
    <div className="fixed inset-0 z-50 bg-[#0F172A]/45 flex items-center justify-center p-4">
      <div className="bg-white border border-[#0F172A]/12 rounded-2xl max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6 sm:p-8 space-y-6 shadow-xl">
        <div className="flex items-start justify-between gap-4 border-b border-[#0F172A]/10 pb-4">
          <div>
            <div className="text-xs font-medium text-[#2563EB]">
              {mode === "tour" ? "Guided tour" : "Presenter mode"}
            </div>
            <h2 className="font-display text-2xl font-semibold text-[#0F172A] mt-0.5">
              {mode === "tour"
                ? "Explore every Ankur workflow"
                : PRESENTER_CUTS[cut].label}
            </h2>
          </div>
          <button
            type="button"
            aria-label="Close modal"
            onClick={onClose}
            className="p-2 text-[#64748B] hover:text-[#0F172A] rounded-lg hover:bg-[#F1F5F9] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {mode === "tour" ? (
          <div className="space-y-4">
            <div className="divide-y divide-[#0F172A]/8">
              {GUIDED_TOUR_STEPS.map((step) => (
                <div
                  key={step.title}
                  className="py-3.5 first:pt-0 flex items-start justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="text-sm font-semibold text-[#0F172A]">
                      {step.title}
                    </div>
                    <p className="text-xs text-[#475569] leading-relaxed">
                      {step.summary}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onNavigate(step.role, step.tab);
                      onClose();
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-[#1E40AF] bg-[#EFF6FF] hover:bg-[#DBEAFE] rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>Jump</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between pt-4 border-t border-[#0F172A]/10">
              <span className="text-xs text-[#64748B]">
                Restore clean Class 6B pilot data at any time
              </span>
              <button
                type="button"
                onClick={() => {
                  onResetDemo();
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#0F172A] bg-[#F1F5F9] hover:bg-[#E2E8F0] rounded-lg cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset demo data</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-1 p-1 bg-[#E2E8F0] rounded-lg">
                {(["5min", "12min"] as const).map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setCut(c)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                      cut === c ? "bg-white text-[#0F172A] shadow-xs" : "text-[#475569]"
                    }`}
                  >
                    {c === "5min" ? "5-minute cut" : "12-minute cut"}
                  </button>
                ))}
              </div>
              <span className="text-xs text-[#64748B] flex items-center gap-1.5">
                <Presentation className="w-3.5 h-3.5 text-[#2563EB]" />
                <span>{PRESENTER_CUTS[cut].schoolNote}</span>
              </span>
            </div>

            <div className="divide-y divide-[#0F172A]/8">
              {PRESENTER_CUTS[cut].beats.map((beat) => (
                <div
                  key={beat.time}
                  className="py-3.5 first:pt-0 flex items-start justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="text-xs font-mono text-[#2563EB] tabular-nums">
                      {beat.time} · {beat.title}
                    </div>
                    <p className="text-sm text-[#334155] leading-relaxed">
                      {beat.talkingPoint}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onNavigate(beat.role, beat.tab);
                      onClose();
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>Open</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
