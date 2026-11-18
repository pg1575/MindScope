"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { RadialRing } from "@/components/charts/Gauges";
import { MoodFace } from "@/components/mood/MoodFace";
import { MoodPicker, moodLabel } from "@/components/mood/MoodPicker";
import { MarginNote } from "@/components/ui/Basics";
import { Icon } from "@/components/ui/Icon";
import { useToast } from "@/components/ui/Toast";
import { api, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { announceMoodLogged } from "@/lib/events";
import { formatR } from "@/lib/format";
import { useApi } from "@/lib/hooks";
import type { Insights } from "@/lib/types";
import styles from "./home.module.css";

export function HomeView() {
  const router = useRouter();
  const toast = useToast();
  const { status } = useAuth();
  const [mood, setMood] = useState<number | null>(null);
  const [preview, setPreview] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const { data: insights } = useApi<Insights>("/insights");
  const sleep = insights?.variables.find((v) => v.name === "sleep_quality");
  const shown = preview ?? mood ?? 3;
  const signedIn = status === "authenticated";

  const pick = async (value: number) => {
    setMood(value);
    setError("");
    if (!signedIn) {
      router.push(`/register?mood=${value}`);
      return;
    }
    setSaving(true);
    try {
      await api("/moods", { body: { mood: value } });
      announceMoodLogged();
      toast(`Logged as ${moodLabel(value)}`);
      router.push("/dashboard");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn't log your mood.");
      setSaving(false);
    }
  };

  return (
    <div className="page">
      <div className="pageGrid">
        <MarginNote>A notebook for your semester. Private by default.</MarginNote>
        <section className={styles.hero} aria-labelledby="hero-title">
          <div>
            <h1 id="hero-title" className={styles.heroTitle}>
              How are you, really?
            </h1>
            <p className={styles.lede}>
              MindScope is a quiet place to check in with yourself, notice patterns in your stress, and find support when you
              need it.
            </p>
            <div className="btn-row">
              {signedIn ? (
                <Link href="/dashboard" className="btn btn-primary">
                  Open your dashboard
                </Link>
              ) : (
                <Link href="/register" className="btn btn-primary">
                  Create your free account
                </Link>
              )}
              <Link href="/insights" className="btn btn-secondary">
                Explore the data
              </Link>
            </div>
            <p className={styles.trust}>Free for students. Private by default. Not a diagnostic tool.</p>
          </div>

          <div className={`sheet sheet-ruled ${styles.tryCard}`}>
            <p className={styles.tryTitle}>Try it: how are you feeling right now?</p>
            <div className={styles.faceStage}>
              <MoodFace value={shown} size={156} blink />
              <p className={styles.faceLabel} aria-hidden="true">
                {moodLabel(shown)}
              </p>
            </div>
            <MoodPicker
              size="large"
              value={mood}
              onChange={(value) => void pick(value)}
              onPreview={setPreview}
              selectOnArrow={false}
              disabled={saving}
              label="How are you feeling right now?"
            />
            <p className={styles.tryHint} aria-live="polite">
              {saving
                ? "Logging your mood…"
                : signedIn
                  ? "Pick one to log today's mood."
                  : "Pick one and we'll log it as soon as your account is ready."}
            </p>
            {error ? <p className="error-text">{error}</p> : null}
          </div>
        </section>

        <MarginNote>Three small habits.</MarginNote>
        <section className={styles.steps} aria-labelledby="how-title">
          <h2 id="how-title">How it works</h2>
          <ol className={styles.stepList}>
            <li>
              <div className={styles.stepVisual} aria-hidden="true">
                <RadialRing value={64} max={100} tone="positive" size={92} />
                <RadialRing value={18} max={40} tone="neutral" size={70} stroke={8} />
              </div>
              <h3>Check in</h3>
              <p>Short, research-backed check-ins on well-being and stress, scored the same way every time so you can compare.</p>
            </li>
            <li>
              <div className={styles.stepVisual} aria-hidden="true">
                <div className={styles.miniWeek}>
                  {[2, 3, 3, 4, 5].map((value, i) => (
                    <span key={i}>
                      <MoodFace value={value} size={36 + i * 3} animate={false} />
                      {["Mon", "Tue", "Wed", "Thu", "Fri"][i]}
                    </span>
                  ))}
                </div>
              </div>
              <h3>See your patterns</h3>
              <p>Log your mood in one tap. Your weeks build up into trends, a mood calendar and progress you can see.</p>
            </li>
            <li>
              <div className={styles.stepVisual} aria-hidden="true">
                <div className={styles.miniChips}>
                  <span>
                    Box breathing <em>2 min</em>
                  </span>
                  <span>
                    Shrink the next step <em>10 min</em>
                  </span>
                  <span>
                    Reach out to one person <em>5 min</em>
                  </span>
                </div>
              </div>
              <h3>Find what helps</h3>
              <p>Practical strategies, an AI coping assistant, and verified helplines for when you need a person.</p>
            </li>
          </ol>
        </section>

        {sleep ? (
          <>
            <MarginNote>From the public dataset, not about you.</MarginNote>
            <section className={`sheet sheet-grid ${styles.dataStrip}`} aria-label="A finding from the public dataset">
              <span className={styles.dataNumber}>
                <span className="highlight">{formatR(sleep.rWithStress)}</span>
              </span>
              <div>
                <p>
                  In a public dataset of {insights?.meta.rows.toLocaleString("en-IN")} student survey responses, sleep quality was
                  one of the factors most closely linked to stress level: better sleep went together with lower stress.
                </p>
                <Link href="/insights">See all six views of the data</Link>
              </div>
            </section>
          </>
        ) : null}

        <section aria-labelledby="privacy-title">
          <h2 id="privacy-title">Your data stays yours</h2>
          <ul className={styles.promises}>
            <li>
              <span className={styles.promiseIcon}>
                <Icon name="user" />
              </span>
              <span>
                <strong>Private by default</strong>
                Your moods, notes and results are visible only to you.
              </span>
            </li>
            <li>
              <span className={styles.promiseIcon}>
                <Icon name="download" />
              </span>
              <span>
                <strong>In your control</strong>
                Download or permanently delete everything from Settings, any time.
              </span>
            </li>
            <li>
              <span className={styles.promiseIcon}>
                <Icon name="sparkle" />
              </span>
              <span>
                <strong>AI is opt-in</strong>
                The coping assistant never sees your name, email or journal notes.
              </span>
            </li>
          </ul>
        </section>

        <section className="notice notice-support" aria-labelledby="crisis-title">
          <h2 id="crisis-title" style={{ fontSize: "1.3rem" }}>
            MindScope isn&apos;t a crisis service
          </h2>
          <p>
            If you&apos;re in danger, call <a href="tel:112">112</a>. To talk to a trained counsellor any time, call Tele-MANAS on{" "}
            <a href="tel:14416">14416</a>. It&apos;s free and available 24×7 in 20 languages.
          </p>
        </section>
      </div>
    </div>
  );
}
