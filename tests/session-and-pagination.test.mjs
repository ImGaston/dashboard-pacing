import assert from "node:assert/strict";
import test from "node:test";
import { makeSession, validSession, SESSION_SECONDS } from "../lib/session.ts";
import { hospitablePages } from "../lib/hospitable-pages.ts";

test("only a correctly signed, unexpired session is accepted", async () => {
  const secret = "sample-test-secret".repeat(3);
  const now = Date.UTC(2026, 0, 1);
  const token = await makeSession(secret, now);
  assert.equal(await validSession(token, secret, now), true);
  assert.equal(await validSession(token, secret, now + SESSION_SECONDS * 1000), false);
  assert.equal(await validSession(token, secret + "changed", now), false);
  assert.equal(await validSession("authenticated", secret, now), false);
});

test("a failed second page cannot be returned as a complete financial report", async () => {
  const pages = [Response.json({ data: [1], meta: { last_page: 2 } }), new Response(null, { status: 503 })];
  await assert.rejects(hospitablePages("reservations", new URLSearchParams(), {}, {
    pageDelayMs: 0, fetchPage: async () => pages.shift()
  }), /Unable to load all reservations/);
});

test("all property pages are loaded and totals checked", async () => {
  const pages = [
    { data: ["a"], links: { next: "next" }, meta: { total: 2 } },
    { data: ["b"], links: { next: null }, meta: { total: 2 } }
  ];
  const data = await hospitablePages("properties", new URLSearchParams(), {}, {
    pageDelayMs: 0, fetchPage: async () => Response.json(pages.shift())
  });
  assert.deepEqual(data, ["a", "b"]);
});
