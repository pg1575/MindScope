import { Feedback } from "../models";
import { METRIC_KEYS, track } from "./metrics.service";

export async function submitFeedback(input: { usefulness: number; easeOfUse: number; comment: string; page: string }) {
  await Feedback.create(input);
  track(METRIC_KEYS.feedbackSubmitted);
}

export async function feedbackSummary() {
  const [stats] = await Feedback.aggregate<{ count: number; usefulness: number; easeOfUse: number }>([
    { $group: { _id: null, count: { $sum: 1 }, usefulness: { $avg: "$usefulness" }, easeOfUse: { $avg: "$easeOfUse" } } },
  ]);
  const recentComments = await Feedback.find({ comment: { $ne: "" } }).sort({ createdAt: -1 }).limit(10).lean();
  return {
    count: stats?.count ?? 0,
    averageUsefulness: stats ? Math.round(stats.usefulness * 100) / 100 : null,
    averageEaseOfUse: stats ? Math.round(stats.easeOfUse * 100) / 100 : null,
    recentComments: recentComments.map((f) => ({ comment: f.comment, page: f.page, at: f.createdAt })),
  };
}
