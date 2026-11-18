import type { Metadata } from "next";
import { InsightsView } from "./InsightsView";

export const metadata: Metadata = {
  title: "Student well-being insights",
  description: "Patterns in a public dataset of 1,100 student survey responses about stress.",
};

export default function InsightsPage() {
  return <InsightsView />;
}
