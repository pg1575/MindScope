/**
 * Data Processing Service (architecture diagram, Figure 4.1).
 *
 * The Python pipeline writes data-science/output/insights.json. This service
 * validates that file, stores it in MongoDB's `insightsnapshots` collection
 * (the "Analytics Data" box), serves it to the Insights page, and exposes small
 * lookups (e.g. a factor's correlation) to the recommendation logic.
 */
import { spawn } from "node:child_process";
import fs from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import { env } from "../config/env";
import { InsightSnapshot } from "../models";
import { AppError } from "../utils/AppError";
import { logger } from "../utils/logger";

export const INSIGHTS_KEY = "student-stress-dataset";
export const SUPPORTED_SCHEMA_VERSION = 1;

// Only the fields the app relies on are checked; extra fields pass through untouched.
const InsightsSchema = z
  .object({
    schemaVersion: z.literal(SUPPORTED_SCHEMA_VERSION),
    meta: z.looseObject({
      datasetName: z.string(),
      sha256: z.string().length(64),
      rows: z.number().int().positive(),
      generatedAt: z.string(),
    }),
    variables: z.array(
      z.looseObject({ name: z.string(), label: z.string(), category: z.string(), rWithStress: z.number() }),
    ),
    stressLevels: z.array(z.looseObject({ level: z.number(), count: z.number(), percent: z.number() })).length(3),
    correlations: z.looseObject({
      withStress: z.array(z.looseObject({ variable: z.string(), r: z.number() })).min(1),
      keyVariables: z.array(z.string()),
      keyMatrix: z.array(z.array(z.number())),
      allVariables: z.array(z.string()),
      fullMatrix: z.array(z.array(z.number())),
    }),
    meansByLevel: z.array(z.looseObject({ variable: z.string(), means: z.array(z.number()).length(3) })),
    categorySummary: z.array(z.looseObject({ category: z.string(), meanAbsR: z.number() })),
    explorer: z.record(z.string(), z.looseObject({ values: z.array(z.number()), counts: z.array(z.number()) })),
    findings: z.array(z.looseObject({ id: z.string(), title: z.string(), body: z.string() })),
    limitations: z.array(z.string()),
  })
  .loose();

export type Insights = z.infer<typeof InsightsSchema>;

let cache: Insights | null = null;

export function clearInsightsCache(): void {
  cache = null;
}

export async function readInsightsFile(filePath: string = env.insightsPath): Promise<Insights> {
  let raw: string;
  try {
    raw = await fs.readFile(filePath, "utf8");
  } catch {
    throw new Error(`Insights file not found at ${filePath}. Run the data pipeline first (see README).`);
  }
  const parsed = InsightsSchema.safeParse(JSON.parse(raw));
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    throw new Error(`insights.json is not in the expected format (${issue?.path.join(".")}: ${issue?.message}).`);
  }
  return parsed.data;
}

export async function importInsights(filePath: string = env.insightsPath) {
  const data = await readInsightsFile(filePath);
  await InsightSnapshot.findOneAndUpdate(
    { key: INSIGHTS_KEY },
    {
      key: INSIGHTS_KEY,
      schemaVersion: data.schemaVersion,
      datasetSha256: data.meta.sha256,
      generatedAt: new Date(data.meta.generatedAt),
      importedAt: new Date(),
      data,
    },
    { upsert: true, new: true },
  );
  cache = data;
  return { rows: data.meta.rows, generatedAt: data.meta.generatedAt, sha256: data.meta.sha256 };
}

/** Called on server start: import the pipeline output if the database doesn't have it yet. */
export async function ensureInsightsLoaded(): Promise<void> {
  const existing = await InsightSnapshot.exists({ key: INSIGHTS_KEY });
  if (existing) return;
  try {
    const result = await importInsights();
    logger.info(`Imported dataset insights (${result.rows} records) from ${env.insightsPath}`);
  } catch (error) {
    logger.warn(`Dataset insights not loaded: ${(error as Error).message}`);
  }
}

export async function getInsights(): Promise<Insights> {
  if (cache) return cache;
  const snapshot = await InsightSnapshot.findOne({ key: INSIGHTS_KEY }).lean();
  if (!snapshot) {
    throw new AppError(
      503,
      "INSIGHTS_UNAVAILABLE",
      "Dataset insights haven't been generated yet. Run the data pipeline and import it (see README).",
    );
  }
  cache = snapshot.data as Insights;
  return cache;
}

export async function insightsStatus(): Promise<"loaded" | "missing"> {
  return (await InsightSnapshot.exists({ key: INSIGHTS_KEY })) ? "loaded" : "missing";
}

export interface DatasetAssociation {
  variable: string;
  label: string;
  r: number;
  statement: string;
}

/**
 * A plain-language sentence about how one dataset variable relates to stress level.
 * Always phrased as describing the dataset, never the student.
 */
export async function getAssociation(variable: string): Promise<DatasetAssociation | null> {
  let insights: Insights;
  try {
    insights = await getInsights();
  } catch {
    return null;
  }
  const entry = insights.variables.find((v) => v.name === variable);
  if (!entry) return null;
  const r = entry.rWithStress;
  const rText = r.toFixed(2).replace("-", "−");
  const label = String(entry.label).toLowerCase();
  const statement =
    r < 0
      ? `In the public dataset of ${insights.meta.rows.toLocaleString("en-IN")} student survey responses, higher ${label} went together with lower stress levels (r = ${rText}).`
      : `In the public dataset of ${insights.meta.rows.toLocaleString("en-IN")} student survey responses, higher ${label} went together with higher stress levels (r = ${rText}).`;
  return { variable, label: entry.label, r, statement };
}

/** Runs the Python pipeline, then imports its output ("triggers analytics pipeline" in Figure 4.1). */
export async function runPipelineAndImport(): Promise<ReturnType<typeof importInsights>> {
  const dataScienceDir = path.resolve(__dirname, "../../../data-science");
  await new Promise<void>((resolve, reject) => {
    const child = spawn(env.pythonBin, ["pipeline.py"], { cwd: dataScienceDir, stdio: "inherit" });
    child.on("error", (error) =>
      reject(new Error(`Could not start "${env.pythonBin}": ${error.message}. Set PYTHON_BIN in backend/.env.`)),
    );
    child.on("exit", (code) => (code === 0 ? resolve() : reject(new Error(`Pipeline exited with code ${code}`))));
  });
  return importInsights();
}
