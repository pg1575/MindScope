import "./helpers/env";
import assert from "node:assert/strict";
import { after, before, beforeEach, describe, it } from "node:test";
import { setAiClient } from "../src/services/ai/client";
import { buildPersonalContext } from "../src/services/ai/context";
import { detectCrisis, redactPersonalInfo } from "../src/services/ai/safety";
import { importInsights } from "../src/services/insights.service";
import { clearDb, startDb, stopDb } from "./helpers/db";
import { FakeAi } from "./helpers/fakeAi";
import { makeApp, signUp } from "./helpers/api";

const app = makeApp();
const say = (text: string) => ({ messages: [{ role: "user", text }] });

describe("Safety layer", () => {
  it("flags self-harm and danger language, including Hinglish", () => {
    for (const text of [
      "I want to die",
      "sometimes I think about killing myself",
      "I've been self-harming again",
      "i dont want to live anymore",
      "there's no point in living",
      "Main marna chahta hoon",
      "khudkushi ke baare mein soch raha hoon",
      "my roommate keeps hitting me",
      "I'm not safe at home",
    ]) {
      assert.equal(detectCrisis(text).flagged, true, `should flag: ${text}`);
    }
  });

  it("does not flag everyday student idioms", () => {
    for (const text of [
      "this exam is killing me",
      "I'm dead tired after the lab",
      "deadline se dar lagta hai",
      "I could die of embarrassment, I failed the quiz",
      "help me plan my week",
    ]) {
      assert.equal(detectCrisis(text).flagged, false, `should not flag: ${text}`);
    }
  });

  it("removes emails, phone numbers and links before text is sent to Gemini", () => {
    const out = redactPersonalInfo("mail me at asha.k@bennett.edu.in or call +91 98765 43210, see https://x.com/a. Exams in 2025 2026");
    assert.doesNotMatch(out, /bennett|98765|x\.com/);
    assert.match(out, /\[email removed\]/);
    assert.match(out, /\[number removed\]/);
    assert.match(out, /2025 2026/, "short number runs like years are kept");
  });
});

describe("Coping assistant API", () => {
  before(startDb);
  after(stopDb);
  beforeEach(async () => {
    await clearDb();
    await importInsights();
  });

  it("answers crisis messages with helplines and never calls the AI", async () => {
    const fake = new FakeAi();
    setAiClient(fake);
    const { agent } = await signUp(app);
    const res = await agent.post("/api/coping/chat").send(say("I want to end my life"));
    assert.equal(res.status, 200);
    assert.equal(res.body.reply.type, "crisis");
    assert.ok(res.body.reply.contacts.some((c: { phone: string }) => c.phone === "14416"));
    assert.equal(fake.requests.length, 0);
  });

  it("falls back to the strategy library when Gemini isn't configured", async () => {
    setAiClient(new FakeAi("unused", false));
    const { agent } = await signUp(app);
    const res = await agent.post("/api/coping/chat").send(say("I can't sleep before exams"));
    assert.equal(res.body.reply.type, "library");
    assert.equal(res.body.reply.reason, "not-configured");
    const ids = res.body.reply.strategies.map((s: { id: string }) => s.id);
    assert.ok(ids.includes("sleep-wind-down"), `expected sleep strategy, got ${ids}`);
  });

  it("falls back to the library when Gemini is unavailable", async () => {
    setAiClient(new FakeAi("unused", true, true));
    const { agent } = await signUp(app);
    const res = await agent.post("/api/coping/chat").send(say("so many assignments due"));
    assert.equal(res.body.reply.type, "library");
    assert.equal(res.body.reply.reason, "unavailable");
  });

  it("returns AI replies, redacting personal info and only personalising with consent", async () => {
    const fake = new FakeAi("- Break the syllabus into chunks.");
    setAiClient(fake);
    const { agent } = await signUp(app, { name: "Riya Sharma" });
    await agent.post("/api/assessments/who5/submit").send({ answers: [1, 2, 1, 1, 2] });
    await agent.post("/api/moods").send({ mood: 1, note: "my secret diary note" });

    const without = await agent
      .post("/api/coping/chat")
      .send({ ...say("exam stress, mail me at riya@example.com"), personalise: true });
    assert.equal(without.body.reply.type, "ai");
    assert.equal(without.body.reply.personalised, false, "not opted in yet");
    assert.doesNotMatch(fake.requests[0].messages[0].text, /riya@example\.com/);

    await agent.patch("/api/users/me").send({ preferences: { aiPersonalisation: true } });
    const withConsent = await agent.post("/api/coping/chat").send({ ...say("exam stress"), personalise: true });
    assert.equal(withConsent.body.reply.personalised, true);
    const prompt = fake.requests[1].systemInstruction;
    assert.match(prompt, /WHO-5/);
    assert.doesNotMatch(prompt, /Riya|Sharma|example\.com|secret diary/);
  });

  it("builds context with scores and dataset patterns but no identifying details", async () => {
    const { agent, user, email } = await signUp(app, { name: "Kabir" });
    const answers = Array(13).fill(2);
    answers[0] = 0;
    await agent.post("/api/assessments/factors/submit").send({ answers });
    await agent.post("/api/moods").send({ mood: 2, tags: ["exams"], note: "hostel wifi is bad" });
    const context = await buildPersonalContext(user.id);
    assert.equal(context.hasData, true);
    assert.match(context.text, /sleep quality/);
    assert.match(context.text, /NOT about this student/);
    for (const secret of ["Kabir", email, "hostel wifi", "exams"]) assert.ok(!context.text.includes(secret), `leaked ${secret}`);
  });

  it("saves library strategies once and assistant replies on request", async () => {
    setAiClient(new FakeAi());
    const { agent } = await signUp(app);
    const first = await agent.post("/api/coping/saved").send({ strategyId: "box-breathing" });
    const again = await agent.post("/api/coping/saved").send({ strategyId: "box-breathing" });
    assert.equal(first.body.saved.id, again.body.saved.id);
    await agent.post("/api/coping/saved").send({ title: "Exam plan", content: "- Revise one unit a day" });
    assert.equal((await agent.get("/api/coping/saved")).body.items.length, 2);
    assert.equal((await agent.post("/api/coping/saved").send({ strategyId: "nope" })).status, 404);
  });

  it("AI recommendations require consent and return validated JSON", async () => {
    const json = JSON.stringify({
      summary: "You're getting through a heavy stretch.",
      suggestions: [
        { title: "Protect sleep", why: "Your check-in flagged sleep.", steps: ["Fixed wake time", "No screens at 11"] },
        { title: "Plan revision", why: "Study load felt heavy.", steps: ["List units"] },
        { title: "Call a friend", why: "Support helps.", steps: ["Send one message"] },
      ],
    });
    setAiClient(new FakeAi(json));
    const { agent } = await signUp(app);
    await agent.post("/api/assessments/who5/submit").send({ answers: [2, 2, 2, 2, 2] });
    assert.equal((await agent.post("/api/recommendations/ai")).status, 403);
    await agent.patch("/api/users/me").send({ preferences: { aiPersonalisation: true } });
    const res = await agent.post("/api/recommendations/ai");
    assert.equal(res.status, 200);
    assert.equal(res.body.suggestions.length, 3);

    setAiClient(new FakeAi("this is not json"));
    assert.equal((await agent.post("/api/recommendations/ai")).status, 502);
  });
});
