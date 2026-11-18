import { Types } from "mongoose";
import { MOOD_NOTE_MAX, MOOD_SCALE, MOOD_TAGS } from "../content/mood";
import { MoodEntry, MoodEntryDocument } from "../models";
import { AppError } from "../utils/AppError";
import { daysAgo } from "../utils/dates";
import { METRIC_KEYS, track } from "./metrics.service";

export function moodOptions() {
  return { scale: MOOD_SCALE, tags: MOOD_TAGS, noteMax: MOOD_NOTE_MAX };
}

export function toMoodDTO(entry: MoodEntryDocument) {
  return {
    id: entry.id as string,
    mood: entry.mood,
    tags: entry.tags,
    note: entry.note ?? "",
    loggedAt: entry.loggedAt.toISOString(),
  };
}

export type MoodDTO = ReturnType<typeof toMoodDTO>;

export interface MoodInput {
  mood: number;
  tags: string[];
  note: string;
  loggedAt?: Date;
}

export async function createMood(userId: string, input: MoodInput): Promise<MoodDTO> {
  const entry = await MoodEntry.create({
    user: new Types.ObjectId(userId),
    mood: input.mood,
    tags: input.tags,
    note: input.note,
    loggedAt: input.loggedAt ?? new Date(),
  });
  track(METRIC_KEYS.moodLogged);
  return toMoodDTO(entry);
}

export async function listMoods(userId: string, options: { days: number; limit: number }): Promise<MoodDTO[]> {
  const entries = await MoodEntry.find({ user: userId, loggedAt: { $gte: daysAgo(options.days) } })
    .sort({ loggedAt: -1 })
    .limit(options.limit);
  return entries.map(toMoodDTO);
}

export async function updateMood(userId: string, id: string, patch: Partial<MoodInput>): Promise<MoodDTO> {
  const entry = await MoodEntry.findOne({ _id: id, user: userId });
  if (!entry) throw AppError.notFound("We couldn't find that mood entry.");
  if (patch.mood !== undefined) entry.mood = patch.mood;
  if (patch.tags !== undefined) entry.tags = patch.tags;
  if (patch.note !== undefined) entry.note = patch.note;
  if (patch.loggedAt !== undefined) entry.loggedAt = patch.loggedAt;
  await entry.save();
  return toMoodDTO(entry);
}

export async function deleteMood(userId: string, id: string): Promise<void> {
  const { deletedCount } = await MoodEntry.deleteOne({ _id: id, user: userId });
  if (!deletedCount) throw AppError.notFound("We couldn't find that mood entry.");
}
