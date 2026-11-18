"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { MoodMixChart, MoodTrendChart, ScoreTrendChart } from "@/components/charts/PersonalCharts";
import { SupportCallout } from "@/components/resources/Helplines";
import { StrategyCard } from "@/components/resources/StrategyCard";
import { EmptyState, ErrorState, Loading, MarginNote, PageHeader, Segmented } from "@/components/ui/Basics";
import { Icon } from "@/components/ui/Icon";
import { api, ApiError, browserTimeZone } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { greeting, plural, relativeDay } from "@/lib/format";
import { useApi } from "@/lib/hooks";
import type { AiRecommendations, AssessmentType, Dashboard, Recommendation } from "@/lib/types";
import styles from "./dashboard.module.css";

const TYPES: { type: AssessmentType; label: string; max: number; reference: { value: number; label: string } }[] = [
  { type: "who5", label: "Well-being", max: 100, reference: { value: 50, label: "50: common cue to check in" } },
  { type: "pss10", label: "Perceived stress", max: 40, reference: { value: 27, label: "27+: high reference range" } },
  { type: "factors", label: "Stress factors", max: 100, reference: { value: 67, label: "67+: high strain" } },
];

export function DashboardView() {
  const { user } = useAuth();
  const [days, setDays] = useState(30);
  const [trendType, setTrendType] = useState<AssessmentType>("who5");
  const timeZone = useMemo(() => browserTimeZone(), []);
  const dashboard = useApi<Dashboard>(`/dashboard?days=${days}&tz=${encodeURIComponent(timeZone)}`);
  const recommendations = useApi<{ items: Recommendation[] }>("/recommendations");

  const data = dashboard.data;
  const firstName = user?.name.split(" ")[0] ?? "";
  const isNew = data && data.totals.checkIns === 0 && data.totals.moodEntries === 0;
  const trendMeta = TYPES.find((t) => t.type === trendType)!;
  const trendPoints = data?.trends[trendType] ?? [];

  let note = "Small, regular check-ins show the clearest patterns.";
  if (data) {
    if (data.mood.streak >= 2) note = `${data.mood.streak} days logged in a row.`;
    else if (!data.mood.loggedToday) note = "No mood logged today yet.";
  }

  return (
    <div className="page">
      <div className="pageGrid">
        <MarginNote>{note}</MarginNote>
        <PageHeader
          title={`${greeting()}${firstName ? `, ${firstName}` : ""}`}
          intro={`Here's how the last ${days} days look.`}
          actions={
            <>
              <Link href="/mood" className="btn btn-primary">
                Log mood
              </Link>
              <Link href="/check-ins" className="btn btn-secondary">
                New check-in
              </Link>
            </>
          }
        />

        {dashboard.loading && !data ? <Loading label="Loading your dashboard…" /> : null}
        {dashboard.error ? <ErrorState message={dashboard.error.message} onRetry={dashboard.reload} /> : null}

        {data && isNew ? (
          <section className={`sheet sheet-ruled ${styles.welcome}`} aria-labelledby="welcome-title">
            <h2 id="welcome-title">Your dashboard fills in as you go</h2>
            <p>Start with a one-minute well-being check-in, or log how you feel right now. Your trends will appear here.</p>
            <div className="btn-row">
              <Link href="/check-ins/who5" className="btn btn-primary">
                Take the well-being check-in
              </Link>
              <Link href="/mood" className="btn btn-secondary">
                Log your mood
              </Link>
            </div>
          </section>
        ) : null}

        {data ? (
          <section aria-labelledby="latest-title">
            <h2 id="latest-title">Latest check-ins</h2>
            <div className={styles.latestGrid}>
              {TYPES.map(({ type, label }) => {
                const latest = data.latest[type];
                if (!latest) {
                  return (
                    <div key={type} className={styles.latest}>
                      <h3>{label}</h3>
                      <p className="muted">Not taken yet.</p>
                      <Link href={`/check-ins/${type}`}>Take it now</Link>
                    </div>
                  );
                }
                const delta = latest.previousScore === null ? null : latest.score - latest.previousScore;
                return (
                  <div key={type} className={styles.latest}>
                    <h3>{label}</h3>
                    <div className={styles.scoreLine}>
                      <span className={styles.scoreNum}>{latest.score}</span>
                      <span className="muted">/ {latest.maxScore}</span>
                    </div>
                    <span className={`tone tone-${latest.band.tone}`}>{latest.band.label}</span>
                    <p className="small muted">
                      {delta === null
                        ? `Taken ${relativeDay(latest.createdAt)}`
                        : `${delta === 0 ? "Same as" : `${Math.abs(delta)} points ${delta > 0 ? "higher" : "lower"} than`} last time, taken ${relativeDay(latest.createdAt)}`}
                    </p>
                    <Link href={`/check-ins/results/${latest.id}`}>See result</Link>
                  </div>
                );
              })}
            </div>
          </section>
        ) : null}

        {data ? (
          <section className="sheet" aria-labelledby="mood-title">
            <div className={styles.sectionHead}>
              <h2 id="mood-title">Your mood</h2>
              <Segmented
                label="Time range"
                options={[
                  { value: 7, label: "7 days" },
                  { value: 30, label: "30 days" },
                  { value: 90, label: "90 days" },
                ]}
                value={days}
                onChange={setDays}
              />
            </div>
            {data.mood.entries === 0 ? (
              <EmptyState title="No moods logged in this period" action={{ label: "Log your mood", href: "/mood" }}>
                Logging takes a few seconds. Your chart appears after the first entry.
              </EmptyState>
            ) : (
              <div className={styles.moodGrid}>
                <div>
                  <ul className={styles.stats}>
                    <li>
                      <strong>{data.mood.average?.toFixed(1)}</strong>
                      <span>average out of 5</span>
                    </li>
                    <li>
                      <strong>{data.mood.entries}</strong>
                      <span>{data.mood.entries === 1 ? "entry" : "entries"}</span>
                    </li>
                    <li>
                      <strong>{data.mood.streak}</strong>
                      <span>day streak</span>
                    </li>
                  </ul>
                  <div className={styles.chartBox}>
                    <MoodTrendChart daily={data.mood.daily} />
                  </div>
                </div>
                <div>
                  <h3 style={{ fontSize: "1rem" }}>Mood mix</h3>
                  <div className={styles.mixBox}>
                    <MoodMixChart distribution={data.mood.distribution} />
                  </div>
                  {data.mood.topTags.length ? (
                    <>
                      <h3 style={{ fontSize: "1rem", marginTop: "var(--space-4)" }}>Most-used tags</h3>
                      <ul className={styles.tags}>
                        {data.mood.topTags.map((tag) => (
                          <li key={tag.id}>
                            <span>{tag.label}</span>
                            <span className="muted">{plural(tag.count, "time")}</span>
                          </li>
                        ))}
                      </ul>
                    </>
                  ) : null}
                </div>
              </div>
            )}
          </section>
        ) : null}

        {data ? (
          <section className="sheet" aria-labelledby="trend-title">
            <div className={styles.sectionHead}>
              <h2 id="trend-title">Check-in trends</h2>
              <Segmented
                label="Check-in"
                options={TYPES.map((t) => ({ value: t.type, label: t.label }))}
                value={trendType}
                onChange={setTrendType}
              />
            </div>
            {trendPoints.length >= 2 ? (
              <div className={styles.chartBox}>
                <ScoreTrendChart points={trendPoints} max={trendMeta.max} label={trendMeta.label} reference={trendMeta.reference} />
              </div>
            ) : (
              <EmptyState
                title={trendPoints.length === 1 ? "One result so far" : "Not taken yet"}
                action={{ label: trendPoints.length === 1 ? "Take it again" : "Take it now", href: `/check-ins/${trendType}` }}
              >
                A trend appears after two check-ins. Every two weeks or so works well.
              </EmptyState>
            )}
          </section>
        ) : null}

        <Suggestions
          items={recommendations.data?.items ?? []}
          loading={recommendations.loading}
          aiEnabled={Boolean(user?.preferences.aiPersonalisation)}
        />
      </div>
    </div>
  );
}

function Suggestions({ items, loading, aiEnabled }: { items: Recommendation[]; loading: boolean; aiEnabled: boolean }) {
  const [ai, setAi] = useState<AiRecommendations | null>(null);
  const [aiError, setAiError] = useState("");
  const [busy, setBusy] = useState(false);

  const personalise = async () => {
    setBusy(true);
    setAiError("");
    try {
      setAi(await api<AiRecommendations>("/recommendations/ai", { method: "POST" }));
    } catch (error) {
      setAiError(error instanceof ApiError ? error.message : "Couldn't personalise suggestions right now.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="sheet" aria-labelledby="suggestions-title">
      <div className={styles.sectionHead}>
        <h2 id="suggestions-title">Suggestions for you</h2>
        {aiEnabled ? (
          <button type="button" className="btn btn-secondary btn-small" onClick={personalise} disabled={busy}>
            <Icon name="sparkle" size={16} />
            {busy ? "Personalising…" : "Personalise with AI"}
          </button>
        ) : (
          <Link href="/settings#ai" className="small">
            Turn on AI personalisation
          </Link>
        )}
      </div>

      {ai ? (
        <div className={styles.aiBox} aria-live="polite">
          <p>{ai.summary}</p>
          <ol>
            {ai.suggestions.map((s) => (
              <li key={s.title}>
                <strong>{s.title}.</strong> {s.why}
                <ul>
                  {s.steps.map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
          <p className="small muted" style={{ margin: 0 }}>
            Written by Gemini from your check-in scores only (no name, email or notes). General guidance, not medical advice.
          </p>
        </div>
      ) : null}
      {aiError ? <p className="notice">{aiError}</p> : null}

      {loading ? <Loading label="Loading suggestions…" /> : null}
      <ol className={styles.recs}>
        {items.map((item) => (
          <li key={item.id} className={styles.rec}>
            <h3>{item.title}</h3>
            <p className="muted">{item.reason}</p>
            {item.showSupport ? <SupportCallout /> : null}
            {item.datasetContext ? (
              <p className="notice notice-dataset small">
                <strong>From the public dataset, not about you:</strong> {item.datasetContext.statement}
              </p>
            ) : null}
            {item.strategies.length ? (
              <div className={styles.recStrategies}>
                {item.strategies.slice(0, 2).map((strategy) => (
                  <StrategyCard key={strategy.id} strategy={strategy} headingLevel={4} />
                ))}
              </div>
            ) : null}
            {item.action ? (
              <div>
                <Link href={item.action.href} className="btn btn-secondary btn-small">
                  {item.action.label}
                </Link>
              </div>
            ) : null}
          </li>
        ))}
      </ol>
      {!loading && !items.length ? <p className="muted">No suggestions right now. Check back after your next check-in.</p> : null}
    </section>
  );
}
