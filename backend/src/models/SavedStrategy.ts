import { Schema, model } from "mongoose";

const savedSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    kind: { type: String, enum: ["library", "assistant"], required: true },
    strategyId: { type: String }, // library strategies only
    title: { type: String, required: true, maxlength: 120 },
    content: { type: String, required: true, maxlength: 4000 },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

savedSchema.index({ user: 1, createdAt: -1 });
// A library strategy can be saved once per user.
savedSchema.index(
  { user: 1, strategyId: 1 },
  { unique: true, partialFilterExpression: { kind: "library" } },
);

export const SavedStrategy = model("SavedStrategy", savedSchema);
