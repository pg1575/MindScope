"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ErrorState, Loading, MarginNote } from "@/components/ui/Basics";
import { api, ApiError } from "@/lib/api";
import { useApi } from "@/lib/hooks";
import type { AssessmentDefinition, ResultView } from "@/lib/types";
import styles from "../checkins.module.css";

export function TakeCheckInView({ type }: { type: string }) {
  const router = useRouter();
  const { data, error, loading } = useApi<{ assessment: AssessmentDefinition }>(`/assessments/${encodeURIComponent(type)}`);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<(number | null)[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const legendRef = useRef<HTMLLegendElement>(null);
  const advanceTimer = useRef<number | null>(null);

  const def = data?.assessment;
  useEffect(() => {
    if (def) setAnswers(Array(def.questions.length).fill(null));
  }, [def]);
  useEffect(() => () => {
    if (advanceTimer.current) window.clearTimeout(advanceTimer.current);
  }, []);

  if (loading) return <div className="page"><Loading label="Loading questions…" /></div>;
  if (error || !def) {
    return (
      <div className="page">
        <ErrorState message={error?.status === 404 ? "That check-in doesn't exist." : error?.message ?? "Couldn't load this check-in."} />
        <p style={{ marginTop: "var(--space-4)" }}>
          <Link href="/check-ins">Back to check-ins</Link>
        </p>
      </div>
    );
  }

  const total = def.questions.length;
  const question = def.questions[index];
  const answered = answers.filter((a) => a !== null).length;
  const isLast = index === total - 1;

  const goTo = (next: number) => {
    setIndex(next);
    window.requestAnimationFrame(() => legendRef.current?.focus());
  };

  const choose = (value: number) => {
    setAnswers((current) => current.map((a, i) => (i === index ? value : a)));
    if (!isLast) {
      if (advanceTimer.current) window.clearTimeout(advanceTimer.current);
      advanceTimer.current = window.setTimeout(() => goTo(index + 1), 280);
    }
  };

  const submit = async () => {
    const firstMissing = answers.findIndex((a) => a === null);
    if (firstMissing !== -1) {
      setSubmitError(`Please answer question ${firstMissing + 1} first.`);
      goTo(firstMissing);
      return;
    }
    setSubmitting(true);
    setSubmitError("");
    try {
      const { result } = await api<{ result: ResultView }>(`/assessments/${def.type}/submit`, { body: { answers } });
      router.push(`/check-ins/results/${result.id}`);
    } catch (err) {
      setSubmitError(err instanceof ApiError ? err.message : "Couldn't save your answers. Please try again.");
      setSubmitting(false);
    }
  };

  return (
    <div className="page">
      <div className="pageGrid">
        <MarginNote>There are no right or wrong answers. Go with your first instinct.</MarginNote>
        <div className={styles.stepper}>
          <p className="muted" style={{ marginBottom: "var(--space-1)" }}>
            {def.title}
          </p>
          <h1 style={{ fontSize: "var(--step-2)" }}>{def.timeframe}</h1>
          <p className="muted small">{def.instructions}</p>
          <div className={styles.progress} role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={answered} aria-label="Questions answered">
            <div className={styles.progressFill} style={{ width: `${(answered / total) * 100}%` }} />
          </div>

          <form className="sheet" onSubmit={(event) => event.preventDefault()}>
            <p className="small muted" aria-live="polite" style={{ marginBottom: "var(--space-2)" }}>
              Question {index + 1} of {total}
            </p>
            <fieldset className={styles.question} key={question.id}>
              <legend ref={legendRef} tabIndex={-1}>
                {question.text}
              </legend>
              <div className={styles.options}>
                {question.options.map((option) => (
                  <label key={option.value} className={styles.option}>
                    <input
                      type="radio"
                      name={question.id}
                      value={option.value}
                      checked={answers[index] === option.value}
                      onChange={() => choose(option.value)}
                    />
                    {option.label}
                  </label>
                ))}
              </div>
            </fieldset>

            {submitError ? (
              <p className="notice notice-error" role="alert" style={{ marginTop: "var(--space-4)" }}>
                {submitError}
              </p>
            ) : null}

            <div className={styles.nav}>
              <button type="button" className="btn btn-ghost" onClick={() => goTo(index - 1)} disabled={index === 0}>
                Back
              </button>
              {isLast ? (
                <button type="button" className="btn btn-primary" onClick={() => void submit()} disabled={submitting || answers[index] === null}>
                  {submitting ? "Saving…" : "See my results"}
                </button>
              ) : (
                <button type="button" className="btn btn-secondary" onClick={() => goTo(index + 1)} disabled={answers[index] === null}>
                  Next
                </button>
              )}
            </div>
          </form>
          <p className="small muted" style={{ marginTop: "var(--space-5)" }}>
            {def.attribution}
          </p>
        </div>
      </div>
    </div>
  );
}
