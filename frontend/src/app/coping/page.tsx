import type { Metadata } from "next";
import { CopingView } from "./CopingView";

export const metadata: Metadata = { title: "Coping assistant" };

export default function CopingPage() {
  return <CopingView />;
}
