"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { ErrorState, Loading, MarginNote } from "@/components/ui/Basics";
import { api, ApiError } from "@/lib/api";
import { plural } from "@/lib/format";
import { useApi } from "@/lib/hooks";
import type { AssessmentDefinition, ResultView } from "@/lib/types";
import styles from "../checkins.module.css";

export function TakeCheckInView({ type }: { type: string }) {
  const router = useRouter();
  const { data, error, loading } = useApi<{ assessment: AssessmentDefinition }>(`/assessments/${encodeURIComponent(type)}`);
  const [started, setStarted] = useState(false);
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
  useEffect(
    () => () => {
      if (advanceTimer.current) window.clearTimeout(advanceTimer.current);
    },
    [],
  );

  const goTo = useCallback((next: number) => {
    setIndex(next);
    window.requestAnimationFrame(() => legendRef.current?.focus());
  }, []);

  const choose = useCallback(
    (value: number) => {
      if (!def) return;
      setAnswers((current) => current.map((a, i) => (i === index ? value : a)));
      if (index < def.questions.length - 1) {
        if (advanceTimer.current) window.clearTimeout(advanceTimer.current);
        advanceTimer.current = window.setTimeout(() => goTo(index + 1), 320);
      }
    },
    [def, index, goTo],
  );

  // Number keys answer the current question (1 = first option).
  useEffect(() => {
    if (!started || !def) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      const n = Number(event.key);
      const options = def.questions[index].options;
      if (Number.isInteger(n) && n >= 1 && n <= options.length) {
        event.preventDefault();
        choose(options[n - 1].value);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [started, def, index, choose]);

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
  const isLast = index === total - 1;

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

  if (!started) {
    return (
      <div className="page">
        <div className="pageGrid">
          <MarginNote>Find a quiet minute. There are no right or wrong answers.</MarginNote>
          <section className={`sheet sheet-ruled ${styles.intro} ${styles.stepper}`} aria-labelledby="intro-title">
            <p className="muted" style={{ margin: 0 }}>
              {def.title}
            </p>
            <h1 id="intro-title">{def.shortTitle} check-in</h1>
            <div className={styles.badges}>
              <span className="badge">{plural(total, "question")}</span>
              <span className="badge">About {plural(def.minutes, "minute")}</span>
              <span className="badge">{def.timeframe}</span>
            </div>
            <p>{def.description}</p>
            <p className="muted small">
              {def.validated
                ? "A published, widely used questionnaire. Your result is a snapshot for reflection, not a diagnosis."
                : "Designed for MindScope to show which parts of student life weigh on you most. It isn't a clinical test."}
            </p>
            <div className="btn-row">
              <button type="button" className="btn btn-primary" autoFocus onClick={() => setStarted(true)}>
                Begin
              </button>
              <Link href="/check-ins" className="btn btn-ghost">
                Not now
              </Link>
            </div>
          </section>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="pageGrid">
        <MarginNote>Go with your first instinct. You can go back and change an answer.</MarginNote>
        <div className={styles.stepper}>
          <div className={styles.stepHead}>
            <p className="muted">
              {def.shortTitle}: {def.timeframe.toLowerCase()}
            </p>
            <p className="small muted" aria-live="polite">
              Question {index + 1} of {total}
            </p>
          </div>
          <ol className={styles.segments} aria-hidden="true">
            {def.questions.map((q, i) => (
              <li key={q.id} data-state={answers[i] !== null && answers[i] !== undefined ? "done" : i === index ? "current" : "todo"} />
            ))}
          </ol>

          <form className={`sheet ${styles.card}`} onSubmit={(event) => event.preventDefault()}>
            <fieldset className={styles.question} key={question.id}>
              <legend ref={legendRef} tabIndex={-1}>
                {question.text}
              </legend>
              <div className={styles.options}>
                {question.options.map((option, i) => (
                  <label key={option.value} className={styles.option}>
                    <input
                      type="radio"
                      name={question.id}
                      value={option.value}
                      checked={answers[index] === option.value}
                      onChange={() => choose(option.value)}
                    />
                    {option.label}
                    <kbd aria-hidden="true">{i + 1}</kbd>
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
              <span className={styles.hint}>
                Press <kbd>1</kbd>–<kbd>{question.options.length}</kbd> to answer
              </span>
              {isLast ? (
                <button type="button" className="btn btn-primary" onClick={() => void submit()} disabled={submitting || answers[index] === null}>
                  {submitting ? "Scoring…" : "See my results"}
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
