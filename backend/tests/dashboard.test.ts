import "./helpers/env";
import assert from "node:assert/strict";
import { after, before, beforeEach, describe, it } from "node:test";
import { MoodEntry } from "../src/models";
import { importInsights } from "../src/services/insights.service";
import { currentStreak, localDateKey } from "../src/utils/dates";
import { clearDb, startDb, stopDb } from "./helpers/db";
import { makeApp, signUp } from "./helpers/api";

const app = makeApp();
const DAY = 86_400_000;

describe("Dashboard and recommendations (FR-5)", () => {
  before(startDb);
  after(stopDb);
  beforeEach(async () => {
    await clearDb();
    await importInsights();
  });

  it("builds a daily mood series in the student's time zone", async () => {
    const { agent, user } = await signUp(app);
    const now = Date.now();
    await MoodEntry.insertMany([
      { user: user.id, mood: 2, loggedAt: new Date(now - 2 * DAY) },
      { user: user.id, mood: 4, loggedAt: new Date(now - 2 * DAY + 60_000) },
      { user: user.id, mood: 5, loggedAt: new Date(now - 1 * DAY) },
      { user: user.id, mood: 3, loggedAt: new Date(now) },
    ]);
    const res = await agent.get("/api/dashboard?days=7&tz=Asia/Kolkata");
    assert.equal(res.status, 200);
    assert.equal(res.body.mood.daily.length, 7);
    assert.equal(res.body.mood.calendar.length, 84, "12-week calendar is always included");
    assert.equal(res.body.mood.calendar.at(-1).average, 3);
    assert.equal(res.body.mood.entries, 4);
    assert.deepEqual(res.body.mood.distribution, [0, 1, 1, 1, 1]);
    assert.equal(res.body.mood.average, 3.5);
    assert.equal(res.body.mood.streak, 3);
    assert.equal(res.body.mood.loggedToday, true);
    const twoDaysAgo = res.body.mood.daily.find((d: { count: number }) => d.count === 2);
    assert.equal(twoDaysAgo.average, 3);
  });

  it("finds personal patterns between tags and mood", async () => {
    const { agent, user } = await signUp(app);
    const now = Date.now();
    const docs = [
      ...[5, 5, 4].map((mood, i) => ({ user: user.id, mood, tags: ["friends"], loggedAt: new Date(now - i * DAY) })),
      ...[2, 2, 3].map((mood, i) => ({ user: user.id, mood, tags: ["exams"], loggedAt: new Date(now - (i + 3) * DAY) })),
    ];
    await MoodEntry.insertMany(docs);
    const res = await agent.get("/api/dashboard?days=30&tz=Asia/Kolkata");
    const friends = res.body.mood.patterns.find((p: { tag: string }) => p.tag === "friends");
    assert.equal(friends.avgWith, 4.67);
    assert.equal(friends.avgWithout, 2.33);
    assert.equal(friends.difference, 2.33);
    const exams = res.body.mood.patterns.find((p: { tag: string }) => p.tag === "exams");
    assert.ok(exams.difference < 0);
  });

  it("rejects unknown time zones", async () => {
    const { agent } = await signUp(app);
    assert.equal((await agent.get("/api/dashboard?tz=Mars/Olympus")).status, 400);
  });

  it("counts a streak of consecutive local days", () => {
    const tz = "Asia/Kolkata";
    const now = new Date();
    const keys = new Set([0, 1, 2, 4].map((d) => localDateKey(new Date(now.getTime() - d * DAY), tz)));
    assert.equal(currentStreak(keys, tz, now), 3);
    const fromYesterday = new Set([1, 2].map((d) => localDateKey(new Date(now.getTime() - d * DAY), tz)));
    assert.equal(currentStreak(fromYesterday, tz, now), 2, "today not logged yet still keeps the streak");
  });

  it("suggests a first check-in to new students", async () => {
    const { agent } = await signUp(app);
    const res = await agent.get("/api/recommendations");
    assert.deepEqual(res.body.items.map((i: { id: string }) => i.id), ["first-check-in", "first-mood"]);
  });

  it("prioritises support after a low well-being score and links factor results to dataset context", async () => {
    const { agent } = await signUp(app);
    await agent.post("/api/assessments/who5/submit").send({ answers: [1, 1, 1, 1, 1] });
    const answers = Array(13).fill(2);
    answers[2] = 4; // overwhelming study load
    await agent.post("/api/assessments/factors/submit").send({ answers });
    const res = await agent.get("/api/recommendations");
    const items = res.body.items as { id: string; priority: number; showSupport?: boolean; datasetContext?: { r: number } }[];
    assert.equal(items[0].id, "who5-support");
    assert.equal(items[0].showSupport, true);
    const study = items.find((i) => i.id === "factor-study_load");
    assert.equal(study?.datasetContext?.r, 0.63);
    assert.ok(items.length <= 5);
  });
});
