import type { Metadata } from "next";
import { SupportPlanView } from "./SupportPlanView";

export const metadata: Metadata = { title: "My support plan" };

export default function SupportPlanPage() {
  return <SupportPlanView />;
}
