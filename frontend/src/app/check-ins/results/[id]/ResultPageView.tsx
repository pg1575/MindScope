"use client";

import Link from "next/link";
import { CssBars } from "@/components/charts/ChartFrame";
import { BigScore, ScoreScale } from "@/components/checkins/ScoreScale";
import { SupportCallout } from "@/components/resources/Helplines";
import { StrategyCard } from "@/components/resources/StrategyCard";
import { ErrorState, Loading, MarginNote } from "@/components/ui/Basics";
import { formatDate } from "@/lib/format";
import { useApi } from "@/lib/hooks";
import type { ResultView } from "@/lib/types";
import styles from "../../checkins.module.css";

function changeSentence(result: ResultView): string | null {
  const change = result.change;
  if (!change) return "This is your first result for this check-in. Take it again in a couple of weeks to see a trend.";
  if (change.delta === 0) return `Same score as last time (${formatDate(change.previousAt)}).`;
  const direction = change.delta > 0 ? "higher" : "lower";
  const quality = change.improved === null ? "" : change.improved ? " That's a move in a better direction." : " That's a move in a harder direction.";
  const size = change.meaningful ? "a meaningful change" : "a small change";
  return `${Math.abs(change.delta)} points ${direction} than last time (${change.previousScore} on ${formatDate(change.previousAt)}), ${size}.${quality}`;
}

export function ResultPageView({ id }: { id: string }) {
  const { data, error, loading, reload } = useApi<{ result: ResultView }>(`/assessments/results/${encodeURIComponent(id)}`);

  if (loading) return <div className="page"><Loading label="Loading your result…" /></div>;
  if (error || !data) {
    return (
      <div className="page">
        <ErrorState message={error?.message ?? "Couldn't load this result."} onRetry={error?.status === 404 ? undefined : reload} />
        <p style={{ marginTop: "var(--space-4)" }}>
          <Link href="/check-ins">Back to check-ins</Link>
        </p>
      </div>
    );
  }

  const result = data.result;
  const { interpretation } = result;

  return (
    <div className="page">
      <div className="pageGrid">
        <MarginNote>A snapshot of {result.type === "pss10" ? "the last month" : "the last two weeks"}, not a diagnosis.</MarginNote>
        <header>
          <p className="muted" style={{ marginBottom: "var(--space-1)" }}>
            {result.title}, {formatDate(result.createdAt)}
          </p>
          <h1>Your result</h1>
        </header>

        <section className={`sheet ${styles.resultTop}`} aria-label="Score">
          <div>
            <BigScore score={result.score} max={result.maxScore} />
            <p className={`tone tone-${result.band.tone}`} style={{ marginTop: "var(--space-2)" }}>
              {result.band.label}
            </p>
            <p className="small muted">{result.scoreLabel}</p>
            <ScoreScale bands={result.bands} score={result.score} max={result.maxScore} />
          </div>
          <div>
            <p className={styles.headline}>{interpretation.headline}</p>
            <p>{interpretation.summary}</p>
            <p className="muted">{changeSentence(result)}</p>
            <ul className="small muted">
              {interpretation.points.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
          </div>
        </section>

        {interpretation.showSupport ? <SupportCallout /> : null}

        {result.details.categories ? (
          <section className="sheet" aria-labelledby="areas-title">
            <h2 id="areas-title">Strain by area</h2>
            <p className="muted">0 means no strain in that area; 100 means every answer pointed to strain.</p>
            <CssBars rows={result.details.categories.map((c) => ({ label: c.label, value: c.strain }))} />
          </section>
        ) : null}

        {result.focusAreas.length ? (
          <section aria-labelledby="focus-title">
            <h2 id="focus-title">Areas weighing on you most</h2>
            <div className={styles.focusList}>
              {result.focusAreas.map((area) => (
                <div key={area.id} className={styles.focus}>
                  <h3>{area.title}</h3>
                  <p className="muted" style={{ margin: 0 }}>
                    You rated <strong>{area.label.toLowerCase()}</strong> as one of the areas causing you most strain.
                  </p>
                  {area.datasetContext ? (
                    <p className="notice notice-dataset small" style={{ margin: 0 }}>
                      <strong>From the public dataset, not about you:</strong> {area.datasetContext.statement}
                    </p>
                  ) : null}
                  <div className={styles.strategies}>
                    {area.strategies.map((strategy) => (
                      <StrategyCard key={strategy.id} strategy={strategy} />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>
        ) : result.strategies.length ? (
          <section aria-labelledby="try-title">
            <h2 id="try-title">Try one of these</h2>
            <div className={styles.strategies}>
              {result.strategies.map((strategy) => (
                <StrategyCard key={strategy.id} strategy={strategy} />
              ))}
            </div>
          </section>
        ) : null}

        <section>
          <p className="small muted">{result.attribution}</p>
          <div className="btn-row">
            <Link href="/dashboard" className="btn btn-primary">
              Go to dashboard
            </Link>
            <Link href="/check-ins" className="btn btn-secondary">
              All check-ins
            </Link>
            <Link href="/coping" className="btn btn-ghost">
              Talk it through with the coping assistant
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
