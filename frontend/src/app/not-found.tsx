import Link from "next/link";

export default function NotFound() {
  return (
    <div className="page">
      <div className="pageGrid">
        <p className="marginNote">This page isn&apos;t in the notebook.</p>
        <section>
          <h1>We couldn&apos;t find that page</h1>
          <p className="muted">The link may be old, or the page may have moved.</p>
          <div className="btn-row">
            <Link href="/" className="btn btn-primary">
              Go to the home page
            </Link>
            <Link href="/resources#helplines" className="btn btn-secondary">
              Get help now
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
