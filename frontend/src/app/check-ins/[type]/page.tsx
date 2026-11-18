import type { Metadata } from "next";
import { TakeCheckInView } from "./TakeCheckInView";

export const metadata: Metadata = { title: "Check-in" };

export default async function TakeCheckInPage({ params }: { params: Promise<{ type: string }> }) {
  const { type } = await params;
  return <TakeCheckInView type={type} />;
}
