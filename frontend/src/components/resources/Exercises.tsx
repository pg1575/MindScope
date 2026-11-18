"use client";

import { useEffect, useState } from "react";
import { usePrefersReducedMotion } from "@/lib/hooks";
import styles from "./resources.module.css";

interface Phase {
  label: string;
  seconds: number;
  kind: "in" | "hold" | "out";
}

const PATTERNS: Record<"breathing-box" | "breathing-exhale", Phase[]> = {
  "breathing-box": [
    { label: "Breathe in", seconds: 4, kind: "in" },
    { label: "Hold", seconds: 4, kind: "hold" },
    { label: "Breathe out", seconds: 4, kind: "out" },
    { label: "Hold", seconds: 4, kind: "hold" },
  ],
  "breathing-exhale": [
    { label: "Breathe in", seconds: 4, kind: "in" },
    { label: "Breathe out slowly", seconds: 6, kind: "out" },
  ],
};

const ease = (t: number) => 0.5 - Math.cos(Math.PI * t) / 2;

/** Drives a breathing cycle: which phase we're in, how far through it, and the round. */
function useBreathing(phases: Phase[]) {
  const reduced = usePrefersReducedMotion();
  const [running, setRunning] = useState(false);
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (!running) return;
    const start = performance.now();
    let frame = 0;
    let interval = 0;
    if (reduced) {
      interval = window.setInterval(() => setElapsed((performance.now() - start) / 1000), 250);
    } else {
      const tick = (now: number) => {
        setElapsed((now - start) / 1000);
        frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    }
    return () => {
      cancelAnimationFrame(frame);
      window.clearInterval(interval);
    };
  }, [running, reduced]);

  const cycle = phases.reduce((sum, p) => sum + p.seconds, 0);
  const t = elapsed % cycle;
  let index = 0;
  let acc = 0;
  while (index < phases.length - 1 && t >= acc + phases[index].seconds) {
    acc += phases[index].seconds;
    index += 1;
  }
  const progress = running ? Math.min(1, (t - acc) / phases[index].seconds) : 0;
  return {
    running,
    reduced,
    index: running ? index : 0,
    progress,
    remaining: Math.max(1, Math.ceil(phases[index].seconds - (t - acc))),
    round: Math.floor(elapsed / cycle) + 1,
    start: () => {
      setElapsed(0);
      setRunning(true);
    },
    stop: () => setRunning(false),
  };
}

type Breathing = ReturnType<typeof useBreathing>;

/** Box breathing: a dot travels round a square, one side per four-second phase. */
function BoxVisual({ b, phases }: { b: Breathing; phases: Phase[] }) {
  const corners = [
    [40, 40],
    [160, 40],
    [160, 160],
    [40, 160],
  ];
  const from = corners[b.index % 4];
  const to = corners[(b.index + 1) % 4];
  const p = b.reduced ? Math.round(b.progress * 4) / 4 : b.progress;
  const x = from[0] + (to[0] - from[0]) * p;
  const y = from[1] + (to[1] - from[1]) * p;
  return (
    <svg viewBox="0 0 200 200" className={styles.breathSvg} aria-hidden="true">
      <rect x="40" y="40" width="120" height="120" rx="14" fill="var(--sheet)" stroke="var(--rule-strong)" strokeWidth="6" />
      {b.running ? <line x1={from[0]} y1={from[1]} x2={x} y2={y} stroke="var(--ink)" strokeWidth="6" strokeLinecap="round" /> : null}
      <circle cx={x} cy={y} r="17" fill="var(--accent-tint)" />
      <circle cx={x} cy={y} r="9" fill="var(--ink)" />
      <text x="100" y="95" textAnchor="middle" className={styles.breathText}>
        {b.running ? phases[b.index].label : "Ready"}
      </text>
      <text x="100" y="124" textAnchor="middle" className={b.running ? styles.breathCount : styles.breathIdle}>
        {b.running ? b.remaining : "4-4-4-4"}
      </text>
    </svg>
  );
}

/** Longer out-breath: an orb grows as you breathe in and slowly shrinks as you breathe out. */
function OrbVisual({ b, phases }: { b: Breathing; phases: Phase[] }) {
  const phase = phases[b.index];
  let scale = 0.8;
  if (b.running && !b.reduced) {
    scale = phase.kind === "in" ? 0.6 + 0.4 * ease(b.progress) : phase.kind === "out" ? 1 - 0.4 * ease(b.progress) : 1;
  }
  const r = 72 * scale;
  return (
    <svg viewBox="0 0 220 220" className={styles.breathSvg} aria-hidden="true">
      <circle cx="110" cy="110" r="100" fill="none" stroke="var(--rule)" strokeWidth="2" strokeDasharray="3 7" />
      <circle cx="110" cy="110" r={r + 16} fill="var(--accent-tint)" opacity="0.55" />
      <circle cx="110" cy="110" r={r} fill="var(--accent-tint)" stroke="var(--ink)" strokeWidth="3" />
      <text x="110" y="106" textAnchor="middle" className={styles.breathText}>
        {b.running ? phase.label : "Ready"}
      </text>
      <text x="110" y="128" textAnchor="middle" className={b.running ? styles.breathCount : styles.breathIdle}>
        {b.running ? b.remaining : "In 4, out 6"}
      </text>
    </svg>
  );
}

export function BreathingExercise({ pattern, compact = false }: { pattern: keyof typeof PATTERNS; compact?: boolean }) {
  const phases = PATTERNS[pattern];
  const b = useBreathing(phases);
  return (
    <div className={`${styles.exercise} ${compact ? styles.exerciseCompact : ""}`}>
      {pattern === "breathing-box" ? <BoxVisual b={b} phases={phases} /> : <OrbVisual b={b} phases={phases} />}
      <p className="visually-hidden" aria-live="polite">
        {b.running ? phases[b.index].label : ""}
      </p>
      {!compact ? (
        <p className={styles.count}>
          {b.running ? `Round ${b.round}. Keep going for about two minutes.` : "Follow the moving shape. About two minutes is enough."}
        </p>
      ) : null}
      <button type="button" className="btn btn-primary btn-small" onClick={b.running ? b.stop : b.start}>
        {b.running ? "Stop" : compact ? "Breathe with me" : "Start breathing exercise"}
      </button>
    </div>
  );
}

const SENSES = [
  { count: 5, prompt: "Name five things you can see." },
  { count: 4, prompt: "Name four things you can feel, like your feet on the floor." },
  { count: 3, prompt: "Name three things you can hear." },
  { count: 2, prompt: "Name two things you can smell, or two smells you like." },
  { count: 1, prompt: "Name one thing you can taste, or one kind thing to say to yourself." },
];

export function GroundingExercise() {
  const [step, setStep] = useState(-1);
  if (step === -1) {
    return (
      <div className={styles.exercise}>
        <span className={styles.groundCount} aria-hidden="true">
          5-4-3-2-1
        </span>
        <p className={styles.breathLabel}>Five senses, one at a time</p>
        <button type="button" className="btn btn-primary btn-small" onClick={() => setStep(0)}>
          Start grounding exercise
        </button>
      </div>
    );
  }
  if (step >= SENSES.length) {
    return (
      <div className={styles.exercise} aria-live="polite">
        <p className={styles.breathLabel}>Well done.</p>
        <p className={styles.count}>Notice how you feel now compared with a few minutes ago.</p>
        <button type="button" className="btn btn-secondary btn-small" onClick={() => setStep(0)}>
          Go again
        </button>
      </div>
    );
  }
  const sense = SENSES[step];
  return (
    <div className={styles.exercise} aria-live="polite">
      <span key={step} className={`${styles.groundCount} fade-up`}>
        {sense.count}
      </span>
      <p className={styles.breathLabel}>{sense.prompt}</p>
      <div className={styles.dots} aria-hidden="true">
        {SENSES.map((_, i) => (
          <span key={i} className={`${styles.dot} ${i <= step ? styles.dotOn : ""}`} />
        ))}
      </div>
      <div className="btn-row">
        {step > 0 ? (
          <button type="button" className="btn btn-ghost btn-small" onClick={() => setStep(step - 1)}>
            Back
          </button>
        ) : null}
        <button type="button" className="btn btn-primary btn-small" onClick={() => setStep(step + 1)}>
          {step === SENSES.length - 1 ? "Finish" : "Next"}
        </button>
      </div>
    </div>
  );
}
