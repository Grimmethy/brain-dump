// cletus-source.test.js — tests for src/intake/cletus-source.js
//
// Uses Node's built-in `node:test` runner. The HTTP client is always stubbed,
// so these tests never touch the network or the backend.

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { fetchCletusSessions } from "../src/intake/cletus-source.js";

const CONFIG = {
  baseUrl: "http://backend.invalid",
  adminToken: "test-token",
  rating: "bad",
  days: 7,
  limit: 50,
};

function stubClient(status, body) {
  const calls = [];
  const httpClient = async (url, opts) => {
    calls.push({ url, opts });
    return { status, body };
  };
  return { httpClient, calls };
}

describe("cletus-source", () => {
  describe("fetchCletusSessions", () => {
    it("returns two items for a valid two-session response", async () => {
      const { httpClient, calls } = stubClient(200, [
        { session_id: "s1", message_id: "m1", rating: "bad" },
        { session_id: "s2", message_id: "m2", rating: "bad" },
      ]);
      const result = await fetchCletusSessions(CONFIG, { httpClient });
      assert.deepEqual(result.items, [
        { session_id: "s1", message_id: "m1", rating: "bad" },
        { session_id: "s2", message_id: "m2", rating: "bad" },
      ]);
      assert.equal(result.skipped, 0);
      assert.equal(calls.length, 1);
      assert.ok(calls[0].url.startsWith("http://backend.invalid/admin/cletus/sessions?"));
      assert.ok(calls[0].url.includes("rating=bad"));
      assert.ok(calls[0].url.includes("days=7"));
      assert.ok(calls[0].url.includes("limit=50"));
      assert.ok(JSON.stringify(calls[0].opts.headers).includes("test-token"));
    });

    it("counts malformed entries as skipped and leaves them out of items", async () => {
      const { httpClient } = stubClient(200, [
        { session_id: "s1", message_id: "m1", rating: "bad" },
        { message_id: "m2", rating: "bad" },
        { session_id: "s3", rating: "bad" },
        "not-an-object",
        null,
      ]);
      const result = await fetchCletusSessions(CONFIG, { httpClient });
      assert.deepEqual(result.items, [
        { session_id: "s1", message_id: "m1", rating: "bad" },
      ]);
      assert.equal(result.skipped, 4);
    });

    it("throws an error carrying status 404", async () => {
      const { httpClient } = stubClient(404, { error: "not found" });
      await assert.rejects(
        () => fetchCletusSessions(CONFIG, { httpClient }),
        (err) => {
          assert.equal(err.status, 404);
          return true;
        }
      );
    });

    it("throws an error carrying status 401", async () => {
      const { httpClient } = stubClient(401, { error: "unauthorized" });
      await assert.rejects(
        () => fetchCletusSessions(CONFIG, { httpClient }),
        (err) => {
          assert.equal(err.status, 401);
          return true;
        }
      );
    });
  });
});
