import type { Band, Tone } from "@/lib/types";
import styles from "./checkins.module.css";

const TONE_TINT: Record<Tone, string> = {
  positive: "var(--positive-tint)",
  neutral: "var(--neutral-tint)",
  attention: "var(--attention-tint)",
  support: "var(--support-tint)",
};

/** A horizontal scale split into the check-in's bands, with a marker at the score. */
export function ScoreScale({ bands, score, max }: { bands: Band[]; score: number; max: number }) {
  const span = (band: Band) => ((band.max - band.min + 1) / (max + 1)) * 100;
  return (
    <div className={styles.scale}>
      <div className={styles.track} role="img" aria-label={`Score ${score} out of ${max}`}>
        {bands.map((band) => (
          <div key={band.key} className={styles.segment} style={{ width: `${span(band)}%`, background: TONE_TINT[band.tone] }} />
        ))}
        <div className={styles.marker} style={{ left: `${(score / max) * 100}%` }} />
      </div>
      <div className={styles.segmentLabels} aria-hidden="true">
        {bands.map((band) => (
          <span key={band.key} style={{ width: `${span(band)}%` }}>
            {band.label.replace(/ (well-being|perceived stress|strain)$/i, "")} ({band.min}–{band.max})
          </span>
        ))}
      </div>
    </div>
  );
}

export function BigScore({ score, max }: { score: number; max: number }) {
  return (
    <div>
      <span className={styles.bigScore}>{score}</span>
      <span className={styles.outOf}> / {max}</span>
    </div>
  );
}
