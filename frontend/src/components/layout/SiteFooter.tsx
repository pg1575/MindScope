import Link from "next/link";
import styles from "./layout.module.css";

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
          <p>
            A capstone project by Geetesh Dalal, Prakarsh Goel and Mehul Kataria (Group G417), supervised by Dr. Nisha Ahuja,
            Bennett University.
          </p>
          <p>Built for SDG 3 (good health and well-being) and SDG 4 (quality education).</p>
        </div>
      </div>
    </footer>
  );
}
