import "./helpers/env";
import assert from "node:assert/strict";
import { after, before, beforeEach, describe, it } from "node:test";
import request from "supertest";
import { clearDb, startDb, stopDb } from "./helpers/db";
import { makeApp, signUp, uniqueEmail, VALID_PASSWORD } from "./helpers/api";

const app = makeApp();

describe("Authentication (FR-1)", () => {
  before(startDb);
  after(stopDb);
  beforeEach(clearDb);

  it("registers a student and sets an httpOnly, SameSite session cookie", async () => {
    const res = await request(app).post("/api/auth/register").send({
      name: "Asha",
      email: uniqueEmail(),
      password: VALID_PASSWORD,
      acceptTerms: true,
      confirmAge: true,
    });
    assert.equal(res.status, 201);
    assert.equal(res.body.user.name, "Asha");
    assert.equal(res.body.user.passwordHash, undefined, "password hash must never be returned");
    const cookie = String(res.headers["set-cookie"]);
    assert.match(cookie, /ms_session=/);
    assert.match(cookie, /HttpOnly/i);
    assert.match(cookie, /SameSite=Lax/i);
  });

  it("normalises email case so the same address can't register twice", async () => {
    const email = uniqueEmail();
    await signUp(app, { email });
    const res = await request(app).post("/api/auth/register").send({
      name: "Copy",
      email: email.toUpperCase(),
      password: VALID_PASSWORD,
      acceptTerms: true,
      confirmAge: true,
    });
    assert.equal(res.status, 409);
  });

  it("rejects weak passwords and missing consent with field-level messages", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({ name: "A", email: "not-an-email", password: "short", acceptTerms: false });
    assert.equal(res.status, 400);
    assert.equal(res.body.error.code, "VALIDATION_ERROR");
    for (const field of ["email", "password", "acceptTerms", "confirmAge"]) {
      assert.ok(res.body.error.details[field], `expected a message for ${field}`);
    }
  });

  it("logs in with the right password and gives the same error for wrong password or unknown email", async () => {
    const { email } = await signUp(app);
    const ok = await request(app).post("/api/auth/login").send({ email, password: VALID_PASSWORD });
    assert.equal(ok.status, 200);

    const wrong = await request(app).post("/api/auth/login").send({ email, password: "Wrong12345" });
    const unknown = await request(app).post("/api/auth/login").send({ email: uniqueEmail(), password: VALID_PASSWORD });
    assert.equal(wrong.status, 401);
    assert.equal(unknown.status, 401);
    assert.equal(wrong.body.error.message, unknown.body.error.message);
  });

  it("returns the current user with a session and 401 without one", async () => {
    const { agent } = await signUp(app);
    assert.equal((await agent.get("/api/auth/me")).status, 200);
    assert.equal((await request(app).get("/api/auth/me")).status, 401);
  });

  it("reports the session without a 401 for signed-out visitors", async () => {
    const anonymous = await request(app).get("/api/auth/session");
    assert.equal(anonymous.status, 200);
    assert.equal(anonymous.body.user, null);
    const { agent } = await signUp(app, { name: "Meera" });
    const signedIn = await agent.get("/api/auth/session");
    assert.equal(signedIn.body.user.name, "Meera");
  });

  it("accepts a Bearer token (for API testing tools)", async () => {
    const { email } = await signUp(app);
    const login = await request(app).post("/api/auth/login").send({ email, password: VALID_PASSWORD });
    const token = String(login.headers["set-cookie"]).match(/ms_session=([^;]+)/)![1];
    const res = await request(app).get("/api/auth/me").set("Authorization", `Bearer ${token}`);
    assert.equal(res.status, 200);
  });

  it("rejects tampered tokens", async () => {
    const res = await request(app).get("/api/auth/me").set("Cookie", "ms_session=eyJhbGciOiJIUzI1NiJ9.e30.bad");
    assert.equal(res.status, 401);
  });

  it("logs out by clearing the cookie", async () => {
    const { agent } = await signUp(app);
    const res = await agent.post("/api/auth/logout");
    assert.equal(res.status, 204);
    assert.match(String(res.headers["set-cookie"]), /ms_session=;/);
    assert.equal((await agent.get("/api/auth/me")).status, 401);
  });
});
