import "./helpers/env";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { after, before, describe, it } from "node:test";
import request from "supertest";
import backendHelplines from "../src/content/helplines.json";
import { STRATEGIES } from "../src/content/strategies";
import { MetricCounter } from "../src/models";
import { startDb, stopDb } from "./helpers/db";
import { makeApp } from "./helpers/api";

const app = makeApp();

describe("Support resources (FR-6)", () => {
  before(startDb);
  after(stopDb);

  it("serves helplines, campus support, links and the strategy library publicly", async () => {
    const res = await request(app).get("/api/resources");
    assert.equal(res.status, 200);
    assert.ok(res.body.helplines.helplines.some((h: { phone: string }) => h.phone === "14416"));
    assert.equal(res.body.strategies.length, STRATEGIES.length);
    assert.equal(res.body.strategies[0].keywords, undefined, "internal matching keywords stay on the server");
  });

  it("keeps the frontend's offline helpline copy identical to the backend's", () => {
    const frontendCopy = path.resolve(__dirname, "../../frontend/src/content/helplines.json");
    const parsed = JSON.parse(fs.readFileSync(frontendCopy, "utf8"));
    assert.deepEqual(parsed, backendHelplines, "Edit both helplines.json files together");
  });

  it("keeps every helpline number on the offline page", () => {
    const offline = fs.readFileSync(path.resolve(__dirname, "../../frontend/public/offline.html"), "utf8");
    for (const line of backendHelplines.helplines) {
      assert.ok(offline.includes(line.phone), `offline.html is missing ${line.name} (${line.phone})`);
    }
  });

  it("never suggests painful or shock-based techniques", () => {
    const text = JSON.stringify(STRATEGIES).toLowerCase();
    for (const banned of ["ice", "cold water", "rubber band", "snap"]) {
      assert.ok(!new RegExp(`\\b${banned}\\b`).test(text), `strategy library mentions "${banned}"`);
    }
  });

  it("counts resource clicks anonymously and ignores unknown ids", async () => {
    await request(app).post("/api/metrics/resource-click").send({ resourceId: "tele-manas" }).expect(204);
    await request(app).post("/api/metrics/resource-click").send({ resourceId: "evil.com" }).expect(204);
    await new Promise((resolve) => setTimeout(resolve, 50)); // counters are fire-and-forget
    const rows = await MetricCounter.find().lean();
    assert.deepEqual(rows.map((r) => r.key), ["resource.click.tele-manas"]);
    assert.equal(Object.keys(rows[0]).includes("user"), false);
  });
});
