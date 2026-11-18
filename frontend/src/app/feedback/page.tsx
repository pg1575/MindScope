import type { Metadata } from "next";
import { FeedbackView } from "./FeedbackView";

export const metadata: Metadata = { title: "Give feedback" };

export default function FeedbackPage() {
  return <FeedbackView />;
}
