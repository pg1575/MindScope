"use client";

import { useRef, type KeyboardEvent } from "react";
import { MoodFace } from "./MoodFace";
import styles from "./mood.module.css";

export const MOOD_SCALE = [
  { value: 1, label: "Very low" },
  { value: 2, label: "Low" },
  { value: 3, label: "Okay" },
  { value: 4, label: "Good" },
  { value: 5, label: "Great" },
];

export function moodLabel(value: number): string {
  return MOOD_SCALE.find((m) => m.value === Math.round(value))?.label ?? "";
}

/**
 * Five face buttons (a radio group). Hover or focus previews a mood through
 * `onPreview`, which pages use to morph a big MoodFace.
 * With `selectOnArrow={false}` arrow keys only move focus, for pickers where
 * choosing triggers an action (logging, navigation).
 */
export function MoodPicker({
  value,
  onChange,
  onPreview,
  label = "How are you feeling?",
  size = "normal",
  selectOnArrow = true,
  disabled = false,
}: {
  value: number | null;
  onChange: (value: number) => void;
  onPreview?: (value: number | null) => void;
  label?: string;
  size?: "normal" | "large" | "compact";
  selectOnArrow?: boolean;
  disabled?: boolean;
}) {
  const group = useRef<HTMLDivElement>(null);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const focused = Number((document.activeElement as HTMLElement | null)?.dataset?.value);
    const current = focused || value || 3;
    const next =
      event.key === "ArrowRight" || event.key === "ArrowDown"
        ? Math.min(5, current + 1)
        : event.key === "ArrowLeft" || event.key === "ArrowUp"
          ? Math.max(1, current - 1)
          : event.key === "Home"
            ? 1
            : event.key === "End"
              ? 5
              : null;
    if (next === null) return;
    event.preventDefault();
    group.current?.querySelector<HTMLButtonElement>(`[data-value="${next}"]`)?.focus();
    if (selectOnArrow) onChange(next);
    else onPreview?.(next);
  };

  const faceSize = size === "large" ? 54 : size === "compact" ? 32 : 44;
  const sizeClass = size === "large" ? styles.large : size === "compact" ? styles.compact : "";

  return (
    <div
      ref={group}
      role="radiogroup"
      aria-label={label}
      className={`${styles.picker} ${sizeClass}`}
      onKeyDown={onKeyDown}
      onMouseLeave={() => onPreview?.(null)}
    >
      {MOOD_SCALE.map((mood) => (
        <button
          key={mood.value}
          type="button"
          role="radio"
          data-value={mood.value}
          aria-checked={value === mood.value}
          tabIndex={value === mood.value || (value === null && mood.value === 3) ? 0 : -1}
          disabled={disabled}
          className={styles.option}
          onClick={() => onChange(mood.value)}
          onMouseEnter={() => onPreview?.(mood.value)}
          onFocus={() => onPreview?.(mood.value)}
          onBlur={() => onPreview?.(null)}
        >
          <MoodFace value={mood.value} size={faceSize} animate={false} />
          <span>{mood.label}</span>
        </button>
      ))}
    </div>
  );
}
