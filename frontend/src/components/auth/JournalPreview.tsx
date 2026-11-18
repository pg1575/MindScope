import { Sparkline } from "../charts/Gauges";
import { MoodFace } from "../mood/MoodFace";
import styles from "./auth.module.css";

const ENTRIES = [
  { day: "Mon", mood: 2, note: "Viva tomorrow. Nervous." },
  { day: "Tue", mood: 3, note: "Made a revision plan." },
  { day: "Thu", mood: 4, note: "Viva went fine!" },
  { day: "Sat", mood: 5, note: "Movie with the hostel gang." },
];

/** Decorative sample journal page for the sign-in screens (hidden from screen readers). */
export function JournalPreview() {
  return (
    <div className={`sheet sheet-ruled ${styles.preview}`} aria-hidden="true">
      <p className={styles.previewTitle}>Week 7</p>
      {ENTRIES.map((entry) => (
        <div key={entry.day} className={styles.row}>
          <span className={styles.day}>{entry.day}</span>
          <MoodFace value={entry.mood} size={34} animate={false} />
          <span className={styles.note}>{entry.note}</span>
        </div>
      ))}
      <div className={styles.trend}>
        <Sparkline values={[2, 2.6, 3, 3.4, 4, 4.4, 5]} max={5} width={200} height={42} />
        <span>a better week than last</span>
      </div>
    </div>
  );
}
