import type { Metadata } from "next";
import { ResourcesView } from "./ResourcesView";

export const metadata: Metadata = {
  title: "Help and resources",
  description: "Helplines, coping strategies and short guides for students.",
};

export default function ResourcesPage() {
  return <ResourcesView />;
}
