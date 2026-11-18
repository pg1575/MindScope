import { Schema, model } from "mongoose";

export const ASSESSMENT_TYPES = ["who5", "pss10", "factors"] as const;
export type AssessmentType = (typeof ASSESSMENT_TYPES)[number];

const bandSchema = new Schema(
  {
    key: { type: String, required: true },
    label: { type: String, required: true },
    tone: { type: String, enum: ["positive", "neutral", "attention", "support"] as const, required: true },
  },
  { _id: false },
);

const resultSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    type: { type: String, enum: ASSESSMENT_TYPES, required: true },
    answers: { type: [Number], required: true },
    score: { type: Number, required: true },
    maxScore: { type: Number, required: true },
    band: { type: bandSchema, required: true },
    // Scale-specific extras (e.g. WHO-5 raw score, factor-level strain)
    details: { type: Schema.Types.Mixed, default: {} },
    definitionVersion: { type: Number, default: 1 },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

resultSchema.index({ user: 1, type: 1, createdAt: -1 });

export const AssessmentResult = model("AssessmentResult", resultSchema);
export type AssessmentResultDocument = ReturnType<(typeof AssessmentResult)["hydrate"]>;
