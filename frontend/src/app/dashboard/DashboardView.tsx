"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { CountUp, RadialRing, Sparkline } from "@/components/charts/Gauges";
import { MoodCalendar } from "@/components/charts/MoodCalendar";
import { MoodMixChart, MoodTrendChart, ScoreTrendChart } from "@/components/charts/LazyCharts";
import { MoodFace } from "@/components/mood/MoodFace";
import { MoodPicker, moodLabel } from "@/components/mood/MoodPicker";
import { SupportCallout } from "@/components/resources/Helplines";
import { StrategyCard } from "@/components/resources/StrategyCard";
import { EmptyState, ErrorState, Loading, MarginNote, Segmented } from "@/components/ui/Basics";
import { Icon } from "@/components/ui/Icon";
import { useToast } from "@/components/ui/Toast";
import { api, ApiError, browserTimeZone } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { announceMoodLogged, useOnMoodLogged } from "@/lib/events";
import { greeting, plural, relativeDay } from "@/lib/format";
import { useApi } from "@/lib/hooks";
import { localKey, weekday } from "@/lib/moodData";
import type { AiRecommendations, AssessmentType, Dashboard, Recommendation, SupportPlan } from "@/lib/types";
import styles from "./dashboard.module.css";

/** "Good well-being" under the "Well-being" heading reads better as just "Good". */
function shortBand(label: string): string {
  const short = label.replace(/\s*(well-being|perceived stress|strain)$/i, "");
  return short.charAt(0).toUpperCase() + short.slice(1);
}

const TYPES: { type: AssessmentType; label: string; max: number; higherIsBetter: boolean; reference: { value: number; label: string } }[] = [
  { type: "who5", label: "Well-being", max: 100, higherIsBetter: true, reference: { value: 50, label: "50: common cue to check in" } },
  { type: "pss10", label: "Perceived stress", max: 40, higherIsBetter: false, reference: { value: 27, label: "27+: high reference range" } },
  { type: "factors", label: "Stress factors", max: 100, higherIsBetter: false, reference: { value: 67, label: "67+: high strain" } },
];

export function DashboardView() {
  const { user } = useAuth();
  const [days, setDays] = useState(30);
  const [trendType, setTrendType] = useState<AssessmentType>("who5");
  const timeZone = useMemo(() => browserTimeZone(), []);
  const dashboard = useApi<Dashboard>(`/dashboard?days=${days}&tz=${encodeURIComponent(timeZone)}`);
  const recommendations = useApi<{ items: Recommendation[] }>("/recommendations");
  useOnMoodLogged(() => {
    dashboard.reload();
    recommendations.reload();
  });

  const data = dashboard.data;
  const firstName = user?.name.split(" ")[0] ?? "";
  const isNew = data && data.totals.checkIns === 0 && data.totals.moodEntries === 0;
  const trendMeta = TYPES.find((t) => t.type === trendType)!;
  const trendPoints = data?.trends[trendType] ?? [];
  const todayKey = localKey(new Date());
  const today = data?.mood.calendar.find((d) => d.date === todayKey)?.average ?? null;
  const longDate = new Intl.DateTimeFormat("en-IN", { weekday: "long", day: "numeric", month: "long" }).format(new Date());

  let note = "Small, regular check-ins show the clearest patterns.";
  if (data) {
    if (data.mood.streak >= 2) note = `${data.mood.streak} days logged in a row.`;
    else if (!data.mood.loggedToday) note = "No mood logged today yet.";
  }

  return (
    <div className="page">
      <div className="pageGrid">
        <MarginNote>{note}</MarginNote>
        <header className={styles.hello}>
          <div>
            <p className={styles.date}>{longDate}</p>
            <h1>
              {greeting()}
              {firstName ? `, ${firstName}` : ""}
            </h1>
            <p className="muted">
              {data
                ? `${plural(data.totals.moodEntries, "mood")} and ${plural(data.totals.checkIns, "check-in")} so far. Here are the last ${days} days.`
                : "Loading your notebook…"}
            </p>
          </div>
          <div className="btn-row">
            <Link href="/check-ins" className="btn btn-primary">
              New check-in
            </Link>
            <Link href="/coping" className="btn btn-secondary">
              Talk it through
            </Link>
          </div>
        </header>

        {dashboard.loading && !data ? <Loading label="Loading your dashboard…" /> : null}
        {dashboard.error ? <ErrorState message={dashboard.error.message} onRetry={dashboard.reload} /> : null}

        {data ? (
          <div className={styles.topRow}>
            <TodayCard today={today} />
            <section className={`sheet ${styles.week}`} aria-labelledby="week-title">
              <h2 id="week-title" className={styles.cardTitle}>
                Your week
              </h2>
              <ol className={styles.weekDays}>
                {data.mood.calendar.slice(-7).map((day) => (
                  <li key={day.date} className={day.date === todayKey ? styles.isToday : undefined}>
                    {day.average !== null ? (
                      <MoodFace value={day.average} size={30} animate={false} label={`${weekday(day.date, "long")}: ${moodLabel(day.average)}`} />
                    ) : (
                      <span className={styles.noMood} role="img" aria-label={`${weekday(day.date, "long")}: nothing logged`} />
                    )}
                    {day.date === todayKey ? "Today" : weekday(day.date)}
                  </li>
                ))}
              </ol>
              <div className={styles.weekStats}>
                <div>
                  <strong>
                    <CountUp value={data.mood.streak} />
                  </strong>
                  <span>day streak</span>
                </div>
                <div>
                  <strong>{data.mood.average !== null ? <CountUp value={data.mood.average} decimals={1} /> : "–"}</strong>
                  <span>average mood, {days} days</span>
                </div>
              </div>
            </section>
          </div>
        ) : null}

        {data ? <GettingStarted data={data} /> : null}

        {data && isNew ? (
          <section className={`sheet sheet-ruled ${styles.welcome}`} aria-labelledby="welcome-title">
            <h2 id="welcome-title">Your dashboard fills in as you go</h2>
            <p>Start with the one-minute well-being check-in. Your scores, trends and mood calendar will appear here.</p>
            <div className="btn-row">
              <Link href="/check-ins/who5" className="btn btn-primary">
                Take the well-being check-in
              </Link>
            </div>
          </section>
        ) : null}

        {data ? (
          <section aria-labelledby="latest-title">
            <h2 id="latest-title">Latest check-ins</h2>
            <div className={styles.scores}>
              {TYPES.map((meta) => {
                const latest = data.latest[meta.type];
                if (!latest) {
                  return (
                    <div key={meta.type} className={styles.score}>
                      <RadialRing value={0} max={meta.max} tone="neutral" size={84}>
                        <span className="muted">–</span>
                      </RadialRing>
                      <div className={styles.scoreText}>
                        <h3>{meta.label}</h3>
                        <span className="small muted">Not taken yet</span>
                        <Link href={`/check-ins/${meta.type}`}>Take it now</Link>
                      </div>
                    </div>
                  );
                }
                const delta = latest.previousScore === null ? null : latest.score - latest.previousScore;
                const better = delta === null || delta === 0 ? null : meta.higherIsBetter ? delta > 0 : delta < 0;
                return (
                  <Link key={meta.type} href={`/check-ins/results/${latest.id}`} className={styles.score}>
                    <RadialRing value={latest.score} max={latest.maxScore} tone={latest.band.tone} size={84} />
                    <div className={styles.scoreText}>
                      <h3>{meta.label}</h3>
                      <span className={`tone tone-${latest.band.tone}`} title={latest.band.label}>
                        {shortBand(latest.band.label)}
                      </span>
                      {delta === null ? (
                        <span className="small muted">First result</span>
                      ) : (
                        <span className={`delta ${better === null ? "" : better ? "delta-better" : "delta-harder"}`}>
                          {delta !== 0 ? <Icon name={delta > 0 ? "arrowUp" : "arrowDown"} size={14} /> : null}
                          {delta === 0 ? "No change" : `${Math.abs(delta)} since last time`}
                        </span>
                      )}
                    </div>
                    <div className={styles.scoreSpark}>
                      <span>Taken {relativeDay(latest.createdAt)}</span>
                      <Sparkline values={data.trends[meta.type].map((p) => p.score)} max={meta.max} />
                    </div>
                  </Link>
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
              <EmptyState title="No moods logged in this period" action={{ label: "Open your mood journal", href: "/mood" }}>
                Use the face buttons above, or the &ldquo;Log mood&rdquo; button at the top of any page.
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
                      <h3 style={{ fontSize: "1rem", marginTop: "var(--space-4)" }}>What your moods were about</h3>
                      <ul className={styles.tags}>
                        {data.mood.topTags.map((tag) => (
                          <li key={tag.id}>
                            <span>{tag.label}</span>
                            <span className="muted">{plural(tag.count, "time")}</span>
                            <span className={styles.tagBar} aria-hidden="true">
                              <span style={{ width: `${(tag.count / data.mood.topTags[0].count) * 100}%` }} />
                            </span>
                          </li>
                        ))}
                      </ul>
                    </>
                  ) : null}
                </div>
              </div>
            )}
            <div className={styles.calendarBlock}>
              <h3>Last 12 weeks</h3>
              <div className={styles.calendarRow}>
                <MoodCalendar days={data.mood.calendar} />
                <CalendarSummary days={data.mood.calendar} />
              </div>
            </div>
          </section>
        ) : null}

        {data ? <Patterns patterns={data.mood.patterns} /> : null}

        {data ? (
          <section className="sheet" aria-labelledby="trend-title">
            <div className={styles.sectionHead}>
              <h2 id="trend-title">Check-in trends</h2>
              <Segmented label="Check-in" options={TYPES.map((t) => ({ value: t.type, label: t.label }))} value={trendType} onChange={setTrendType} />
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

        <Suggestions items={recommendations.data?.items ?? []} loading={recommendations.loading} aiEnabled={Boolean(user?.preferences.aiPersonalisation)} />
      </div>
    </div>
  );
}

const CHECKLIST_HIDDEN = "ms-checklist-hidden";
export const INSIGHTS_VISITED = "ms-visited-insights";

/** First-week checklist (engagement with mental-health apps drops fastest in week one). */
function GettingStarted({ data }: { data: Dashboard }) {
  const plan = useApi<{ plan: SupportPlan }>("/support-plan");
  const [hidden, setHidden] = useState(true);
  const [visitedInsights, setVisitedInsights] = useState(false);
  useEffect(() => {
    try {
      setHidden(localStorage.getItem(CHECKLIST_HIDDEN) === "1");
      setVisitedInsights(localStorage.getItem(INSIGHTS_VISITED) === "1");
    } catch {
      setHidden(false);
    }
  }, []);
  const p = plan.data?.plan;
  const hasPlan = Boolean(p && [p.warningSigns, p.copingSteps, p.distractions, p.contacts, p.reasons].some((list) => list.length));
  const steps = [
    { label: "Log your first mood", href: "/mood", done: data.totals.moodEntries > 0 },
    { label: "Take the well-being check-in", href: "/check-ins/who5", done: Boolean(data.latest.who5) },
    { label: "Find what's weighing on you", href: "/check-ins/factors", done: Boolean(data.latest.factors) },
    { label: "Make your support plan", href: "/support-plan", done: hasPlan },
    { label: "See what 1,100 students' answers show", href: "/insights", done: visitedInsights },
  ];
  const done = steps.filter((step) => step.done).length;
  if (hidden || plan.loading || done === steps.length) return null;
  return (
    <section className={`sheet ${styles.checklist}`} aria-labelledby="start-title">
      <RadialRing value={done} max={steps.length} tone="positive" size={76}>
        <span>
          <span className={styles.checkCount}>{done}</span>
          <span className={styles.checkOf}>of {steps.length}</span>
        </span>
      </RadialRing>
      <div>
        <div className={styles.sectionHead} style={{ marginBottom: "var(--space-2)" }}>
          <h2 id="start-title" className={styles.cardTitle}>
            Getting started
          </h2>
          <button
            type="button"
            className="btn btn-ghost btn-small"
            onClick={() => {
              setHidden(true);
              try {
                localStorage.setItem(CHECKLIST_HIDDEN, "1");
              } catch {
                /* ignore */
              }
            }}
          >
            Hide
          </button>
        </div>
        <ol className={styles.checkSteps}>
          {steps.map((step) => (
            <li key={step.href} data-done={step.done}>
              <span className={styles.checkMark} aria-hidden="true">
                {step.done ? <Icon name="check" size={14} /> : null}
              </span>
              {step.done ? (
                <span>
                  <span className="visually-hidden">Done: </span>
                  {step.label}
                </span>
              ) : (
                <Link href={step.href}>{step.label}</Link>
              )}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/** Personal analytics from the student's own tags. Kept separate from the public dataset (G3). */
function Patterns({ patterns }: { patterns: Dashboard["mood"]["patterns"] }) {
  return (
    <section className={`sheet sheet-ruled ${styles.patterns}`} aria-labelledby="patterns-title">
      <h2 id="patterns-title">Patterns in your journal</h2>
      {patterns.length ? (
        <ul className={styles.patternList}>
          {patterns.map((p) => {
            const lifts = p.difference > 0;
            return (
              <li key={p.tag}>
                <MoodFace value={p.avgWith} size={40} animate={false} />
                <div>
                  <p className={styles.patternTitle}>
                    {p.label}
                    <span className={`delta ${lifts ? "delta-better" : "delta-harder"}`}>
                      <Icon name={lifts ? "arrowUp" : "arrowDown"} size={14} />
                      {Math.abs(p.difference).toFixed(1)} {lifts ? "higher" : "lower"}
                    </span>
                  </p>
                  <p className="small muted">
                    On days you tagged {p.label.toLowerCase()} ({plural(p.count, "entry")}), your mood averaged{" "}
                    <strong>{p.avgWith.toFixed(1)}</strong>, compared with {p.avgWithout.toFixed(1)} on other days.
                  </p>
                  <div className={styles.compare} aria-hidden="true">
                    <span style={{ width: `${(p.avgWith / 5) * 100}%` }} data-kind={lifts ? "better" : "harder"} />
                    <span style={{ width: `${(p.avgWithout / 5) * 100}%` }} />
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="muted">
          Add tags when you log moods (Exams, Friends, Sleep…). After a few entries, this shows what tends to lift or weigh on
          your mood.
        </p>
      )}
      <p className="small muted" style={{ margin: 0 }}>
        Based only on your own entries from the last 12 weeks. Patterns show what tends to go together, not what causes what.
      </p>
    </section>
  );
}

function CalendarSummary({ days }: { days: Dashboard["mood"]["calendar"] }) {
  const logged = days.filter((d) => d.average !== null);
  if (!logged.length) return null;
  const counts = [1, 2, 3, 4, 5].map((v) => logged.filter((d) => Math.round(d.average ?? 0) === v).length);
  const common = counts.indexOf(Math.max(...counts)) + 1;
  const byWeekday = new Map<string, number[]>();
  for (const d of logged) byWeekday.set(weekday(d.date, "long"), [...(byWeekday.get(weekday(d.date, "long")) ?? []), d.average ?? 0]);
  const brightest = [...byWeekday.entries()]
    .filter(([, values]) => values.length >= 2)
    .map(([day, values]) => ({ day, average: values.reduce((a, b) => a + b, 0) / values.length }))
    .sort((a, b) => b.average - a.average)[0];
  return (
    <ul className={styles.calStats}>
      <li>
        <strong>
          <CountUp value={logged.length} />
        </strong>
        <span>of {days.length} days logged</span>
      </li>
      <li>
        <MoodFace value={common} size={34} animate={false} />
        <span>
          Most common: <strong className={styles.inlineStrong}>{moodLabel(common)}</strong>
        </span>
      </li>
      {brightest ? (
        <li>
          <MoodFace value={brightest.average} size={34} animate={false} />
          <span>
            Brightest day: <strong className={styles.inlineStrong}>{brightest.day}s</strong> ({brightest.average.toFixed(1)})
          </span>
        </li>
      ) : null}
    </ul>
  );
}

function TodayCard({ today }: { today: number | null }) {
  const toast = useToast();
  const [preview, setPreview] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const log = async (value: number) => {
    setSaving(true);
    try {
      await api("/moods", { body: { mood: value } });
      toast(`Logged as ${moodLabel(value)}`);
      announceMoodLogged();
    } catch (error) {
      toast(error instanceof ApiError ? error.message : "Couldn't log your mood.");
    } finally {
      setSaving(false);
    }
  };
  const shown = preview ?? today ?? 3;
  return (
    <section className={`sheet sheet-ruled ${styles.today}`} aria-labelledby="today-title">
      <div className={styles.todayFace}>
        <MoodFace value={shown} size={112} blink label={today !== null ? `Today's mood: ${moodLabel(today)}` : undefined} />
      </div>
      <div>
        <h2 id="today-title" className={styles.todayTitle}>
          {today !== null ? `Today: ${moodLabel(today).toLowerCase()}` : "How are you today?"}
        </h2>
        <p className="muted small">
          {today !== null ? "Feelings shift during the day. Log again whenever you like." : "One tap logs it. Add tags and notes in your journal."}
        </p>
        <MoodPicker size="compact" value={null} onChange={(v) => void log(v)} onPreview={setPreview} selectOnArrow={false} disabled={saving} label="Log how you feel today" />
      </div>
    </section>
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
        <div className={`${styles.aiBox} fade-up`} aria-live="polite">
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

      {loading && !items.length ? <Loading label="Loading suggestions…" /> : null}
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
