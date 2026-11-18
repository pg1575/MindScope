import { Schema, model } from "mongoose";

/**
 * "My support plan": a private, self-help plan for tough moments, structured after
 * safety-planning interventions (Stanley & Brown): warning signs, things I can do,
 * people and places that help, people to ask, what matters to me. One per student.
 */
const contactSchema = new Schema(
  {
    name: { type: String, required: true, maxlength: 60 },
    phone: { type: String, default: "", maxlength: 20 },
  },
  { _id: false },
);

const planSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    warningSigns: { type: [String], default: [] },
    copingSteps: { type: [String], default: [] },
    distractions: { type: [String], default: [] },
    contacts: { type: [contactSchema], default: [] },
    reasons: { type: [String], default: [] },
  },
  { timestamps: true },
);

export const SupportPlan = model("SupportPlan", planSchema);
export type SupportPlanDocument = ReturnType<(typeof SupportPlan)["hydrate"]>;
