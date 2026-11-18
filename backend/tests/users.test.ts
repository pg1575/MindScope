import "./helpers/env";
import assert from "node:assert/strict";
import { after, before, beforeEach, describe, it } from "node:test";
import request from "supertest";
import { AssessmentResult, MoodEntry, SavedStrategy, User } from "../src/models";
import { clearDb, startDb, stopDb } from "./helpers/db";
import { makeApp, signUp, VALID_PASSWORD } from "./helpers/api";

const app = makeApp();

describe("Profile and data rights", () => {
  before(startDb);
  after(stopDb);
  beforeEach(clearDb);

  it("updates the name and the AI personalisation preference", async () => {
    const { agent } = await signUp(app);
    const res = await agent.patch("/api/users/me").send({ name: "New Name", preferences: { aiPersonalisation: true } });
    assert.equal(res.body.user.name, "New Name");
    assert.equal(res.body.user.preferences.aiPersonalisation, true);
    assert.equal((await agent.patch("/api/users/me").send({ email: "x@y.com" })).status, 400, "unknown fields rejected");
  });

  it("changes the password only with the current one", async () => {
    const { agent, email } = await signUp(app);
    const wrong = await agent.patch("/api/users/me/password").send({ currentPassword: "nope12345", newPassword: "NewPass2026" });
    assert.equal(wrong.status, 400);
    const ok = await agent.patch("/api/users/me/password").send({ currentPassword: VALID_PASSWORD, newPassword: "NewPass2026" });
    assert.equal(ok.status, 204);
    assert.equal((await request(app).post("/api/auth/login").send({ email, password: "NewPass2026" })).status, 200);
  });

  it("exports everything stored about the student, without the password hash", async () => {
    const { agent } = await signUp(app);
    await agent.post("/api/moods").send({ mood: 3, note: "note" });
    await agent.post("/api/assessments/who5/submit").send({ answers: [3, 3, 3, 3, 3] });
    const res = await agent.get("/api/users/me/export");
    assert.equal(res.status, 200);
    assert.match(String(res.headers["content-disposition"]), /attachment/);
    assert.equal(res.body.moods.length, 1);
    assert.equal(res.body.checkIns.length, 1);
    assert.doesNotMatch(JSON.stringify(res.body), /passwordHash|\$2[aby]\$/);
  });

  it("deletes the account and every personal record after confirming the password", async () => {
    const { agent, user } = await signUp(app);
    await agent.post("/api/moods").send({ mood: 3 });
    await agent.post("/api/assessments/who5/submit").send({ answers: [3, 3, 3, 3, 3] });
    await agent.post("/api/coping/saved").send({ strategyId: "box-breathing" });

    assert.equal((await agent.delete("/api/users/me").send({ password: "wrong-pass1" })).status, 400);
    const res = await agent.delete("/api/users/me").send({ password: VALID_PASSWORD });
    assert.equal(res.status, 204);

    assert.equal(await User.countDocuments({ _id: user.id }), 0);
    assert.equal(await MoodEntry.countDocuments({ user: user.id }), 0);
    assert.equal(await AssessmentResult.countDocuments({ user: user.id }), 0);
    assert.equal(await SavedStrategy.countDocuments({ user: user.id }), 0);
    assert.equal((await agent.get("/api/auth/me")).status, 401);
  });
});
