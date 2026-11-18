import type { Metadata } from "next";
import { CheckInsView } from "./CheckInsView";

export const metadata: Metadata = { title: "Check-ins" };

export default function CheckInsPage() {
  return <CheckInsView />;
}
