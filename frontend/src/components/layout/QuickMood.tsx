"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { api, ApiError } from "@/lib/api";
import { announceMoodLogged } from "@/lib/events";
import { MoodFace } from "../mood/MoodFace";
import { MoodPicker, moodLabel } from "../mood/MoodPicker";
import { useToast } from "../ui/Toast";
import styles from "./layout.module.css";

/** "Log mood" button in the header: one tap from any page. */
export function QuickMood() {
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [logged, setLogged] = useState<number | null>(null);
  const [preview, setPreview] = useState<number | null>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: MouseEvent) => {
      if (!wrap.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        button.current?.focus();
      }
    };
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    window.requestAnimationFrame(() => wrap.current?.querySelector<HTMLButtonElement>('[role="radio"][tabindex="0"]')?.focus());
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const log = async (value: number) => {
    setSaving(true);
    try {
      await api("/moods", { body: { mood: value } });
      setLogged(value);
      announceMoodLogged();
      window.setTimeout(() => {
        setOpen(false);
        setLogged(null);
      }, 1800);
    } catch (error) {
      toast(error instanceof ApiError ? error.message : "Couldn't log your mood.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className={styles.quick} ref={wrap}>
      <button
        ref={button}
        type="button"
        className={styles.quickButton}
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => {
          setLogged(null);
          setOpen((v) => !v);
        }}
      >
        <MoodFace value={logged ?? 4} size={26} animate={false} />
        <span className={styles.quickLabel}>Log mood</span>
        <span className="visually-hidden">(quick mood log)</span>
      </button>
      {open ? (
        <div className={styles.quickPanel} role="dialog" aria-label="Log how you feel right now">
          {logged ? (
            <div className={styles.quickDone} role="status">
              <MoodFace value={logged} size={64} />
              <p>
                Logged as <strong>{moodLabel(logged)}</strong>.
              </p>
              <Link href="/mood" onClick={() => setOpen(false)}>
                Add a note in your journal
              </Link>
            </div>
          ) : (
            <>
              <div className={styles.quickHead}>
                <MoodFace value={preview ?? 3} size={44} />
                <p className={styles.quickTitle}>How are you right now?</p>
              </div>
              <MoodPicker
                size="compact"
                value={null}
                onChange={(value) => void log(value)}
                onPreview={setPreview}
                selectOnArrow={false}
                disabled={saving}
                label="How are you right now?"
              />
              <p className="small muted" style={{ margin: "var(--space-3) 0 0" }}>
                One tap logs it. Tags and notes live in the <Link href="/mood" onClick={() => setOpen(false)}>journal</Link>.
              </p>
            </>
          )}
        </div>
      ) : null}
    </div>
  );
}
