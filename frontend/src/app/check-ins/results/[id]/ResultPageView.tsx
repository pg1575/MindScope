"use client";

import Link from "next/link";
import { CssBars } from "@/components/charts/ChartFrame";
import { CountUp, SemiGauge } from "@/components/charts/Gauges";
import { FactorRadar } from "@/components/charts/PersonalCharts";
import { SupportCallout } from "@/components/resources/Helplines";
import { StrategyCard } from "@/components/resources/StrategyCard";
import { ErrorState, Loading, MarginNote } from "@/components/ui/Basics";
import { Icon } from "@/components/ui/Icon";
import { formatDate } from "@/lib/format";
import { useApi } from "@/lib/hooks";
import type { ResultView } from "@/lib/types";
import styles from "../../checkins.module.css";

function Change({ result }: { result: ResultView }) {
  const change = result.change;
  if (!change) {
    return <p className="muted small">Your first result for this check-in. Take it again in a couple of weeks to see a trend.</p>;
  }
  if (change.delta === 0) {
    return <span className="delta">Same as last time ({formatDate(change.previousAt)})</span>;
  }
  return (
    <p style={{ margin: 0, display: "grid", gap: "var(--space-1)" }}>
      <span className={`delta ${change.improved ? "delta-better" : "delta-harder"}`}>
        <Icon name={change.delta > 0 ? "arrowUp" : "arrowDown"} size={14} />
        {Math.abs(change.delta)} points since {formatDate(change.previousAt)}
      </span>
      <span className="small muted">
        {change.meaningful ? "A meaningful change" : "A small change"}
        {change.improved === null ? "." : change.improved ? ", in a better direction." : ", in a harder direction."}
      </span>
    </p>
  );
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

        <section className={`sheet ${styles.resultHero}`} aria-label="Score">
          <div className={styles.gaugeCol}>
            <SemiGauge score={result.score} max={result.maxScore} bands={result.bands} />
            <div className={styles.gaugeScore}>
              <span className={styles.bigScore}>
                <CountUp value={result.score} duration={1300} />
              </span>
              <span className={styles.outOf}>/ {result.maxScore}</span>
            </div>
            <p className={`tone tone-${result.band.tone}`} style={{ margin: 0 }}>
              {result.band.label}
            </p>
            <p className="small muted" style={{ margin: 0 }}>
              {result.scoreLabel}
            </p>
          </div>
          <div style={{ display: "grid", gap: "var(--space-3)" }}>
            <h2 style={{ margin: 0 }}>{interpretation.headline}</h2>
            <p style={{ margin: 0 }}>{interpretation.summary}</p>
            <Change result={result} />
            <ul className="small muted" style={{ margin: 0 }}>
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
            <div className={styles.areaGrid}>
              <div className={styles.radarBox}>
                <FactorRadar categories={result.details.categories} />
              </div>
              <CssBars rows={result.details.categories.map((c) => ({ label: c.label, value: c.strain }))} />
            </div>
          </section>
        ) : null}

        {result.focusAreas.length ? (
          <section aria-labelledby="focus-title">
            <h2 id="focus-title">Areas weighing on you most</h2>
            <div className={styles.focusList}>
              {result.focusAreas.map((area) => (
                <div key={area.id} className={styles.focus}>
                  <h3>
                    {area.title}
                    {area.strain !== null ? (
                      <span className={styles.strainDots} role="img" aria-label={`Strain ${area.strain} of 4`}>
                        {[1, 2, 3, 4].map((n) => (
                          <i key={n} data-on={n <= (area.strain ?? 0)} />
                        ))}
                      </span>
                    ) : null}
                  </h3>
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
