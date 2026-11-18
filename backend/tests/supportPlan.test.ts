import "./helpers/env";
import assert from "node:assert/strict";
import { after, before, beforeEach, describe, it } from "node:test";
import { SupportPlan } from "../src/models";
import { clearDb, startDb, stopDb } from "./helpers/db";
import { makeApp, signUp, VALID_PASSWORD } from "./helpers/api";

const app = makeApp();
const PLAN = {
  warningSigns: ["Skipping meals", "Not sleeping before exams"],
  copingSteps: ["Box breathing", "Walk to the canteen"],
  distractions: ["Library reading room", "Call my cousin"],
  contacts: [{ name: "Riya (roommate)", phone: "+91 98765 43210" }],
  reasons: ["My family", "Finishing my degree"],
};

describe("Support plan", () => {
  before(startDb);
  after(stopDb);
  beforeEach(clearDb);

  it("starts empty, saves and returns the plan", async () => {
    const { agent } = await signUp(app);
    const empty = await agent.get("/api/support-plan");
    assert.equal(empty.status, 200);
    assert.deepEqual(empty.body.plan.warningSigns, []);
    assert.equal(empty.body.plan.updatedAt, null);

    const saved = await agent.put("/api/support-plan").send(PLAN);
    assert.equal(saved.status, 200);
    assert.deepEqual(saved.body.plan.contacts, PLAN.contacts);
    assert.ok(saved.body.plan.updatedAt);

    const again = await agent.put("/api/support-plan").send({ ...PLAN, reasons: [] });
    assert.deepEqual(again.body.plan.reasons, []);
    assert.equal(await SupportPlan.countDocuments(), 1, "one plan per student");
  });

  it("validates sections, contacts and phone numbers", async () => {
    const { agent } = await signUp(app);
    const cases = [
      { warningSigns: Array(9).fill("x") },
      { copingSteps: ["y".repeat(141)] },
      { copingSteps: ["   "] },
      { contacts: [{ name: "", phone: "123" }] },
      { contacts: [{ name: "Amma", phone: "call me maybe" }] },
      { contacts: Array(7).fill({ name: "A", phone: "1" }) },
      { unknownField: ["nope"] },
    ];
    for (const body of cases) {
      assert.equal((await agent.put("/api/support-plan").send(body)).status, 400, JSON.stringify(body).slice(0, 50));
    }
  });

  it("is private, exported with the account and deleted with it", async () => {
    const alice = await signUp(app);
    const bob = await signUp(app);
    await alice.agent.put("/api/support-plan").send(PLAN);
    assert.deepEqual((await bob.agent.get("/api/support-plan")).body.plan.warningSigns, []);

    const exported = await alice.agent.get("/api/users/me/export");
    assert.deepEqual(exported.body.supportPlan.reasons, PLAN.reasons);

    await alice.agent.delete("/api/users/me").send({ password: VALID_PASSWORD });
    assert.equal(await SupportPlan.countDocuments({ user: alice.user.id }), 0);
  });

  it("is suggested when support is flagged and no plan exists", async () => {
    const { agent } = await signUp(app);
    await agent.post("/api/assessments/who5/submit").send({ answers: [1, 1, 1, 1, 1] });
    const before = (await agent.get("/api/recommendations")).body.items.map((i: { id: string }) => i.id);
    assert.ok(before.includes("support-plan"));
    await agent.put("/api/support-plan").send(PLAN);
    const after = (await agent.get("/api/recommendations")).body.items.map((i: { id: string }) => i.id);
    assert.ok(!after.includes("support-plan"));
  });
});
