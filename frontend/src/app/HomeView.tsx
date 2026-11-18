"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { MoodPicker } from "@/components/mood/MoodPicker";
import { MarginNote } from "@/components/ui/Basics";
import { useToast } from "@/components/ui/Toast";
import { api, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { formatR } from "@/lib/format";
import { useApi } from "@/lib/hooks";
import type { Insights } from "@/lib/types";
import styles from "./home.module.css";

const FEATURES = [
  {
    title: "Check in with yourself",
    text: "Three short check-ins: well-being (WHO-5), perceived stress (PSS-10) and a stress-factors check built around student life.",
    href: "/check-ins",
    link: "See the check-ins",
  },
  {
    title: "Track your mood",
    text: "Log how you feel in a few seconds and watch your own patterns build up on a private dashboard.",
    href: "/mood",
    link: "Start a mood log",
  },
  {
    title: "Learn from the data",
    text: "See what 1,100 students' survey answers show about sleep, study load, support and stress.",
    href: "/insights",
    link: "Explore the insights",
  },
  {
    title: "Find what helps",
    text: "Practical coping strategies, an AI coping assistant, and verified helplines for when you need a person.",
    href: "/resources",
    link: "Browse help and resources",
  },
];

export function HomeView() {
  const router = useRouter();
  const toast = useToast();
  const { status } = useAuth();
  const [mood, setMood] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const { data: insights } = useApi<Insights>("/insights");
  const sleep = insights?.variables.find((v) => v.name === "sleep_quality");

  const pick = async (value: number) => {
    setMood(value);
    setError("");
    if (status !== "authenticated") {
      router.push(`/register?mood=${value}`);
      return;
    }
    setSaving(true);
    try {
      await api("/moods", { body: { mood: value } });
      toast("Mood logged");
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
          <h1 id="hero-title" className={styles.heroTitle}>
            How are you, really?
          </h1>
          <p className={styles.lede}>
            MindScope is a quiet place to check in with yourself, notice patterns in your stress, and find support when you need
            it.
          </p>
          <div className={`sheet sheet-ruled ${styles.heroSheet}`}>
            <MoodPicker size="large" label="How are you feeling right now?" value={mood} onChange={(value) => void pick(value)} />
            <p className="small muted" aria-live="polite">
              {saving
                ? "Logging your mood…"
                : status === "authenticated"
                  ? "Pick one to log today's mood."
                  : "Pick one to log your first mood. It takes a few seconds, then we'll set up your account."}
            </p>
            {error ? <p className="error-text">{error}</p> : null}
          </div>
        </section>

        <MarginNote>Four things, one place.</MarginNote>
        <section className={styles.features} aria-label="What MindScope does">
          {FEATURES.map((feature) => (
            <div key={feature.title} className={styles.feature}>
              <h2>{feature.title}</h2>
              <p>{feature.text}</p>
              <Link href={feature.href}>{feature.link}</Link>
            </div>
          ))}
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
              <strong>Private by default</strong>
              Your moods, notes and results are visible only to you.
            </li>
            <li>
              <strong>In your control</strong>
              Download or permanently delete everything from Settings, any time.
            </li>
            <li>
              <strong>AI is opt-in</strong>
              The coping assistant never sees your name, email or journal notes.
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
