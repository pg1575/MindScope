import { Schema, model } from "mongoose";

/** In-app usability feedback. Stored without a user id so responses stay anonymous. */
const feedbackSchema = new Schema(
  {
    usefulness: { type: Number, required: true, min: 1, max: 5 },
    easeOfUse: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, default: "", maxlength: 1000 },
    page: { type: String, default: "", maxlength: 60 },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

export const Feedback = model("Feedback", feedbackSchema);
