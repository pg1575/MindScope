import "./helpers/env";
import assert from "node:assert/strict";
import { after, before, beforeEach, describe, it } from "node:test";
import request from "supertest";
import { clearDb, startDb, stopDb } from "./helpers/db";
import { makeApp, signUp, uniqueEmail } from "./helpers/api";

const app = makeApp();

describe("Security hardening (NFR-2, NFR-5)", () => {
  before(startDb);
  after(stopDb);
  beforeEach(clearDb);

  it("blocks NoSQL operator injection in login", async () => {
    await signUp(app);
    const res = await request(app).post("/api/auth/login").send({ email: { $gt: "" }, password: { $gt: "" } });
    assert.equal(res.status, 400);
  });

  it("requires JSON bodies on state-changing requests (CSRF hardening)", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .set("Content-Type", "application/x-www-form-urlencoded")
      .send("email=a@b.com&password=x");
    assert.equal(res.status, 415);
  });

  it("returns clear JSON errors for malformed JSON and unknown routes", async () => {
    const bad = await request(app).post("/api/auth/login").set("Content-Type", "application/json").send("{oops");
    assert.equal(bad.status, 400);
    assert.equal(bad.body.error.code, "INVALID_JSON");
    const missing = await request(app).get("/api/nope");
    assert.equal(missing.status, 404);
    assert.equal(missing.body.error.code, "NOT_FOUND");
  });

  it("sets security headers and hides the framework", async () => {
    const res = await request(app).get("/api/health");
    assert.equal(res.status, 200);
    assert.equal(res.headers["x-powered-by"], undefined);
    assert.equal(res.headers["x-content-type-options"], "nosniff");
    assert.ok(res.headers["content-security-policy"]);
  });

  it("rate-limits repeated login attempts for the same account", async () => {
    const limited = makeApp({ rateLimits: true });
    const email = uniqueEmail();
    let last = 0;
    for (let i = 0; i < 11; i += 1) {
      last = (await request(limited).post("/api/auth/login").send({ email, password: "Wrong12345" })).status;
    }
    assert.equal(last, 429);
  });

  it("caps request body size", async () => {
    const { agent } = await signUp(app);
    const res = await agent.post("/api/moods").send({ mood: 3, note: "x".repeat(200_000) });
    assert.equal(res.status, 413);
  });
});
