import "./helpers/env";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, before, beforeEach, describe, it } from "node:test";
import request from "supertest";
import { env } from "../src/config/env";
import { clearInsightsCache, getAssociation, importInsights, readInsightsFile } from "../src/services/insights.service";
import { clearDb, startDb, stopDb } from "./helpers/db";
import { makeApp } from "./helpers/api";

const app = makeApp();

describe("Dataset insights (FR-4, Data Processing Service)", () => {
  before(startDb);
  after(stopDb);
  beforeEach(async () => {
    await clearDb();
    clearInsightsCache();
  });

  it("returns 503 with guidance before the pipeline output is imported", async () => {
    const res = await request(app).get("/api/insights");
    assert.equal(res.status, 503);
    assert.match(res.body.error.message, /pipeline/);
  });

  it("imports the pipeline output and serves it publicly", async () => {
    const summary = await importInsights();
    assert.equal(summary.rows, 1100);
    const res = await request(app).get("/api/insights");
    assert.equal(res.status, 200);
    assert.equal(res.body.meta.rows, 1100);
    assert.equal(res.body.stressLevels.length, 3);
    assert.equal(res.body.correlations.keyVariables.length, 7);
    assert.ok(res.body.findings.length >= 5);
    assert.ok(res.body.limitations.length >= 4);
  });

  it("serves exactly the numbers in insights.json (no transformation on the way)", async () => {
    await importInsights();
    const file = JSON.parse(fs.readFileSync(env.insightsPath, "utf8"));
    const res = await request(app).get("/api/insights");
    assert.deepEqual(res.body.correlations.withStress, file.correlations.withStress);
    assert.deepEqual(res.body.stressLevels, file.stressLevels);
  });

  it("rejects a malformed insights file instead of serving bad data", async () => {
    const tmp = path.join(os.tmpdir(), `bad-insights-${Date.now()}.json`);
    fs.writeFileSync(tmp, JSON.stringify({ schemaVersion: 1, meta: { rows: 5 } }));
    await assert.rejects(readInsightsFile(tmp), /not in the expected format/);
    await assert.rejects(readInsightsFile(path.join(os.tmpdir(), "missing.json")), /not found/);
  });

  it("phrases factor associations as dataset patterns, never about the student", async () => {
    await importInsights();
    const sleep = await getAssociation("sleep_quality");
    const bullying = await getAssociation("bullying");
    assert.equal(sleep?.r, -0.75);
    assert.match(sleep!.statement, /lower stress/);
    assert.match(bullying!.statement, /higher stress/);
    assert.equal(await getAssociation("not_a_variable"), null);
  });
});
