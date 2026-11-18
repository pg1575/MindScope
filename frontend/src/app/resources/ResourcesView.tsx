"use client";

import Link from "next/link";
import { useState } from "react";
import { useAuth } from "@/lib/auth";
import { HelplineList, HELPLINES_VERIFIED, InternationalHelpline } from "@/components/resources/Helplines";
import { StrategyCard } from "@/components/resources/StrategyCard";
import { TrackedLink } from "@/components/resources/TrackedLink";
import { ErrorState, Loading, MarginNote, PageHeader, Segmented } from "@/components/ui/Basics";
import { GUIDES } from "@/content/guides";
import { formatDate } from "@/lib/format";
import { useApi } from "@/lib/hooks";
import type { ResourcesResponse } from "@/lib/types";

export function ResourcesView() {
  const resources = useApi<ResourcesResponse>("/resources");
  const { status } = useAuth();
  const [category, setCategory] = useState("all");
  const data = resources.data;
  const strategies = data?.strategies.filter((s) => category === "all" || s.category === category) ?? [];

  return (
    <div className="page">
      <div className="pageGrid">
        <MarginNote>Helplines last checked {formatDate(HELPLINES_VERIFIED)}.</MarginNote>
        <PageHeader
          title="Help and resources"
          intro="People to talk to, strategies you can try on your own, and short guides about stress and well-being."
        />

        <section id="helplines" aria-labelledby="helplines-title">
          <h2 id="helplines-title">Need to talk to someone now?</h2>
          <p className="muted">These services are free. You don&apos;t need an account or a diagnosis to call.</p>
          <div className="notice notice-success" style={{ marginBottom: "var(--space-5)", display: "flex", flexWrap: "wrap", gap: "var(--space-3)", alignItems: "center", justifyContent: "space-between" }}>
            <span>
              <strong>Your support plan:</strong> your own warning signs, what helps and who to call, ready for tough moments.
            </span>
            <Link href={status === "authenticated" ? "/support-plan" : "/register"} className="btn btn-secondary btn-small">
              {status === "authenticated" ? "Open my support plan" : "Sign up to make one"}
            </Link>
          </div>
          <HelplineList />
          <div style={{ marginTop: "var(--space-4)" }}>
            <InternationalHelpline />
          </div>
        </section>

        <section id="campus" className="sheet" aria-labelledby="campus-title">
          <h2 id="campus-title">On campus</h2>
          <h3>{data?.campus.name ?? "Bennett University Wellness Centre"}</h3>
          <p>
            {data?.campus.description ??
              "On-campus medical and wellness support. Ask at the Wellness Centre, or your faculty mentor, about a counselling appointment."}
          </p>
          {data?.campus.showContact ? (
            <ul>
              {data.campus.phone ? (
                <li>
                  Phone:{" "}
                  <TrackedLink resourceId="campus-wellness" href={`tel:${data.campus.phone.replace(/[^\d+]/g, "")}`}>
                    {data.campus.phone}
                  </TrackedLink>
                </li>
              ) : null}
              {data.campus.email ? (
                <li>
                  Email: <a href={`mailto:${data.campus.email}`}>{data.campus.email}</a>
                </li>
              ) : null}
              {data.campus.location ? <li>Where: {data.campus.location}</li> : null}
            </ul>
          ) : null}
        </section>

        <MarginNote>Most take under ten minutes.</MarginNote>
        <section id="strategies" aria-labelledby="strategies-title">
          <h2 id="strategies-title">Coping strategies</h2>
          <p className="muted">Practical things to try on your own. The breathing and grounding exercises guide you step by step.</p>
          {resources.loading ? <Loading label="Loading strategies…" /> : null}
          {resources.error ? <ErrorState message={resources.error.message} onRetry={resources.reload} /> : null}
          {data ? (
            <>
              <div style={{ margin: "var(--space-3) 0 var(--space-5)" }}>
                <Segmented
                  label="Filter strategies"
                  options={[{ value: "all", label: "All" }, ...data.strategyCategories.map((c) => ({ value: c.id, label: c.label }))]}
                  value={category}
                  onChange={setCategory}
                />
              </div>
              <div className="grid-2">
                {strategies.map((strategy) => (
                  <StrategyCard key={strategy.id} strategy={strategy} />
                ))}
              </div>
            </>
          ) : null}
        </section>

        <section id="guides" aria-labelledby="guides-title">
          <h2 id="guides-title">Short guides</h2>
          <div className="stack">
            {GUIDES.map((guide) => (
              <details key={guide.id} className="sheet sheet-plain" id={`guide-${guide.id}`}>
                <summary>
                  {guide.title} <span className="muted small">({guide.minutes} min read)</span>
                </summary>
                {guide.paragraphs.map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
                {guide.bullets ? (
                  <ul>
                    {guide.bullets.map((bullet) => (
                      <li key={bullet}>{bullet}</li>
                    ))}
                  </ul>
                ) : null}
              </details>
            ))}
          </div>
        </section>

        {data?.links.length ? (
          <section id="links" aria-labelledby="links-title">
            <h2 id="links-title">Trusted information</h2>
            <ul>
              {data.links.map((link) => (
                <li key={link.id}>
                  <TrackedLink resourceId={link.id} href={link.url} external>
                    {link.title}
                  </TrackedLink>{" "}
                  <span className="muted">({link.source})</span>: {link.description}
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>
    </div>
  );
}
