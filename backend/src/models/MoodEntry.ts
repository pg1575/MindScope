import { Schema, model } from "mongoose";

const moodSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    mood: { type: Number, required: true, min: 1, max: 5 },
    tags: { type: [String], default: [] },
    // Private journal note: never sent to Gemini, never included in analytics.
    note: { type: String, default: "", maxlength: 500 },
    loggedAt: { type: Date, required: true, default: () => new Date() },
  },
  { timestamps: true },
);

moodSchema.index({ user: 1, loggedAt: -1 });

export const MoodEntry = model("MoodEntry", moodSchema);
export type MoodEntryDocument = ReturnType<(typeof MoodEntry)["hydrate"]>;
