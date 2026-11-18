"use client";

import { useState } from "react";
import { api, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { Strategy } from "@/lib/types";
import { Icon } from "../ui/Icon";
import { useToast } from "../ui/Toast";
import { BreathingExercise, GroundingExercise } from "./Exercises";
import styles from "./resources.module.css";

export function StrategyCard({ strategy, initiallyOpen = false, headingLevel = 3 }: { strategy: Strategy; initiallyOpen?: boolean; headingLevel?: 3 | 4 }) {
  const { status } = useAuth();
  const toast = useToast();
  const [open, setOpen] = useState(initiallyOpen);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const Heading = headingLevel === 3 ? "h3" : "h4";

  const save = async () => {
    setSaving(true);
    try {
      await api("/coping/saved", { body: { strategyId: strategy.id } });
      setSaved(true);
      toast("Saved to your strategies");
    } catch (error) {
      toast(error instanceof ApiError ? error.message : "Couldn't save that strategy.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <article className={styles.strategy} id={`strategy-${strategy.id}`}>
      <div className={styles.strategyHead}>
        <div>
          <Heading style={{ fontSize: "1.1rem" }}>{strategy.title}</Heading>
        </div>
        <span className={styles.minutes}>{strategy.minutes} min</span>
      </div>
      <p>{strategy.summary}</p>
      <div className="btn-row">
        <button type="button" className="btn btn-secondary btn-small" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
          {open ? "Hide steps" : strategy.interactive ? "Try it now" : "Show steps"}
        </button>
        {status === "authenticated" ? (
          <button type="button" className="btn btn-ghost btn-small" onClick={save} disabled={saving || saved} aria-pressed={saved}>
            <Icon name={saved ? "bookmarkFilled" : "bookmark"} size={16} />
            {saved ? "Saved" : "Save"}
          </button>
        ) : null}
      </div>
      {open ? (
        <div>
          {strategy.interactive === "breathing-box" || strategy.interactive === "breathing-exhale" ? (
            <BreathingExercise pattern={strategy.interactive} />
          ) : null}
          {strategy.interactive === "grounding" ? <GroundingExercise /> : null}
          <ol className={styles.steps}>
            {strategy.steps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
          <p className={styles.why}>
            <strong>Why it helps:</strong> {strategy.whyItHelps}
          </p>
        </div>
      ) : null}
    </article>
  );
}
