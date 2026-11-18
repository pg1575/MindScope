"use client";

import { useEffect, useState } from "react";
import { usePrefersReducedMotion } from "@/lib/hooks";
import { useTween } from "@/lib/motion";

/**
 * MindScope's signature illustration: a hand-drawn face whose brows, eyes, mouth,
 * cheeks and colour morph continuously from 1 (very low) to 5 (great).
 * Fractional values are fine (e.g. a daily average of 3.6).
 */
const FILLS = ["#7586BD", "#9CABD3", "#C9CFDE", "#F2D47E", "#F6B04A"];
const INK = "#1B2A57";

function hexToRgb(hex: string): number[] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function moodColor(value: number): string {
  const v = Math.min(5, Math.max(1, value));
  const i = Math.min(3, Math.floor(v - 1));
  const t = v - 1 - i;
  const a = hexToRgb(FILLS[i]);
  const b = hexToRgb(FILLS[i + 1]);
  return `rgb(${a.map((c, k) => Math.round(c + (b[k] - c) * t)).join(",")})`;
}

export function MoodFace({
  value,
  size = 48,
  label,
  blink = false,
  animate = true,
}: {
  value: number;
  size?: number;
  /** Accessible name. Without it the face is decorative (hidden from screen readers). */
  label?: string;
  /** Occasional idle blink (off when reduced motion is on). */
  blink?: boolean;
  animate?: boolean;
}) {
  const reduced = usePrefersReducedMotion();
  const v = Math.min(5, Math.max(1, useTween(value, animate ? 420 : 0)));
  const [blinking, setBlinking] = useState(false);

  useEffect(() => {
    if (!blink || reduced) return;
    let open = 0;
    let close = 0;
    const schedule = () => {
      open = window.setTimeout(() => {
        setBlinking(true);
        close = window.setTimeout(() => {
          setBlinking(false);
          schedule();
        }, 140);
      }, 2600 + Math.random() * 3400);
    };
    schedule();
    return () => {
      window.clearTimeout(open);
      window.clearTimeout(close);
    };
  }, [blink, reduced]);

  const s = (v - 3) / 2; // -1 (very low) .. 1 (great)
  const sad = Math.min(s, 0);
  const happy = Math.max(s, 0);
  const happyEyes = Math.min(1, Math.max(0, (v - 4.15) / 0.6));
  const browInner = 33 + sad * 3.5 - happy * 3;
  const browOuter = 33 - sad * 2 - happy * 3;
  const half = 14 + happy * 4;
  const mouthY = 66 - happy;
  const curve = mouthY + s * 15;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
      style={{ display: "block", overflow: "visible", flexShrink: 0 }}
    >
      <circle cx="50" cy="51" r="41" fill={moodColor(v)} stroke={INK} strokeWidth="3" />
      <circle cx="26" cy="61" r="6.5" fill="#F08A8A" opacity={happy * 0.5} />
      <circle cx="74" cy="61" r="6.5" fill="#F08A8A" opacity={happy * 0.5} />
      <g stroke={INK} strokeWidth="3" strokeLinecap="round" fill="none">
        <path d={`M28 ${browOuter} L42 ${browInner}`} />
        <path d={`M58 ${browInner} L72 ${browOuter}`} />
        <path d={`M${50 - half} ${mouthY} Q50 ${curve} ${50 + half} ${mouthY}`} strokeWidth="3.4" />
        <g opacity={happyEyes}>
          <path d="M31 47 Q36.5 40.5 42 47" />
          <path d="M58 47 Q63.5 40.5 69 47" />
        </g>
      </g>
      <g fill={INK} opacity={1 - happyEyes}>
        <ellipse cx="36.5" cy="46" rx="4.3" ry={blinking ? 0.7 : 5} />
        <ellipse cx="63.5" cy="46" rx="4.3" ry={blinking ? 0.7 : 5} />
      </g>
    </svg>
  );
}
