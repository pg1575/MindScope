import Link from "next/link";
import styles from "./layout.module.css";

const TEAM = [
  { first: "Geetesh", full: "Geetesh Dalal", initial: "G", tone: styles.ink },
  { first: "Prakarsh", full: "Prakarsh Goel", initial: "P", tone: styles.sun },
  { first: "Mehul", full: "Mehul Kataria", initial: "M", tone: styles.sky },
];

export function SiteFooter() {
  return (
    <footer className={styles.footer}>
      <div className={styles.footerInner}>
        <div>
          <p>
            <strong>MindScope supports awareness and self-reflection.</strong> It doesn&apos;t diagnose or treat any condition and
            isn&apos;t an emergency service.
          </p>
          <p>
            In immediate danger, call <a href="tel:112">112</a>. To talk to a trained counsellor any time, call Tele-MANAS on{" "}
            <a href="tel:14416">14416</a> (free, 24×7). <Link href="/resources#helplines">More support options</Link>
          </p>
        </div>
        <div>
          <p>A Bennett University capstone project (Group G417), supervised by Dr. Nisha Ahuja.</p>
          <p>Built for SDG 3 (good health and well-being) and SDG 4 (quality education).</p>
        </div>

        <div className={styles.signature}>
          <span className={styles.avatars} aria-hidden="true">
            {TEAM.map((member) => (
              <span key={member.first} className={`${styles.avatarChip} ${member.tone}`}>
                {member.initial}
              </span>
            ))}
          </span>
          <p className={styles.madeBy}>
            Made with care by <strong>Geetesh</strong>, <strong>Prakarsh</strong> &amp; <strong>Mehul</strong>
          </p>
          <p className={styles.fullNames}>{TEAM.map((member) => member.full).join(", ").replace(/, ([^,]*)$/, " and $1")}</p>
        </div>
      </div>
    </footer>
  );
}
