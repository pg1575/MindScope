import { Schema, model } from "mongoose";

/**
 * "Analytics Data" in the architecture diagram: aggregate findings imported from
 * data-science/output/insights.json. Stored apart from every personal collection (gap G3).
 */
const snapshotSchema = new Schema(
  {
    key: { type: String, required: true, unique: true },
    schemaVersion: { type: Number, required: true },
    datasetSha256: { type: String, required: true },
    generatedAt: { type: Date, required: true },
    importedAt: { type: Date, required: true },
    data: { type: Schema.Types.Mixed, required: true },
  },
  { minimize: false },
);

export const InsightSnapshot = model("InsightSnapshot", snapshotSchema);
