"use client";

import styles from "./mood.module.css";

export const MOOD_SCALE = [
  { value: 1, label: "Very low", emoji: "😞" },
  { value: 2, label: "Low", emoji: "🙁" },
  { value: 3, label: "Okay", emoji: "😐" },
  { value: 4, label: "Good", emoji: "🙂" },
  { value: 5, label: "Great", emoji: "😄" },
];

export function moodLabel(value: number): string {
  return MOOD_SCALE.find((m) => m.value === Math.round(value))?.label ?? "";
}

export function moodEmoji(value: number): string {
  return MOOD_SCALE.find((m) => m.value === Math.round(value))?.emoji ?? "";
}

/** Five large, keyboard-accessible mood buttons (a radio group). */
export function MoodPicker({
  value,
  onChange,
  label = "How are you feeling?",
  size = "normal",
}: {
  value: number | null;
  onChange: (value: number) => void;
  label?: string;
  size?: "normal" | "large";
}) {
  const move = (direction: 1 | -1) => {
    const next = Math.min(5, Math.max(1, (value ?? 3) + direction));
    onChange(next);
    document.getElementById(`mood-option-${next}`)?.focus();
  };
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={`${styles.picker} ${size === "large" ? styles.large : ""}`}
      onKeyDown={(event) => {
        if (event.key === "ArrowRight" || event.key === "ArrowDown") {
          event.preventDefault();
          move(1);
        }
        if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
          event.preventDefault();
          move(-1);
        }
      }}
    >
      {MOOD_SCALE.map((mood) => (
        <button
          key={mood.value}
          id={`mood-option-${mood.value}`}
          type="button"
          role="radio"
          aria-checked={value === mood.value}
          tabIndex={value === mood.value || (value === null && mood.value === 3) ? 0 : -1}
          className={styles.option}
          onClick={() => onChange(mood.value)}
        >
          <span className={styles.emoji} aria-hidden="true">
            {mood.emoji}
          </span>
          {mood.label}
        </button>
      ))}
    </div>
  );
}
