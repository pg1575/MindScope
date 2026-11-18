"use client";

import Link from "next/link";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="page">
      <section className="notice notice-error" role="alert">
        <h1 style={{ fontSize: "var(--step-2)" }}>Something went wrong on this page</h1>
        <p>Try again. If it keeps happening, reload the page or come back later.</p>
        <div className="btn-row">
          <button type="button" className="btn btn-primary" onClick={reset}>
            Try again
          </button>
          <Link href="/resources#helplines" className="btn btn-secondary">
            Get help now
          </Link>
        </div>
      </section>
    </div>
  );
}
