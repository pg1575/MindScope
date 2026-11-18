import Link from "next/link";
import data from "@/content/helplines.json";
import type { Helpline } from "@/lib/types";
import { Icon } from "../ui/Icon";
import styles from "./resources.module.css";
import { TrackedLink } from "./TrackedLink";

const HELPLINES = data.helplines as Helpline[];

/**
 * Helplines come from a JSON file bundled into the frontend, so they render even
 * if the API is down. Keep it identical to backend/src/content/helplines.json
 * (a backend test checks this).
 */
export function HelplineList() {
  return (
    <div className={styles.helplines}>
      {HELPLINES.map((line) => (
        <div key={line.id} className={`${styles.helpline} ${line.primary ? styles.helplinePrimary : ""}`}>
          <h3>{line.name}</h3>
          <div className={styles.org}>{line.organisation}</div>
          <TrackedLink resourceId={line.id} href={`tel:${line.phone.replace(/[^\d+]/g, "")}`} className={styles.phone}>
            <Icon name="phone" size={22} />
            {line.phone}
          </TrackedLink>
          {line.altPhone ? (
            <p>
              Also: <a href={`tel:${line.altPhone.replace(/[^\d+]/g, "")}`}>{line.altPhone}</a>
            </p>
          ) : null}
          <p>
            <strong>{line.hours}.</strong> {line.description}
          </p>
          {line.email ? (
            <p>
              Email: <a href={`mailto:${line.email}`}>{line.email}</a>
            </p>
          ) : null}
          {line.website ? (
            <p>
              <TrackedLink resourceId={line.id} href={line.website} external>
                Website
              </TrackedLink>
            </p>
          ) : null}
        </div>
      ))}
    </div>
  );
}

export function InternationalHelpline() {
  return (
    <p className="small">
      {data.international.description}{" "}
      <TrackedLink resourceId="find-a-helpline" href={data.international.website} external>
        {data.international.name}
      </TrackedLink>
    </p>
  );
}

export const HELPLINES_VERIFIED = data.lastVerified;

/** Compact support box shown on results and recommendations when talking to someone would help. */
export function SupportCallout({ title = "Talking to someone can help" }: { title?: string }) {
  return (
    <div className={`notice notice-support ${styles.callout}`}>
      <h3>{title}</h3>
      <p style={{ margin: 0 }}>
        A counsellor, a doctor or someone you trust can help you make sense of how you&apos;re feeling. You don&apos;t need to
        be in crisis to reach out.
      </p>
      <div className={styles.calloutContacts}>
        <TrackedLink resourceId="tele-manas" href="tel:14416" className="btn btn-primary btn-small">
          <Icon name="phone" size={16} /> Tele-MANAS 14416
        </TrackedLink>
        <Link href="/resources#campus" className="btn btn-secondary btn-small">
          Campus wellness centre
        </Link>
        <Link href="/resources#helplines" className="btn btn-ghost btn-small">
          All support options
        </Link>
      </div>
    </div>
  );
}
