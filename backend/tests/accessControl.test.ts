import "./helpers/env";
import assert from "node:assert/strict";
import { after, before, beforeEach, describe, it } from "node:test";
import request from "supertest";
import { clearDb, startDb, stopDb } from "./helpers/db";
import { makeApp, signUp } from "./helpers/api";

const app = makeApp();
const FAKE_ID = "0123456789abcdef01234567";

describe("Access control (NFR-2: personal data only for its owner)", () => {
  before(startDb);
  after(stopDb);
  beforeEach(clearDb);

  it("requires a session for every personal endpoint", async () => {
    const protectedRoutes: [string, string][] = [
      ["get", "/api/auth/me"],
      ["get", "/api/users/me"],
      ["patch", "/api/users/me"],
      ["patch", "/api/users/me/password"],
      ["get", "/api/users/me/export"],
      ["delete", "/api/users/me"],
      ["get", "/api/assessments/results"],
      ["get", `/api/assessments/results/${FAKE_ID}`],
      ["delete", `/api/assessments/results/${FAKE_ID}`],
      ["post", "/api/assessments/who5/submit"],
      ["get", "/api/moods"],
      ["post", "/api/moods"],
      ["patch", `/api/moods/${FAKE_ID}`],
      ["delete", `/api/moods/${FAKE_ID}`],
      ["get", "/api/dashboard"],
      ["get", "/api/recommendations"],
      ["post", "/api/recommendations/ai"],
      ["post", "/api/coping/chat"],
      ["get", "/api/coping/saved"],
      ["post", "/api/coping/saved"],
      ["delete", `/api/coping/saved/${FAKE_ID}`],
      ["post", "/api/feedback"],
      ["get", "/api/support-plan"],
      ["put", "/api/support-plan"],
    ];
    for (const [method, path] of protectedRoutes) {
      const res = await (request(app) as unknown as Record<string, (p: string) => request.Test>)[method](path);
      assert.equal(res.status, 401, `${method.toUpperCase()} ${path} should require a session`);
    }
  });

  it("never lets one student read, change or delete another student's records", async () => {
    const alice = await signUp(app, { name: "Alice" });
    const bob = await signUp(app, { name: "Bob" });

    const mood = (await alice.agent.post("/api/moods").send({ mood: 2, note: "private" })).body.entry.id;
    const result = (await alice.agent.post("/api/assessments/who5/submit").send({ answers: [1, 1, 1, 1, 1] })).body.result.id;
    const saved = (await alice.agent.post("/api/coping/saved").send({ strategyId: "box-breathing" })).body.saved.id;

    assert.equal((await bob.agent.get(`/api/assessments/results/${result}`)).status, 404);
    assert.equal((await bob.agent.delete(`/api/assessments/results/${result}`)).status, 404);
    assert.equal((await bob.agent.patch(`/api/moods/${mood}`).send({ mood: 5 })).status, 404);
    assert.equal((await bob.agent.delete(`/api/moods/${mood}`)).status, 404);
    assert.equal((await bob.agent.delete(`/api/coping/saved/${saved}`)).status, 404);

    assert.equal((await bob.agent.get("/api/moods")).body.items.length, 0);
    assert.equal((await bob.agent.get("/api/assessments/results")).body.items.length, 0);
    assert.equal((await bob.agent.get("/api/coping/saved")).body.items.length, 0);

    // Alice's data is untouched
    assert.equal((await alice.agent.get("/api/moods")).body.items[0].mood, 2);
  });
});
