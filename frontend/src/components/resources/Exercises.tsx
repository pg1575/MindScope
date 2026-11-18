"use client";

import { useEffect, useRef, useState } from "react";
import { usePrefersReducedMotion } from "@/lib/hooks";
import styles from "./resources.module.css";

const PATTERNS = {
  "breathing-box": [
    { label: "Breathe in", seconds: 4, scale: 1.6 },
    { label: "Hold", seconds: 4, scale: 1.6 },
    { label: "Breathe out", seconds: 4, scale: 1 },
    { label: "Hold", seconds: 4, scale: 1 },
  ],
  "breathing-exhale": [
    { label: "Breathe in", seconds: 4, scale: 1.6 },
    { label: "Breathe out slowly", seconds: 6, scale: 1 },
  ],
} as const;

/** Guided breathing timer. Respects "reduce motion" (text-only countdown). */
export function BreathingExercise({ pattern }: { pattern: keyof typeof PATTERNS }) {
  const phases = PATTERNS[pattern];
  const reducedMotion = usePrefersReducedMotion();
  const [running, setRunning] = useState(false);
  const [state, setState] = useState({ phase: 0, remaining: phases[0].seconds as number, rounds: 0 });
  const timer = useRef<number | null>(null);

  useEffect(() => {
    if (!running) return;
    timer.current = window.setInterval(() => {
      setState((s) => {
        if (s.remaining > 1) return { ...s, remaining: s.remaining - 1 };
        const next = (s.phase + 1) % phases.length;
        return { phase: next, remaining: phases[next].seconds, rounds: next === 0 ? s.rounds + 1 : s.rounds };
      });
    }, 1000);
    return () => {
      if (timer.current) window.clearInterval(timer.current);
    };
  }, [running, phases]);

  const current = phases[state.phase];
  const toggle = () => {
    if (running) {
      setRunning(false);
      return;
    }
    setState({ phase: 0, remaining: phases[0].seconds, rounds: 0 });
    setRunning(true);
  };

  return (
    <div className={styles.exercise}>
      <div className={styles.breathStage} aria-hidden="true">
        <div
          className={styles.breathShape}
          style={{
            transform: `scale(${running && !reducedMotion ? current.scale : 1})`,
            transitionDuration: `${current.seconds}s`,
            borderRadius: pattern === "breathing-box" ? 18 : "50%",
          }}
        />
      </div>
      <div aria-live="polite">
        <p className={styles.breathLabel}>{running ? current.label : "Ready when you are"}</p>
      </div>
      <p className={styles.count}>
        {running ? `${state.remaining} s, round ${state.rounds + 1}` : "Follow the shape and the words. About two minutes is enough."}
      </p>
      <button type="button" className="btn btn-primary btn-small" onClick={toggle}>
        {running ? "Stop" : "Start breathing exercise"}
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
      <span className={styles.groundCount}>{sense.count}</span>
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
