"use client";

import type { ReactNode } from "react";
import { useTween } from "@/lib/motion";
import type { Band, Tone } from "@/lib/types";
import styles from "./charts.module.css";

const TONE: Record<Tone, string> = {
  positive: "var(--positive)",
  neutral: "var(--neutral)",
  attention: "var(--attention)",
  support: "var(--support)",
};

/** Counts up from 0 to `value` when it first appears. */
export function CountUp({ value, decimals = 0, duration = 900 }: { value: number; decimals?: number; duration?: number }) {
  const shown = useTween(value, duration, 0);
  return <>{shown.toFixed(decimals)}</>;
}

/** Circular progress ring with an animated fill and the score in the middle. */
export function RadialRing({
  value,
  max,
  tone,
  size = 88,
  stroke = 9,
  children,
}: {
  value: number;
  max: number;
  tone: Tone;
  size?: number;
  stroke?: number;
  children?: ReactNode;
}) {
  const shown = useTween(value, 1000, 0);
  const r = (size - stroke) / 2;
  const circumference = 2 * Math.PI * r;
  const fraction = Math.max(0, Math.min(1, shown / max));
  return (
    <div className={styles.ring} style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true" style={{ transform: "rotate(-90deg)" }}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--rule)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={TONE[tone]}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - fraction)}
        />
      </svg>
      <div className={styles.ringCenter}>
        {children ?? (
          <span>
            <span className={styles.ringValue}>{Math.round(shown)}</span>
            <span className={styles.ringMax}>of {max}</span>
          </span>
        )}
      </div>
    </div>
  );
}

/** Speedometer-style gauge split into the check-in's bands, with a needle that swings to the score. */
export function SemiGauge({ score, max, bands }: { score: number; max: number; bands: Band[] }) {
  const shown = useTween(score, 1300, 0);
  const cx = 130;
  const cy = 128;
  const r = 100;
  const point = (fraction: number, radius = r) => {
    const theta = Math.PI * (1 - fraction);
    return [cx + radius * Math.cos(theta), cy - radius * Math.sin(theta)] as const;
  };
  const arc = (from: number, to: number) => {
    const [x1, y1] = point(from);
    const [x2, y2] = point(to);
    return `M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r} ${r} 0 0 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`;
  };
  const edges = [0, ...bands.slice(0, -1).map((b, i) => (b.max + bands[i + 1].min) / 2 / max), 1];
  const active = bands.find((b) => score >= b.min && score <= b.max);
  const [nx, ny] = point(Math.max(0, Math.min(1, shown / max)), r - 24);

  return (
    <svg viewBox="0 0 260 150" className={styles.semiGauge} role="img" aria-label={`Score ${score} out of ${max}, ${active?.label ?? ""}`}>
      {bands.map((band, i) => (
        <path
          key={band.key}
          d={arc(edges[i] + (i ? 0.008 : 0), edges[i + 1] - (i < bands.length - 1 ? 0.008 : 0))}
          fill="none"
          stroke={TONE[band.tone]}
          strokeWidth={band === active ? 20 : 13}
          strokeOpacity={band === active ? 1 : 0.25}
        />
      ))}
      {edges.slice(1, -1).map((edge) => {
        const [tx, ty] = point(edge, r + 18);
        return (
          <text key={edge} x={tx} y={ty} textAnchor="middle" className={styles.gaugeTick}>
            {Math.round(edge * max)}
          </text>
        );
      })}
      <line x1={cx} y1={cy} x2={nx} y2={ny} stroke="var(--ink)" strokeWidth="4.5" strokeLinecap="round" />
      <circle cx={cx} cy={cy} r="10" fill="var(--ink)" />
      <circle cx={cx} cy={cy} r="4" fill="var(--sheet)" />
      <text x={cx - r} y={cy + 20} textAnchor="middle" className={styles.gaugeTick}>
        0
      </text>
      <text x={cx + r} y={cy + 20} textAnchor="middle" className={styles.gaugeTick}>
        {max}
      </text>
    </svg>
  );
}

/** Tiny trend line for score cards. */
export function Sparkline({ values, max, width = 112, height = 34 }: { values: number[]; max: number; width?: number; height?: number }) {
  if (values.length < 2) return null;
  const points = values.map((value, i) => [3 + (i / (values.length - 1)) * (width - 6), height - 3 - (value / max) * (height - 6)]);
  const last = points[points.length - 1];
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true" className={styles.sparkline}>
      <polyline points={points.map((p) => p.join(",")).join(" ")} fill="none" stroke="var(--ink-faint)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={last[0]} cy={last[1]} r="3.5" fill="var(--ink)" />
    </svg>
  );
}
