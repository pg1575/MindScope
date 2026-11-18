"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { MarginNote, PageHeader } from "@/components/ui/Basics";
import { api, ApiError } from "@/lib/api";

const SCALE = [1, 2, 3, 4, 5];
const PAGES = ["", "Dashboard", "Check-ins", "Mood journal", "Insights", "Coping assistant", "Help and resources", "Settings"];

function Rating({ name, legend, low, high, value, onChange }: { name: string; legend: string; low: string; high: string; value: number | null; onChange: (v: number) => void }) {
  return (
    <fieldset style={{ border: 0, padding: 0, margin: "0 0 var(--space-5)" }}>
      <legend style={{ fontWeight: 700, marginBottom: "var(--space-2)" }}>{legend}</legend>
      <div className="chips" role="radiogroup" aria-label={legend}>
        {SCALE.map((n) => (
          <label key={n} className="chip" style={value === n ? { background: "var(--ink)", color: "var(--on-ink)", borderColor: "var(--ink)" } : undefined}>
            <input type="radio" name={name} value={n} checked={value === n} onChange={() => onChange(n)} className="visually-hidden" />
            {n}
          </label>
        ))}
      </div>
      <p className="small muted" style={{ marginTop: "var(--space-1)" }}>
        1 = {low}, 5 = {high}
      </p>
    </fieldset>
  );
}

export function FeedbackView() {
  const [usefulness, setUsefulness] = useState<number | null>(null);
  const [easeOfUse, setEaseOfUse] = useState<number | null>(null);
  const [comment, setComment] = useState("");
  const [page, setPage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!usefulness || !easeOfUse) {
      setError("Please choose a rating for both questions.");
      return;
    }
    setBusy(true);
    try {
      await api("/feedback", { body: { usefulness, easeOfUse, comment, page } });
      setDone(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn't send your feedback.");
      setBusy(false);
    }
  };

  return (
    <div className="page">
      <div className="pageGrid">
        <MarginNote>Anonymous: feedback isn&apos;t linked to your account.</MarginNote>
        <PageHeader title="Give feedback" intro="Two quick ratings and an optional comment. It helps us improve MindScope." />
        {done ? (
          <section className="notice notice-success" role="status">
            <h2 style={{ fontSize: "1.3rem" }}>Thank you, your feedback was sent</h2>
            <p>
              <Link href="/dashboard">Back to your dashboard</Link>
            </p>
          </section>
        ) : (
          <form className="sheet" onSubmit={submit} noValidate style={{ maxWidth: 640 }}>
            <Rating name="usefulness" legend="How useful was MindScope for you?" low="not useful" high="very useful" value={usefulness} onChange={setUsefulness} />
            <Rating name="ease" legend="How easy was it to use?" low="very hard" high="very easy" value={easeOfUse} onChange={setEaseOfUse} />
            <div className="field">
              <label htmlFor="fb-page">Which part were you mostly using? (optional)</label>
              <select id="fb-page" className="select" value={page} onChange={(e) => setPage(e.target.value)}>
                {PAGES.map((p) => (
                  <option key={p} value={p}>
                    {p || "Choose a page"}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="fb-comment">Anything else? (optional)</label>
              <textarea id="fb-comment" className="textarea" maxLength={1000} value={comment} onChange={(e) => setComment(e.target.value)} />
            </div>
            {error ? (
              <p className="error-text" role="alert">
                {error}
              </p>
            ) : null}
            <button type="submit" className="btn btn-primary" disabled={busy}>
              {busy ? "Sending…" : "Send feedback"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
