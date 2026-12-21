import test from "node:test";
import assert from "node:assert/strict";
import { resolveInstagramToken } from "../functions/lib/instagram-token.js";

const DAY = 86400000;
const now = Date.parse("2026-12-21T12:00:00Z");

test("refreshes a long-lived token, encrypts it, and uses the refreshed value until the next renewal", async () => {
  let record;
  let refreshes = 0;
  const options = {
    read: async () => record,
    save: async value => { record = value; },
    refresh: async token => ({ access_token: token + "-renewed-" + ++refreshes, expires_in: 60 * 86400 }),
    renew: true,
    now,
  };
  const first = await resolveInstagramToken("test-seed", options);
  assert.equal(first.token, "test-seed-renewed-1");
  assert.equal(first.refreshed, true);
  assert.equal(Date.parse(record.refresh_after), now + 30 * DAY);
  assert.equal(Date.parse(record.expires_at), now + 60 * DAY);
  assert.doesNotMatch(JSON.stringify(record), /test-seed/);
  assert.equal((await resolveInstagramToken("test-seed", { ...options, now: now + 29 * DAY })).token, first.token);
  assert.equal(refreshes, 1);
  assert.equal((await resolveInstagramToken("test-seed", { ...options, now: now + 30 * DAY })).token, first.token + "-renewed-2");
  assert.equal((await resolveInstagramToken("replacement-seed", { ...options, renew: false })).token, "replacement-seed");
});

test("a failed renewal preserves the existing token and permits a later retry", async () => {
  let writes = 0;
  const result = await resolveInstagramToken("test-seed", {
    read: async () => null,
    save: async () => { writes++; },
    refresh: async () => { throw new Error("too young"); },
    renew: true,
    now,
  });
  assert.equal(result.token, "test-seed");
  assert.match(result.warning, /prossimo giro/);
  assert.equal(writes, 0);
});

test("transient Meta and permission responses do not report an expired credential", async () => {
  const { instagramFailureDetails } = await import("../functions/api/[[path]].js");
  assert.equal(instagramFailureDetails(503, { error: { message: "OAuth service unavailable" } }).details.action, "retry_later");
  assert.equal(instagramFailureDetails(400, { error: { code: 10, message: "OAuth access token permissions" } }).details.action, "check_permissions");
});
