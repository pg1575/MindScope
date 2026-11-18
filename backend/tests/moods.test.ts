import "./helpers/env";
import assert from "node:assert/strict";
import { after, before, beforeEach, describe, it } from "node:test";
import request from "supertest";
import { clearDb, startDb, stopDb } from "./helpers/db";
import { makeApp, signUp } from "./helpers/api";

const app = makeApp();

describe("Mood tracking (FR-3)", () => {
  before(startDb);
  after(stopDb);
  beforeEach(clearDb);

  it("exposes the mood scale and tags publicly", async () => {
    const res = await request(app).get("/api/moods/options");
    assert.equal(res.body.scale.length, 5);
    assert.ok(res.body.tags.some((t: { id: string }) => t.id === "exams"));
  });

  it("creates, lists, edits and deletes entries", async () => {
    const { agent } = await signUp(app);
    const created = await agent.post("/api/moods").send({ mood: 4, tags: ["friends"], note: "  Good day  " });
    assert.equal(created.status, 201);
    assert.equal(created.body.entry.note, "Good day", "notes are trimmed");

    const id = created.body.entry.id;
    const list = await agent.get("/api/moods?days=7");
    assert.equal(list.body.items.length, 1);

    const updated = await agent.patch(`/api/moods/${id}`).send({ mood: 2, tags: ["exams", "sleep"] });
    assert.equal(updated.body.entry.mood, 2);
    assert.deepEqual(updated.body.entry.tags, ["exams", "sleep"]);

    assert.equal((await agent.delete(`/api/moods/${id}`)).status, 204);
    assert.equal((await agent.get("/api/moods")).body.items.length, 0);
  });

  it("validates mood, tags, notes and dates", async () => {
    const { agent } = await signUp(app);
    const cases = [
      { mood: 6 },
      { mood: 0 },
      { mood: 3, tags: ["not-a-tag"] },
      { mood: 3, tags: ["exams", "exams"] },
      { mood: 3, note: "x".repeat(501) },
      { mood: 3, loggedAt: new Date(Date.now() + 86_400_000).toISOString() },
      { mood: 3, loggedAt: "yesterday-ish" },
    ];
    for (const body of cases) {
      const res = await agent.post("/api/moods").send(body);
      assert.equal(res.status, 400, `expected 400 for ${JSON.stringify(body).slice(0, 60)}`);
    }
    assert.equal((await agent.patch("/api/moods/0123456789abcdef01234567").send({})).status, 400);
  });

  it("accepts back-dated entries within the last year", async () => {
    const { agent } = await signUp(app);
    const twoDaysAgo = new Date(Date.now() - 2 * 86_400_000).toISOString();
    const res = await agent.post("/api/moods").send({ mood: 3, loggedAt: twoDaysAgo });
    assert.equal(res.status, 201);
    assert.equal(res.body.entry.loggedAt, twoDaysAgo);
  });
});
