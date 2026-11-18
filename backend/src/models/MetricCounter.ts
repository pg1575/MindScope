import { Schema, model } from "mongoose";

/**
 * Anonymous, aggregate usage counters for the SDG "measurable impact" metrics
 * (assessments completed, support-resource visits). No user ids are stored.
 */
const counterSchema = new Schema({
  key: { type: String, required: true },
  period: { type: String, required: true }, // YYYY-MM
  count: { type: Number, required: true, default: 0 },
});

counterSchema.index({ key: 1, period: 1 }, { unique: true });

export const MetricCounter = model("MetricCounter", counterSchema);
