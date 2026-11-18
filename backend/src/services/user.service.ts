import { AssessmentResult, MoodEntry, SavedStrategy, SupportPlan, User } from "../models";
import { getPlan } from "./supportPlan.service";
import { AppError } from "../utils/AppError";
import { hashPassword, toPublicUser, verifyPassword } from "./auth.service";
import { toMoodDTO } from "./mood.service";

async function requireUser(userId: string) {
  const user = await User.findById(userId);
  if (!user) throw AppError.unauthenticated("Your account no longer exists.");
  return user;
}

export async function getProfile(userId: string) {
  return toPublicUser(await requireUser(userId));
}

export async function updateProfile(userId: string, patch: { name?: string; aiPersonalisation?: boolean }) {
  const user = await requireUser(userId);
  if (patch.name !== undefined) user.name = patch.name;
  if (patch.aiPersonalisation !== undefined) user.set("preferences.aiPersonalisation", patch.aiPersonalisation);
  await user.save();
  return toPublicUser(user);
}

export async function changePassword(userId: string, currentPassword: string, newPassword: string) {
  if (!(await verifyPassword(userId, currentPassword))) {
    throw AppError.badRequest("Your current password is incorrect.", { currentPassword: "Incorrect password." });
  }
  await User.updateOne({ _id: userId }, { passwordHash: await hashPassword(newPassword) });
}

/** Everything MindScope stores about a student, as one JSON document (data portability). */
export async function exportData(userId: string) {
  const user = await requireUser(userId);
  const [results, moods, saved, supportPlan] = await Promise.all([
    AssessmentResult.find({ user: userId }).sort({ createdAt: 1 }),
    MoodEntry.find({ user: userId }).sort({ loggedAt: 1 }),
    SavedStrategy.find({ user: userId }).sort({ createdAt: 1 }),
    getPlan(userId),
  ]);
  return {
    exportedAt: new Date().toISOString(),
    note: "This file contains everything MindScope stores about you. Keep it somewhere private.",
    profile: toPublicUser(user),
    checkIns: results.map((r) => ({
      type: r.type,
      score: r.score,
      maxScore: r.maxScore,
      band: r.band.label,
      answers: r.answers,
      details: r.details,
      takenAt: (r.get("createdAt") as Date).toISOString(),
    })),
    moods: moods.map(toMoodDTO),
    savedStrategies: saved.map((s) => ({
      kind: s.kind,
      title: s.title,
      content: s.content,
      savedAt: (s.get("createdAt") as Date).toISOString(),
    })),
    supportPlan,
  };
}

/** Permanently removes the account and every personal record linked to it. */
export async function deleteAccount(userId: string, password: string) {
  if (!(await verifyPassword(userId, password))) {
    throw AppError.badRequest("That password is incorrect.", { password: "Incorrect password." });
  }
  await Promise.all([
    AssessmentResult.deleteMany({ user: userId }),
    MoodEntry.deleteMany({ user: userId }),
    SavedStrategy.deleteMany({ user: userId }),
    SupportPlan.deleteMany({ user: userId }),
  ]);
  await User.deleteOne({ _id: userId });
}
