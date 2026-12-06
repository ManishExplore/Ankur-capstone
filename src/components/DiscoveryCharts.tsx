import { useState } from "react";
import { REPORTED_STRENGTHS, STRENGTHS } from "../data/seedData";
import type { Observation, PlayPick, StrengthId } from "../types";
import {
  computeChildDiscProfile,
  DISC_STYLES,
  type DiscStyleId,
} from "../utils/discEngine";

interface StrengthRadarChartProps {
  observations: Observation[];
  title?: string;
  subtitle?: string;
  size?: number;
  includeShadow?: boolean;
}

export function StrengthRadarChart({
  observations,
  title = "Strength Discovery Web",
  subtitle = "Hover any corner to inspect Class, Play Lab, and Home moments",
  size = 270,
  includeShadow = false,
}: StrengthRadarChartProps) {
  const [hoveredId, setHoveredId] = useState<StrengthId | null>(null);
  const axes = includeShadow ? STRENGTHS : REPORTED_STRENGTHS;

  const counts = axes.map((str) => {
    const mine = observations.filter((o) => o.c.includes(str.id));
    return {
      id: str.id,
      shortName: str.shortName,
      name: str.name,
      total: mine.length,
      classCount: mine.filter((o) => o.ctx === "class").length,
      playCount: mine.filter((o) => o.ctx === "play").length,
      homeCount: mine.filter((o) => o.ctx === "home").length,
    };
  });

  const maxVal = Math.max(3, ...counts.map((c) => c.total));
  const cx = size / 2;
  const cy = size / 2;
  const radius = size * 0.33;
  const totalAxes = axes.length;

  const pointAt = (index: number, r: number) => {
    const angle = (Math.PI * 2 * index) / totalAxes - Math.PI / 2;
    return {
      x: cx + r * Math.cos(angle),
      y: cy + r * Math.sin(angle),
    };
  };

  const rings = [0.33, 0.66, 1];
  const dataPoints = counts.map((c, idx) => {
    const ratio = c.total === 0 ? 0.08 : Math.min(1, c.total / maxVal);
    return pointAt(idx, radius * ratio);
  });
  const polygonPoints = dataPoints.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");

  const activeItem =
    counts.find((c) => c.id === hoveredId) ??
    [...counts].sort((a, b) => b.total - a.total)[0];

  return (
    <div className="space-y-3">
      {(title || subtitle) && (
        <div>
          {title && <h3 className="text-sm font-semibold text-[#0F172A]">{title}</h3>}
          {subtitle && <p className="text-xs text-[#64748B] mt-0.5">{subtitle}</p>}
        </div>
      )}

      <div className="flex flex-col sm:flex-row items-center gap-4">
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          role="img"
          aria-label={title}
          className="shrink-0 overflow-visible"
        >
          {/* Concentric polygon grid */}
          {rings.map((ring) => {
            const pts = axes.map((_, i) => pointAt(i, radius * ring))
              .map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`)
              .join(" ");
            return (
              <polygon
                key={ring}
                points={pts}
                fill="none"
                stroke="#CBD5E1"
                strokeWidth="1"
                strokeDasharray={ring < 1 ? "2 3" : undefined}
              />
            );
          })}

          {/* Axis spokes */}
          {axes.map((s, idx) => {
            const outer = pointAt(idx, radius);
            const labelPt = pointAt(idx, radius + 24);
            const isHovered = hoveredId === s.id;
            return (
              <g
                key={s.id}
                className="cursor-pointer"
                onMouseEnter={() => setHoveredId(s.id)}
                onFocus={() => setHoveredId(s.id)}
              >
                <line
                  x1={cx}
                  y1={cy}
                  x2={outer.x}
                  y2={outer.y}
                  stroke={isHovered ? "#2563EB" : "#E2E8F0"}
                  strokeWidth={isHovered ? "1.5" : "1"}
                />
                <text
                  x={labelPt.x}
                  y={labelPt.y}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fontSize="10.5"
                  fontWeight={isHovered ? "700" : "500"}
                  fill={isHovered ? "#2563EB" : "#475569"}
                >
                  {s.shortName}
                </text>
              </g>
            );
          })}

          {/* Filled discovery area */}
          <polygon
            points={polygonPoints}
            fill="rgba(37, 99, 235, 0.16)"
            stroke="#2563EB"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />

          {/* Interactive vertices */}
          {counts.map((c, idx) => {
            const pt = dataPoints[idx];
            const isHovered = hoveredId === c.id;
            return (
              <circle
                key={c.id}
                cx={pt.x}
                cy={pt.y}
                r={isHovered ? 5.5 : 3.8}
                fill={c.total > 0 ? "#059669" : "#94A3B8"}
                stroke="#FFFFFF"
                strokeWidth="1.5"
                className="cursor-pointer transition-all"
                onMouseEnter={() => setHoveredId(c.id)}
              />
            );
          })}
        </svg>

        {activeItem && (
          <div className="flex-1 w-full bg-[#F8FAFC] border border-[#0F172A]/8 rounded-xl p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-semibold text-[#0F172A]">{activeItem.name}</span>
              <span className="text-xs font-mono font-semibold text-[#2563EB] tabular-nums">
                {activeItem.total} moments
              </span>
            </div>
            <div className="space-y-1.5 text-xs">
              <div className="flex items-center justify-between text-[#334155]">
                <span>Classroom</span>
                <span className="font-mono tabular-nums font-medium text-[#2563EB]">
                  {activeItem.classCount}
                </span>
              </div>
              <div className="flex items-center justify-between text-[#334155]">
                <span>Play Lab</span>
                <span className="font-mono tabular-nums font-medium text-[#059669]">
                  {activeItem.playCount}
                </span>
              </div>
              <div className="flex items-center justify-between text-[#334155]">
                <span>Home</span>
                <span className="font-mono tabular-nums font-medium text-[#D97706]">
                  {activeItem.homeCount}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

interface ContextBalanceDonutProps {
  observations: Observation[];
  title?: string;
}

export function ContextBalanceDonut({
  observations,
  title = "3-Context Evidence Mix",
}: ContextBalanceDonutProps) {
  const [hoveredCtx, setHoveredCtx] = useState<"class" | "play" | "home" | null>(null);
  const classCount = observations.filter((o) => o.ctx === "class").length;
  const playCount = observations.filter((o) => o.ctx === "play").length;
  const homeCount = observations.filter((o) => o.ctx === "home").length;
  const total = Math.max(1, classCount + playCount + homeCount);

  const slices = [
    { id: "class" as const, label: "Classroom", count: classCount, color: "#2563EB" },
    { id: "play" as const, label: "Play Lab", count: playCount, color: "#059669" },
    { id: "home" as const, label: "Home", count: homeCount, color: "#D97706" },
  ];

  const r = 46;
  const circumference = 2 * Math.PI * r;
  let offset = 0;

  return (
    <div className="space-y-3">
      <div className="text-sm font-semibold text-[#0F172A]">{title}</div>
      <div className="flex items-center gap-5">
        <div className="relative w-32 h-32 shrink-0">
          <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90" role="img" aria-label={title}>
            <circle cx="60" cy="60" r={r} fill="none" stroke="#F1F5F9" strokeWidth="14" />
            {slices.map((sl) => {
              const seg = (sl.count / total) * circumference;
              const currentOffset = offset;
              offset += seg;
              return (
                <circle
                  key={sl.id}
                  cx="60"
                  cy="60"
                  r={r}
                  fill="none"
                  stroke={sl.color}
                  strokeWidth={hoveredCtx === sl.id ? "17" : "14"}
                  strokeDasharray={`${seg} ${circumference}`}
                  strokeDashoffset={-currentOffset}
                  className="transition-all cursor-pointer"
                  onMouseEnter={() => setHoveredCtx(sl.id)}
                  onMouseLeave={() => setHoveredCtx(null)}
                />
              );
            })}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            <span className="text-xl font-semibold tabular-nums text-[#0F172A]">
              {observations.length}
            </span>
            <span className="text-[11px] text-[#64748B]">moments</span>
          </div>
        </div>

        <div className="flex-1 space-y-2">
          {slices.map((sl) => {
            const pct = Math.round((sl.count / total) * 100);
            return (
              <div
                key={sl.id}
                onMouseEnter={() => setHoveredCtx(sl.id)}
                onMouseLeave={() => setHoveredCtx(null)}
                className="flex items-center justify-between gap-2 text-xs py-1 px-2 rounded-lg hover:bg-[#F8FAFC] transition-colors cursor-default"
              >
                <div className="flex items-center gap-2">
                  <span
                    className="w-2.5 h-2.5 rounded-xs shrink-0"
                    style={{ backgroundColor: sl.color }}
                  />
                  <span className="font-medium text-[#334155]">{sl.label}</span>
                </div>
                <span className="font-mono tabular-nums text-[#0F172A]">
                  {sl.count} ({pct}%)
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

interface StackedStrengthBarChartProps {
  observations: Observation[];
  includeShadow?: boolean;
}

export function StackedStrengthBarChart({
  observations,
  includeShadow = false,
}: StackedStrengthBarChartProps) {
  const axes = includeShadow ? STRENGTHS : REPORTED_STRENGTHS;
  const rows = axes.map((str) => {
    const mine = observations.filter((o) => o.c.includes(str.id));
    return {
      id: str.id,
      name: str.shortName,
      fullName: str.name,
      classCount: mine.filter((o) => o.ctx === "class").length,
      playCount: mine.filter((o) => o.ctx === "play").length,
      homeCount: mine.filter((o) => o.ctx === "home").length,
      total: mine.length,
    };
  });

  const maxTotal = Math.max(4, ...rows.map((r) => r.total));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-[#0F172A]">
            Where each strength shows up
          </h3>
          <p className="text-xs text-[#64748B] mt-0.5">
            Spot strengths that unlock in Play Lab & Home beyond classroom tests
          </p>
        </div>
        <div className="flex items-center gap-4 text-xs text-[#475569]">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#2563EB]" />
            Classroom
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#059669]" />
            Play Lab
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#D97706]" />
            Home
          </span>
        </div>
      </div>

      <div className="space-y-2.5">
        {rows.map((r) => {
          const cW = (r.classCount / maxTotal) * 100;
          const pW = (r.playCount / maxTotal) * 100;
          const hW = (r.homeCount / maxTotal) * 100;
          return (
            <div key={r.id} className="grid grid-cols-12 items-center gap-3 text-xs">
              <div className="col-span-4 sm:col-span-3 font-medium text-[#0F172A] truncate">
                {r.name}
              </div>
              <div className="col-span-6 sm:col-span-7 h-4 bg-[#F1F5F9] rounded-full overflow-hidden flex">
                {r.classCount > 0 && (
                  <div
                    className="h-full bg-[#2563EB]"
                    style={{ width: `${cW}%` }}
                    title={`Classroom: ${r.classCount}`}
                  />
                )}
                {r.playCount > 0 && (
                  <div
                    className="h-full bg-[#059669]"
                    style={{ width: `${pW}%` }}
                    title={`Play Lab: ${r.playCount}`}
                  />
                )}
                {r.homeCount > 0 && (
                  <div
                    className="h-full bg-[#D97706]"
                    style={{ width: `${hW}%` }}
                    title={`Home: ${r.homeCount}`}
                  />
                )}
              </div>
              <div className="col-span-2 text-right font-mono tabular-nums text-[#334155]">
                {r.total}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

interface DiscCompassChartProps {
  observations: Observation[];
  picks: PlayPick[];
  studentId: string;
  studentName: string;
  audience?: "kid" | "adult";
  includeShadow?: boolean;
}

export function DiscCompassChart({
  observations,
  picks,
  studentId,
  studentName,
  audience = "adult",
  includeShadow = false,
}: DiscCompassChartProps) {
  const profile = computeChildDiscProfile(observations, picks, studentId, { includeShadow });
  const [selectedId, setSelectedId] = useState<DiscStyleId>(profile.primary.id);
  const selectedShare =
    profile.shares.find((s) => s.id === selectedId) ?? profile.primary;

  // 4-quadrant SVG compass angles
  const quadAngles: Record<DiscStyleId, { start: number; end: number }> = {
    C: { start: -180, end: -90 },
    D: { start: -90, end: 0 },
    I: { start: 0, end: 90 },
    S: { start: 90, end: 180 },
  };

  const maxPct = Math.max(35, ...profile.shares.map((s) => s.percent));
  const cx = 100;
  const cy = 100;

  const arcSectorPath = (startDeg: number, endDeg: number, r: number) => {
    const rad = (deg: number) => (deg * Math.PI) / 180;
    const x1 = cx + r * Math.cos(rad(startDeg));
    const y1 = cy + r * Math.sin(rad(startDeg));
    const x2 = cx + r * Math.cos(rad(endDeg));
    const y2 = cy + r * Math.sin(rad(endDeg));
    return `M ${cx} ${cy} L ${x1.toFixed(1)} ${y1.toFixed(1)} A ${r} ${r} 0 0 1 ${x2.toFixed(
      1,
    )} ${y2.toFixed(1)} Z`;
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-[#0F172A]">
            {audience === "kid"
              ? "My Play Style Compass (Non-Judgmental DISC)"
              : `${studentName}'s Play & Work Style Blend (Kid-Friendly DISC)`}
          </h3>
          <p className="text-xs text-[#64748B] mt-0.5">{profile.blendHeadline}</p>
        </div>
        <span className="text-[11px] font-medium text-[#059669]">
          {profile.evidenceCount} observed moments
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
        {/* Radial 4-quadrant compass SVG */}
        <div className="md:col-span-5 flex flex-col items-center">
          <svg
            width="200"
            height="200"
            viewBox="0 0 200 200"
            role="img"
            aria-label="Kid-friendly DISC energy compass"
          >
            <circle cx={cx} cy={cy} r="78" fill="#F8FAFC" stroke="#E2E8F0" strokeWidth="1.5" />
            <circle cx={cx} cy={cy} r="52" fill="none" stroke="#E2E8F0" strokeDasharray="3 3" />
            <circle cx={cx} cy={cy} r="26" fill="none" stroke="#E2E8F0" strokeDasharray="3 3" />

            {profile.shares.map((share) => {
              const { start, end } = quadAngles[share.id];
              const radius = 20 + (share.percent / maxPct) * 56;
              const isSelected = selectedShare.id === share.id;
              return (
                <path
                  key={share.id}
                  d={arcSectorPath(start, end, radius)}
                  fill={share.meta.colorHex}
                  fillOpacity={isSelected ? 0.85 : 0.45}
                  stroke="#FFFFFF"
                  strokeWidth="2"
                  className="cursor-pointer transition-opacity"
                  onClick={() => setSelectedId(share.id)}
                />
              );
            })}

            <line x1={cx} y1="20" x2={cx} y2="180" stroke="#CBD5E1" strokeWidth="1" />
            <line x1="20" y1={cy} x2="180" y2={cy} stroke="#CBD5E1" strokeWidth="1" />
            <circle cx={cx} cy={cy} r="14" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.5" />
            <text
              x={cx}
              y={cy + 3.5}
              textAnchor="middle"
              fontSize="10"
              fontWeight="700"
              fill="#0F172A"
            >
              DISC
            </text>

            {/* Quadrant letter markers */}
            <text x="48" y="45" fontSize="11" fontWeight="700" fill="#0284C7">C</text>
            <text x="145" y="45" fontSize="11" fontWeight="700" fill="#2563EB">D</text>
            <text x="145" y="162" fontSize="11" fontWeight="700" fill="#D97706">I</text>
            <text x="48" y="162" fontSize="11" fontWeight="700" fill="#059669">S</text>
          </svg>
        </div>

        {/* 4 energy bars + non-judgmental insight card */}
        <div className="md:col-span-7 space-y-3">
          <div className="space-y-2">
            {profile.shares.map((share) => {
              const active = selectedShare.id === share.id;
              return (
                <button
                  key={share.id}
                  type="button"
                  onClick={() => setSelectedId(share.id)}
                  className={`w-full text-left p-2.5 rounded-xl border transition-colors cursor-pointer ${
                    active
                      ? "bg-[#F8FAFC] border-[#2563EB]/40"
                      : "bg-white border-[#0F172A]/8 hover:bg-[#F8FAFC]"
                  }`}
                >
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-semibold text-[#0F172A]">
                      {share.meta.code} · {share.meta.kidTitle}{" "}
                      <span className="font-normal text-[#64748B]">({share.meta.subtitle})</span>
                    </span>
                    <span className="font-mono tabular-nums font-semibold text-[#0F172A]">
                      {share.percent}%
                    </span>
                  </div>
                  <div className="h-2 bg-[#F1F5F9] rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${share.percent}%`,
                        backgroundColor: share.meta.colorHex,
                      }}
                    />
                  </div>
                </button>
              );
            })}
          </div>

          <div className={`rounded-xl p-3.5 text-xs space-y-1 ${selectedShare.meta.tintBg}`}>
            <div className={`font-semibold ${selectedShare.meta.tintText}`}>
              {selectedShare.meta.kidTitle} ({selectedShare.percent}% observed energy)
            </div>
            <p className="text-[#334155] leading-relaxed">
              {audience === "kid"
                ? selectedShare.meta.kidSummary
                : selectedShare.meta.adultCue}
            </p>
            <p className="text-[#475569] italic">{selectedShare.meta.growthTip}</p>
          </div>
        </div>
      </div>

      <p className="text-[11px] text-[#64748B] leading-relaxed">
        {profile.nonJudgmentalNote} Notice: {DISC_STYLES[profile.primary.id].kidTitle} is a natural starting style, not a label or ranking.
      </p>
    </div>
  );
}

export function WeeklyPulseSparkline({ observations }: { observations: Observation[] }) {
  const weeks = [1, 2, 3, 4, 5, 6, 7];
  const counts = weeks.map((w) => observations.filter((o) => o.wk === w).length);
  const max = Math.max(4, ...counts);
  const w = 240;
  const h = 64;
  const padX = 10;
  const padY = 8;

  const pts = counts.map((c, idx) => {
    const x = padX + (idx / (weeks.length - 1)) * (w - padX * 2);
    const y = h - padY - (c / max) * (h - padY * 2);
    return { x, y, count: c, week: weeks[idx] };
  });

  const linePath = pts.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");
  const areaPath = `${linePath} L ${pts[pts.length - 1].x.toFixed(1)} ${h - padY} L ${pts[0].x.toFixed(
    1,
  )} ${h - padY} Z`;

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-[#334155]">Weekly noticing momentum</span>
        <span className="font-mono text-[#059669] tabular-nums">Weeks 1–7</span>
      </div>
      <svg
        viewBox={`0 0 ${w} ${h}`}
        className="w-full h-16 overflow-visible"
        role="img"
        aria-label="Weekly observation pulse"
      >
        <path d={areaPath} fill="rgba(5, 150, 105, 0.14)" />
        <path d={linePath} fill="none" stroke="#059669" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        {pts.map((p) => (
          <g key={p.week}>
            <circle cx={p.x} cy={p.y} r="3" fill="#2563EB" stroke="#FFFFFF" strokeWidth="1.2" />
            <text
              x={p.x}
              y={h - 0}
              textAnchor="middle"
              fontSize="8.5"
              fill="#64748B"
            >
              W{p.week}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}
