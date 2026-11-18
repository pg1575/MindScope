import request from "supertest";
import { createApp, AppOptions } from "../../src/app";

export function makeApp(options: AppOptions = { rateLimits: false }) {
  return createApp(options);
}

let counter = 0;

export function uniqueEmail(prefix = "student"): string {
  counter += 1;
  return `${prefix}${counter}.${Date.now()}@example.com`;
}

export const VALID_PASSWORD = "Password123";

/** Registers a new student and returns a supertest agent that keeps the session cookie. */
export async function signUp(app: ReturnType<typeof makeApp>, overrides: Record<string, unknown> = {}) {
  const agent = request.agent(app);
  const email = (overrides.email as string) ?? uniqueEmail();
  const res = await agent.post("/api/auth/register").send({
    name: "Test Student",
    email,
    password: VALID_PASSWORD,
    acceptTerms: true,
    confirmAge: true,
    ...overrides,
  });
  if (res.status !== 201) throw new Error(`Sign-up failed: ${res.status} ${JSON.stringify(res.body)}`);
  return { agent, user: res.body.user as { id: string; email: string; name: string }, email };
}
