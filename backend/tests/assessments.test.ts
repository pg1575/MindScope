import "./helpers/env";
import assert from "node:assert/strict";
import { after, before, beforeEach, describe, it } from "node:test";
import request from "supertest";
import { factorCheck } from "../src/assessments/factorCheck";
import { pss10 } from "../src/assessments/pss10";
import { who5 } from "../src/assessments/who5";
import { importInsights } from "../src/services/insights.service";
import { clearDb, startDb, stopDb } from "./helpers/db";
import { makeApp, signUp } from "./helpers/api";

const app = makeApp();

describe("Scoring rules (predefined, deterministic)", () => {
  it("WHO-5: raw score x4, with bands at 28 and 50", () => {
    assert.equal(who5.score([5, 5, 5, 5, 5]).score, 100);
    assert.equal(who5.score([0, 0, 0, 0, 0]).score, 0);
    assert.equal(who5.score([2, 1, 1, 1, 2]).band.key, "very-low"); // 7 -> 28
    assert.equal(who5.score([2, 2, 2, 1, 1]).band.key, "low"); // 8 -> 32
    assert.equal(who5.score([3, 3, 2, 2, 2]).band.key, "low"); // 12 -> 48
    assert.equal(who5.score([3, 3, 3, 2, 2]).band.key, "good"); // 13 -> 52
  });

  it("PSS-10: reverse-scores items 4, 5, 7 and 8", () => {
    assert.equal(pss10.score(Array(10).fill(0)).score, 16); // the four reversed items count 4 each
    assert.equal(pss10.score(Array(10).fill(4)).score, 24);
    assert.equal(pss10.score([4, 4, 4, 0, 0, 4, 0, 0, 4, 4]).score, 40);
    assert.equal(pss10.score([0, 0, 0, 4, 4, 0, 4, 4, 0, 0]).score, 0);
    assert.equal(pss10.score([2, 2, 2, 2, 2, 2, 2, 2, 2, 2]).band.key, "moderate"); // 20
  });

  it("Stress Factors Check: reverses protective items and picks focus areas", () => {
    const allBest = factorCheck.questions.map((_, i) => (["sleep_quality", "academic_performance", "teacher_student_relationship", "social_support", "living_conditions", "safety", "basic_needs", "self_esteem"].includes(factorCheck.questions[i].id) ? 4 : 0));
    const best = factorCheck.score(allBest);
    assert.equal(best.score, 0);
    assert.equal(best.band.key, "low");
    assert.deepEqual(best.details.focusAreas, []);

    const answers = Array(13).fill(2);
    answers[0] = 0; // very poor sleep -> strain 4
    answers[2] = 4; // overwhelming study load -> strain 4
    answers[8] = 3; // bullying often -> strain 3, sensitive
    const outcome = factorCheck.score(answers);
    assert.deepEqual(outcome.details.focusAreas, ["sleep_quality", "study_load", "bullying"]);
    assert.deepEqual(outcome.details.sensitiveFlags, ["bullying"]);
    assert.equal(factorCheck.interpret(outcome).showSupport, true);
  });
});

describe("Self-assessment API (FR-2)", () => {
  before(async () => {
    await startDb();
  });
  after(stopDb);
  beforeEach(async () => {
    await clearDb();
    await importInsights(); // factor results link to dataset patterns
  });

  it("lists definitions publicly without exposing scoring code", async () => {
    const res = await request(app).get("/api/assessments");
    assert.equal(res.status, 200);
    assert.deepEqual(res.body.items.map((d: { type: string }) => d.type), ["who5", "pss10", "factors"]);
    const one = await request(app).get("/api/assessments/pss10");
    assert.equal(one.body.assessment.questions.length, 10);
    assert.equal(one.body.assessment.score, undefined);
  });

  it("scores a submission on the server and reports change since last time", async () => {
    const { agent } = await signUp(app);
    const first = await agent.post("/api/assessments/who5/submit").send({ answers: [2, 2, 2, 1, 1] });
    assert.equal(first.status, 201);
    assert.equal(first.body.result.score, 32);
    assert.equal(first.body.result.band.key, "low");
    assert.equal(first.body.result.interpretation.showSupport, true);
    assert.ok(first.body.result.strategies.length > 0);
    assert.equal(first.body.result.change, null);

    const second = await agent.post("/api/assessments/who5/submit").send({ answers: [4, 4, 3, 3, 4] });
    assert.equal(second.body.result.score, 72);
    assert.equal(second.body.result.change.delta, 40);
    assert.equal(second.body.result.change.meaningful, true);
    assert.equal(second.body.result.change.improved, true);
  });

  it("rejects incomplete or out-of-range answers", async () => {
    const { agent } = await signUp(app);
    const short = await agent.post("/api/assessments/pss10/submit").send({ answers: [1, 2, 3] });
    assert.equal(short.status, 400);
    const outOfRange = await agent.post("/api/assessments/who5/submit").send({ answers: [9, 1, 1, 1, 1] });
    assert.equal(outOfRange.status, 400);
    const notNumbers = await agent.post("/api/assessments/who5/submit").send({ answers: ["a", 1, 1, 1, 1] });
    assert.equal(notNumbers.status, 400);
    const unknown = await agent.post("/api/assessments/phq9/submit").send({ answers: [1] });
    assert.equal(unknown.status, 404);
  });

  it("links factor focus areas to dataset patterns, phrased as dataset-level context", async () => {
    const { agent } = await signUp(app);
    const answers = Array(13).fill(2);
    answers[0] = 0; // poor sleep
    const res = await agent.post("/api/assessments/factors/submit").send({ answers });
    const sleep = res.body.result.focusAreas.find((f: { id: string }) => f.id === "sleep_quality");
    assert.ok(sleep, "sleep should be a focus area");
    assert.equal(sleep.datasetContext.r, -0.75);
    assert.match(sleep.datasetContext.statement, /public dataset/);
    assert.doesNotMatch(sleep.datasetContext.statement, /\byou\b/i);
  });

  it("lists, fetches and deletes a student's own results", async () => {
    const { agent } = await signUp(app);
    const created = await agent.post("/api/assessments/pss10/submit").send({ answers: Array(10).fill(1) });
    const id = created.body.result.id;
    const list = await agent.get("/api/assessments/results?type=pss10");
    assert.equal(list.body.items.length, 1);
    assert.equal((await agent.get(`/api/assessments/results/${id}`)).status, 200);
    assert.equal((await agent.delete(`/api/assessments/results/${id}`)).status, 204);
    assert.equal((await agent.get(`/api/assessments/results/${id}`)).status, 404);
    assert.equal((await agent.get("/api/assessments/results/not-an-id")).status, 404);
  });
});
