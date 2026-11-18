import type { Metadata } from "next";
import type { Insights } from "@/lib/types";
import { InsightsView } from "./InsightsView";

export const metadata: Metadata = {
  title: "Student well-being insights",
  description: "Patterns in a public dataset of 1,100 student survey responses about stress.",
};

/**
 * The insights are public and change only when the pipeline is re-run, so the page fetches
 * them on the server: the first HTML already contains the findings (fast first paint, good
 * for SEO). If the API is unreachable, the client view fetches them itself.
 */
async function loadInsights(): Promise<Insights | null> {
  try {
    const backend = (process.env.BACKEND_URL ?? "http://localhost:4000").replace(/\/$/, "");
    const response = await fetch(`${backend}/api/insights`, { next: { revalidate: 300 } });
    return response.ok ? ((await response.json()) as Insights) : null;
  } catch {
    return null;
  }
}

export default async function InsightsPage() {
  return <InsightsView initial={await loadInsights()} />;
}
