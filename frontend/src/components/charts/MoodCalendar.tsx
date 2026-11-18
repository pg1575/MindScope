"use client";

import { useState } from "react";
import type { DayAverage } from "@/lib/moodData";
import { localKey, parseKey } from "@/lib/moodData";
import { moodColor } from "../mood/MoodFace";
import { moodLabel } from "../mood/MoodPicker";
import styles from "./charts.module.css";

/** GitHub-style grid of daily average moods (Monday-first columns, one per week). */
export function MoodCalendar({ days }: { days: DayAverage[] }) {
  const [hover, setHover] = useState<{ day: DayAverage; x: number; y: number } | null>(null);
  if (!days.length) return null;

  const offset = (parseKey(days[0].date).getDay() + 6) % 7; // Monday = 0
  const cells: (DayAverage | null)[] = [...Array(offset).fill(null), ...days];
  const columns = Math.ceil(cells.length / 7);
  const today = localKey(new Date());
  const logged = days.filter((d) => d.average !== null);
  const average = logged.length ? logged.reduce((sum, d) => sum + (d.average ?? 0), 0) / logged.length : null;

  const months: { column: number; label: string }[] = [];
  for (let c = 0; c < columns; c += 1) {
    const first = cells.slice(c * 7, c * 7 + 7).find((cell): cell is DayAverage => Boolean(cell));
    if (!first) continue;
    const label = new Intl.DateTimeFormat("en-IN", { month: "short" }).format(parseKey(first.date));
    if (!months.length || months[months.length - 1].label !== label) months.push({ column: c, label });
  }

  return (
    <div className={styles.calendar} tabIndex={0} role="region" aria-label="Mood calendar, last 12 weeks">
      <p className="visually-hidden">
        Mood calendar: moods logged on {logged.length} of the last {days.length} days
        {average ? `, averaging ${average.toFixed(1)} out of 5` : ""}.
      </p>
      <div aria-hidden="true">
        <div className={styles.calMonths} style={{ gridTemplateColumns: `repeat(${columns}, var(--cal-cell))` }}>
          {months.map((m) => (
            <span key={`${m.label}-${m.column}`} style={{ gridColumn: m.column + 1 }}>
              {m.label}
            </span>
          ))}
        </div>
        <div className={styles.calBody}>
          <div className={styles.calWeekdays}>
            <span>Mon</span>
            <span />
            <span>Wed</span>
            <span />
            <span>Fri</span>
            <span />
            <span />
          </div>
          <div
            className={styles.calGrid}
            style={{ gridTemplateColumns: `repeat(${columns}, var(--cal-cell))` }}
            onMouseLeave={() => setHover(null)}
          >
            {cells.map((cell, i) =>
              cell ? (
                <span
                  key={cell.date}
                  className={styles.calCell}
                  data-empty={cell.average === null}
                  data-today={cell.date === today}
                  style={cell.average !== null ? { background: moodColor(cell.average) } : undefined}
                  onMouseEnter={(event) =>
                    setHover({
                      day: cell,
                      x: event.currentTarget.offsetLeft + event.currentTarget.offsetWidth / 2,
                      y: event.currentTarget.offsetTop,
                    })
                  }
                />
              ) : (
                <span key={`pad-${i}`} />
              ),
            )}
            {hover ? (
              <span className={styles.calTip} style={{ left: hover.x, top: hover.y }}>
                {new Intl.DateTimeFormat("en-IN", { weekday: "short", day: "numeric", month: "short" }).format(parseKey(hover.day.date))}
                {": "}
                {hover.day.average === null
                  ? "nothing logged"
                  : `${moodLabel(hover.day.average)} (${hover.day.average.toFixed(1)}), ${hover.day.count} ${hover.day.count === 1 ? "entry" : "entries"}`}
              </span>
            ) : null}
          </div>
        </div>
        <div className={styles.calLegend}>
          <span>Lower</span>
          {[1, 2, 3, 4, 5].map((v) => (
            <i key={v} style={{ background: moodColor(v) }} />
          ))}
          <span>Higher</span>
          <i className={styles.calLegendEmpty} />
          <span>Nothing logged</span>
        </div>
      </div>
    </div>
  );
}
