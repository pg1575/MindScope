"use client";

import Link from "next/link";
import { useState } from "react";
import { ConfirmDialog, EmptyState, ErrorState, Loading, MarginNote, PageHeader } from "@/components/ui/Basics";
import { Icon } from "@/components/ui/Icon";
import { useToast } from "@/components/ui/Toast";
import { api, ApiError } from "@/lib/api";
import { formatDate, plural, relativeDay } from "@/lib/format";
import { useApi } from "@/lib/hooks";
import type { AssessmentSummary, ResultSummary } from "@/lib/types";
import styles from "./checkins.module.css";

export function CheckInsView() {
  const toast = useToast();
  const definitions = useApi<{ items: AssessmentSummary[] }>("/assessments");
  const results = useApi<{ items: ResultSummary[] }>("/assessments/results?limit=50");
  const [pendingDelete, setPendingDelete] = useState<ResultSummary | null>(null);
  const [deleting, setDeleting] = useState(false);

  const remove = async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      await api(`/assessments/results/${pendingDelete.id}`, { method: "DELETE" });
      results.setData((current) => (current ? { items: current.items.filter((r) => r.id !== pendingDelete.id) } : current));
      toast("Result deleted");
    } catch (error) {
      toast(error instanceof ApiError ? error.message : "Couldn't delete that result.");
    } finally {
      setDeleting(false);
      setPendingDelete(null);
    }
  };

  const lastTaken = (type: string) => results.data?.items.find((r) => r.type === type);

  return (
    <div className="page">
      <div className="pageGrid">
        <MarginNote>Snapshots, not diagnoses.</MarginNote>
        <PageHeader
          title="Check-ins"
          intro="Short self-assessments scored the same way every time, so you can compare your results across the semester."
        />

        {definitions.loading ? <Loading /> : null}
        {definitions.error ? <ErrorState message={definitions.error.message} onRetry={definitions.reload} /> : null}
        {definitions.data ? (
          <div className={styles.list}>
            {definitions.data.items.map((def) => {
              const last = lastTaken(def.type);
              return (
                <section key={def.type} className={`sheet ${styles.card}`} aria-labelledby={`def-${def.type}`}>
                  <div className={styles.cardBody}>
                    <h2 id={`def-${def.type}`}>{def.shortTitle}</h2>
                    <span className={styles.meta}>
                      {def.title}, {plural(def.questionCount, "question")}, about {plural(def.minutes, "minute")}
                    </span>
                    <p>{def.description}</p>
                    <span className={styles.meta}>
                      {def.timeframe}. {def.validated ? "A published, widely used questionnaire." : "Designed for MindScope."}
                    </span>
                    {last ? (
                      <span className={styles.meta}>
                        Last taken {relativeDay(last.createdAt)}: <strong>{last.score}</strong> / {last.maxScore}
                      </span>
                    ) : null}
                  </div>
                  <Link href={`/check-ins/${def.type}`} className="btn btn-primary">
                    {last ? "Take it again" : "Start"}
                  </Link>
                </section>
              );
            })}
          </div>
        ) : null}

        <section aria-labelledby="history-title">
          <h2 id="history-title">Your history</h2>
          {results.loading ? <Loading /> : null}
          {results.data && results.data.items.length === 0 ? (
            <EmptyState title="No results yet">Your completed check-ins will be listed here.</EmptyState>
          ) : null}
          {results.data && results.data.items.length > 0 ? (
            <div className="table-wrap" tabIndex={0} role="region" aria-label="Your check-in history">
              <table className="table">
                <thead>
                  <tr>
                    <th scope="col">Date</th>
                    <th scope="col">Check-in</th>
                    <th scope="col" className="num">
                      Score
                    </th>
                    <th scope="col">Result</th>
                    <th scope="col">
                      <span className="visually-hidden">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {results.data.items.map((result) => (
                    <tr key={result.id}>
                      <td>{formatDate(result.createdAt)}</td>
                      <th scope="row">{result.shortTitle}</th>
                      <td className="num">
                        {result.score} / {result.maxScore}
                      </td>
                      <td>
                        <span className={`tone tone-${result.band.tone}`}>{result.band.label}</span>
                      </td>
                      <td>
                        <div className="cluster" style={{ gap: "var(--space-1)", flexWrap: "nowrap" }}>
                          <Link href={`/check-ins/results/${result.id}`} className="btn btn-ghost btn-small">
                            View
                          </Link>
                          <button type="button" className="btn btn-ghost btn-small" onClick={() => setPendingDelete(result)}>
                            <Icon name="trash" size={16} label={`Delete ${result.shortTitle} result from ${formatDate(result.createdAt)}`} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
        </section>
      </div>
      <ConfirmDialog
        open={pendingDelete !== null}
        title="Delete this result?"
        confirmLabel="Delete result"
        busy={deleting}
        onConfirm={() => void remove()}
        onCancel={() => setPendingDelete(null)}
      >
        <p>It will be removed from your history and trends. This can&apos;t be undone.</p>
      </ConfirmDialog>
    </div>
  );
}
