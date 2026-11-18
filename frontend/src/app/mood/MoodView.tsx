"use client";

import { useState, type FormEvent } from "react";
import { MoodCalendar } from "@/components/charts/MoodCalendar";
import { MoodFace } from "@/components/mood/MoodFace";
import { MoodPicker, moodLabel } from "@/components/mood/MoodPicker";
import { TagPicker } from "@/components/mood/TagPicker";
import { ConfirmDialog, EmptyState, ErrorState, Loading, MarginNote, PageHeader } from "@/components/ui/Basics";
import { Icon } from "@/components/ui/Icon";
import { useToast } from "@/components/ui/Toast";
import { api, ApiError } from "@/lib/api";
import { formatTime, relativeDay } from "@/lib/format";
import { announceMoodLogged, useOnMoodLogged } from "@/lib/events";
import { useApi } from "@/lib/hooks";
import { dailyAverages } from "@/lib/moodData";
import type { MoodEntry, MoodOptions } from "@/lib/types";
import styles from "./mood.module.css";

/** Value for <input type="datetime-local"> in the student's own time zone. */
function toLocalInput(date: Date): string {
  const offset = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

function dayHeading(iso: string): string {
  const label = relativeDay(iso);
  if (label === "today" || label === "yesterday") return label[0].toUpperCase() + label.slice(1);
  return new Intl.DateTimeFormat("en-IN", { weekday: "long", day: "numeric", month: "long" }).format(new Date(iso));
}

export function MoodView() {
  const toast = useToast();
  const options = useApi<MoodOptions>("/moods/options");
  const list = useApi<{ items: MoodEntry[] }>("/moods?days=84&limit=500");
  const [preview, setPreview] = useState<number | null>(null);
  useOnMoodLogged(() => list.reload());
  const [mood, setMood] = useState<number | null>(null);
  const [tags, setTags] = useState<string[]>([]);
  const [note, setNote] = useState("");
  const [backdate, setBackdate] = useState(false);
  const [when, setWhen] = useState(() => toLocalInput(new Date()));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<MoodEntry | null>(null);
  const noteMax = options.data?.noteMax ?? 500;

  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (mood === null) {
      setError("Choose how you're feeling first.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const body: Record<string, unknown> = { mood, tags, note };
      if (backdate) body.loggedAt = new Date(when).toISOString();
      const { entry } = await api<{ entry: MoodEntry }>("/moods", { body });
      list.setData((current) => ({
        items: [entry, ...(current?.items ?? [])].sort((a, b) => b.loggedAt.localeCompare(a.loggedAt)),
      }));
      setMood(null);
      setTags([]);
      setNote("");
      setBackdate(false);
      toast(`Logged as ${moodLabel(entry.mood)}`);
      announceMoodLogged();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn't save your mood.");
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!pendingDelete) return;
    try {
      await api(`/moods/${pendingDelete.id}`, { method: "DELETE" });
      list.setData((current) => (current ? { items: current.items.filter((e) => e.id !== pendingDelete.id) } : current));
      toast("Entry deleted");
    } catch (err) {
      toast(err instanceof ApiError ? err.message : "Couldn't delete that entry.");
    } finally {
      setPendingDelete(null);
    }
  };

  const groups = new Map<string, MoodEntry[]>();
  for (const entry of list.data?.items ?? []) {
    const key = new Date(entry.loggedAt).toDateString();
    groups.set(key, [...(groups.get(key) ?? []), entry]);
  }

  return (
    <div className="page">
      <div className="pageGrid">
        <MarginNote>Notes are private. They&apos;re never sent to the AI or used in any analysis.</MarginNote>
        <PageHeader title="Mood journal" intro="A few seconds a day is enough to start seeing patterns." />

        <form className={`sheet sheet-ruled ${styles.logger}`} onSubmit={save} aria-labelledby="log-title">
          <div className={styles.loggerTop}>
            <MoodFace value={preview ?? mood ?? 3} size={104} blink />
            <div>
              <h2 id="log-title">How are you feeling right now?</h2>
              <p className="muted small" style={{ margin: 0 }}>
                {mood ? `Selected: ${moodLabel(mood)}` : "Choose a face, then add anything you like."}
              </p>
            </div>
          </div>
          <MoodPicker value={mood} onChange={setMood} onPreview={setPreview} label="How are you feeling right now?" />
          {options.data ? (
            <div>
              <span className={styles.label} id="tags-label">
                What&apos;s it about? <span className="muted small">(optional, up to 5)</span>
              </span>
              <TagPicker tags={options.data.tags} selected={tags} onChange={setTags} />
            </div>
          ) : null}
          <div className="field" style={{ margin: 0 }}>
            <label htmlFor="mood-note">
              Note <span className="muted small">(optional, private)</span>
            </label>
            <textarea
              id="mood-note"
              className="textarea"
              value={note}
              maxLength={noteMax}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Anything you want to remember about today"
            />
            <span className={styles.counter}>
              {note.length} / {noteMax}
            </span>
          </div>
          <div className="check" style={{ margin: 0 }}>
            <input id="backdate" type="checkbox" checked={backdate} onChange={(event) => setBackdate(event.target.checked)} />
            <label htmlFor="backdate">This was earlier, not right now</label>
          </div>
          {backdate ? (
            <div className="field" style={{ maxWidth: 320, margin: 0 }}>
              <label htmlFor="mood-when">When</label>
              <input
                id="mood-when"
                className="input"
                type="datetime-local"
                value={when}
                max={toLocalInput(new Date())}
                onChange={(event) => setWhen(event.target.value)}
              />
            </div>
          ) : null}
          {error ? (
            <p className="error-text" role="alert">
              {error}
            </p>
          ) : null}
          <div>
            <button type="submit" className="btn btn-primary" disabled={busy}>
              {busy ? "Saving…" : "Log mood"}
            </button>
          </div>
        </form>

        <section aria-labelledby="history-title">
          <h2 id="history-title">Last 12 weeks</h2>
          {list.data && list.data.items.length ? (
            <div className="sheet" style={{ marginBottom: "var(--space-6)" }}>
              <MoodCalendar days={dailyAverages(list.data.items, 84)} />
            </div>
          ) : null}
          {list.loading ? <Loading /> : null}
          {list.error ? <ErrorState message={list.error.message} onRetry={list.reload} /> : null}
          {list.data && !list.data.items.length ? (
            <EmptyState title="Nothing logged yet">Your entries will appear here, newest first.</EmptyState>
          ) : null}
          <div className="stack-lg">
            {[...groups.entries()].map(([day, entries]) => (
              <div key={day} className={styles.day}>
                <h3>{dayHeading(entries[0].loggedAt)}</h3>
                <ul className={styles.entries}>
                  {entries.map((entry) => (
                    <li key={entry.id} className={styles.entry}>
                      <MoodFace value={entry.mood} size={38} animate={false} />
                      <div>
                        <strong>{moodLabel(entry.mood)}</strong> <span className="muted small">at {formatTime(entry.loggedAt)}</span>
                        {entry.tags.length ? (
                          <div className={styles.entryTags}>
                            {entry.tags.map((tag) => (
                              <span key={tag} className="badge">
                                {options.data?.tags.find((t) => t.id === tag)?.label ?? tag}
                              </span>
                            ))}
                          </div>
                        ) : null}
                        {entry.note ? <p>{entry.note}</p> : null}
                      </div>
                      <div className={styles.actions}>
                        <button type="button" className="btn btn-ghost btn-small" onClick={() => setEditingId(editingId === entry.id ? null : entry.id)}>
                          <Icon name="edit" size={16} label={`Edit entry from ${formatTime(entry.loggedAt)}`} />
                        </button>
                        <button type="button" className="btn btn-ghost btn-small" onClick={() => setPendingDelete(entry)}>
                          <Icon name="trash" size={16} label={`Delete entry from ${formatTime(entry.loggedAt)}`} />
                        </button>
                      </div>
                      {editingId === entry.id && options.data ? (
                        <EntryEditor
                          entry={entry}
                          options={options.data}
                          onCancel={() => setEditingId(null)}
                          onSaved={(updated) => {
                            list.setData((current) =>
                              current ? { items: current.items.map((e) => (e.id === updated.id ? updated : e)) } : current,
                            );
                            setEditingId(null);
                            toast("Entry updated");
                          }}
                        />
                      ) : null}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      </div>
      <ConfirmDialog
        open={pendingDelete !== null}
        title="Delete this mood entry?"
        confirmLabel="Delete entry"
        onConfirm={() => void remove()}
        onCancel={() => setPendingDelete(null)}
      >
        <p>It will be removed from your journal and dashboard.</p>
      </ConfirmDialog>
    </div>
  );
}

function EntryEditor({
  entry,
  options,
  onCancel,
  onSaved,
}: {
  entry: MoodEntry;
  options: MoodOptions;
  onCancel: () => void;
  onSaved: (entry: MoodEntry) => void;
}) {
  const [mood, setMood] = useState<number | null>(entry.mood);
  const [tags, setTags] = useState(entry.tags);
  const [note, setNote] = useState(entry.note);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const save = async () => {
    setBusy(true);
    try {
      const { entry: updated } = await api<{ entry: MoodEntry }>(`/moods/${entry.id}`, { method: "PATCH", body: { mood, tags, note } });
      onSaved(updated);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn't save changes.");
      setBusy(false);
    }
  };

  return (
    <div className={styles.editor}>
      <MoodPicker value={mood} onChange={setMood} label="Edit mood" />
      <TagPicker tags={options.tags} selected={tags} onChange={setTags} />
      <label className="visually-hidden" htmlFor={`edit-note-${entry.id}`}>
        Note
      </label>
      <textarea id={`edit-note-${entry.id}`} className="textarea" value={note} maxLength={options.noteMax} onChange={(e) => setNote(e.target.value)} />
      {error ? <p className="error-text">{error}</p> : null}
      <div className="btn-row">
        <button type="button" className="btn btn-primary btn-small" onClick={() => void save()} disabled={busy}>
          {busy ? "Saving…" : "Save changes"}
        </button>
        <button type="button" className="btn btn-ghost btn-small" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </div>
  );
}
