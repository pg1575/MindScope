import type { ReactNode } from "react";
import styles from "./charts.module.css";

/**
 * Every chart is a <figure> with a title, what it shows, how to read it, a caveat,
 * and the underlying numbers as a table (accessible alternative to the canvas).
 */
export function ChartFrame({
  id,
  title,
  description,
  howToRead,
  caveat,
  height = 320,
  table,
  level = 2,
  children,
}: {
  id: string;
  title: string;
  description?: ReactNode;
  howToRead?: ReactNode;
  caveat?: ReactNode;
  height?: number | "auto";
  table?: ReactNode;
  level?: 2 | 3;
  children: ReactNode;
}) {
  const Heading = level === 2 ? "h2" : "h3";
  return (
    <figure className={styles.figure} aria-labelledby={`${id}-title`} id={id}>
      <figcaption>
        <Heading id={`${id}-title`}>{title}</Heading>
        {description ? <p>{description}</p> : null}
      </figcaption>
      <div className={styles.canvas} style={{ height: height === "auto" ? undefined : height }}>
        {children}
      </div>
      {howToRead || caveat ? (
        <div className={styles.notes}>
          {howToRead ? (
            <p>
              <strong>How to read it:</strong> {howToRead}
            </p>
          ) : null}
          {caveat ? (
            <p>
              <strong>Keep in mind:</strong> {caveat}
            </p>
          ) : null}
        </div>
      ) : null}
      {table ? (
        <details style={{ marginTop: "var(--space-4)" }}>
          <summary>Show the numbers</summary>
          {table}
        </details>
      ) : null}
    </figure>
  );
}

export function DataTable({ head, rows, numeric = [], label = "Data table" }: { head: string[]; rows: (string | number)[][]; numeric?: number[]; label?: string }) {
  return (
    <div className="table-wrap" tabIndex={0} role="region" aria-label={label}>
      <table className="table">
        <thead>
          <tr>
            {head.map((cell, index) => (
              <th key={cell} scope="col" className={numeric.includes(index) ? "num" : undefined}>
                {cell}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, r) => (
            <tr key={r}>
              {row.map((cell, index) =>
                index === 0 ? (
                  <th key={index} scope="row">
                    {cell}
                  </th>
                ) : (
                  <td key={index} className={numeric.includes(index) ? "num" : undefined}>
                    {cell}
                  </td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Simple, accessible horizontal bars drawn with CSS (used for 0–100 strain values). */
export function CssBars({ rows, max = 100, suffix = "" }: { rows: { label: string; value: number; color?: string }[]; max?: number; suffix?: string }) {
  return (
    <div className={styles.bars}>
      {rows.map((row) => (
        <div className={styles.barRow} key={row.label}>
          <span>{row.label}</span>
          <div className={styles.barTrack} role="img" aria-label={`${row.label}: ${row.value}${suffix}`}>
            <div className={styles.barFill} style={{ width: `${Math.max(2, (row.value / max) * 100)}%`, background: row.color }} />
          </div>
          <span className={styles.barValue}>
            {row.value}
            {suffix}
          </span>
        </div>
      ))}
    </div>
  );
}
