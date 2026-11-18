import { SupportPlan, SupportPlanDocument } from "../models";
import { METRIC_KEYS, track } from "./metrics.service";

export interface SupportPlanInput {
  warningSigns: string[];
  copingSteps: string[];
  distractions: string[];
  contacts: { name: string; phone: string }[];
  reasons: string[];
}

export function emptyPlan() {
  return { warningSigns: [], copingSteps: [], distractions: [], contacts: [], reasons: [], updatedAt: null as string | null };
}

function toDTO(doc: SupportPlanDocument) {
  return {
    warningSigns: doc.warningSigns,
    copingSteps: doc.copingSteps,
    distractions: doc.distractions,
    contacts: doc.contacts.map((c) => ({ name: c.name, phone: c.phone ?? "" })),
    reasons: doc.reasons,
    updatedAt: (doc.get("updatedAt") as Date).toISOString(),
  };
}

export async function getPlan(userId: string) {
  const doc = await SupportPlan.findOne({ user: userId });
  return doc ? toDTO(doc) : emptyPlan();
}

export async function hasPlan(userId: string): Promise<boolean> {
  const doc = await SupportPlan.findOne({ user: userId }).select("warningSigns copingSteps distractions contacts reasons");
  if (!doc) return false;
  return [doc.warningSigns, doc.copingSteps, doc.distractions, doc.contacts, doc.reasons].some((list) => list.length > 0);
}

export async function savePlan(userId: string, input: SupportPlanInput) {
  const doc = await SupportPlan.findOneAndUpdate(
    { user: userId },
    { ...input, user: userId },
    { upsert: true, returnDocument: "after", runValidators: true, setDefaultsOnInsert: true },
  );
  track(METRIC_KEYS.supportPlanSaved);
  return toDTO(doc!);
}
