// intake-ledger.test.js — tests for src/intake/intake-ledger.js
//
// Uses Node's built-in `node:test` runner (no vitest dependency).
// Each test creates its own temp file under os.tmpdir() and cleans up after.

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { loadKeys, appendItems, appendRunRecord } from "../src/intake/intake-ledger.js";

// --- helpers ---

function makeTempFile() {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "intake-ledger-test-"));
  assert.ok(tempDir.startsWith(os.tmpdir()), "temp dir must be under os.tmpdir()");
  const filePath = path.join(tempDir, "ledger.jsonl");
  return { filePath, tempDir };
}

function cleanup(tempDir) {
  fs.rmSync(tempDir, { recursive: true, force: true });
}

function readLines(filePath) {
  const content = fs.readFileSync(filePath, "utf8");
  return content
    .split("\n")
    .filter((line) => line.trim() !== "")
    .map((line) => JSON.parse(line));
}

// --- tests ---

describe("intake-ledger", () => {
  describe("loadKeys", () => {
    it("returns an empty Set for a missing file", () => {
      const { filePath } = makeTempFile();
      try {
        const keys = loadKeys(filePath);
        assert.ok(keys instanceof Set);
        assert.equal(keys.size, 0);
      } finally {
        cleanup(path.dirname(filePath));
      }
    });

    it("extracts keys from item lines", () => {
      const { filePath, tempDir } = makeTempFile();
      try {
        fs.writeFileSync(
          filePath,
          JSON.stringify({ type: "item", session_id: "s1", message_id: "m1", text: "a" }) +
            "\n" +
            JSON.stringify({ type: "run", session_id: "s0", message_id: "m0", items_count: 0, errors_count: 0 }) +
            "\n" +
            JSON.stringify({ type: "item", session_id: "s2", message_id: "m2", text: "b" }) +
            "\n"
        );
        const keys = loadKeys(filePath);
        assert.ok(keys instanceof Set);
        assert.equal(keys.size, 2);
        assert.ok(keys.has("s1|m1"));
        assert.ok(keys.has("s2|m2"));
      } finally {
        cleanup(tempDir);
      }
    });

    it("ignores run-record lines", () => {
      const { filePath, tempDir } = makeTempFile();
      try {
        fs.writeFileSync(
          filePath,
          JSON.stringify({ type: "run", session_id: "s0", message_id: "m0", items_count: 5, errors_count: 0 }) +
            "\n" +
            JSON.stringify({ type: "run", session_id: "s9", message_id: "m9", status: "done" }) +
            "\n"
        );
        const keys = loadKeys(filePath);
        assert.equal(keys.size, 0);
      } finally {
        cleanup(tempDir);
      }
    });

    it("throws on a malformed JSON line", () => {
      const { filePath, tempDir } = makeTempFile();
      try {
        fs.writeFileSync(
          filePath,
          JSON.stringify({ type: "item", session_id: "s1", message_id: "m1" }) +
            "\n" +
            "not valid json{{{" +
            "\n"
        );
        assert.throws(
          () => loadKeys(filePath),
          (err) => {
            assert.ok(err instanceof Error);
            assert.match(err.message, /invalid JSON at line 2/);
            assert.ok(err.message.includes(filePath), `expected error message to include file path: ${err.message}`);
            return true;
          }
        );
      } finally {
        cleanup(tempDir);
      }
    });

    it("handles an empty file", () => {
      const { filePath, tempDir } = makeTempFile();
      try {
        fs.writeFileSync(filePath, "");
        const keys = loadKeys(filePath);
        assert.ok(keys instanceof Set);
        assert.equal(keys.size, 0);
      } finally {
        cleanup(tempDir);
      }
    });
  });

  describe("appendItems", () => {
    it("appends items as status:'new' lines", () => {
      const { filePath, tempDir } = makeTempFile();
      try {
        appendItems(filePath, [
          { session_id: "a", message_id: "b", text: "hi" },
          { session_id: "c", message_id: "d", text: "there" },
        ]);
        const lines = readLines(filePath);
        assert.equal(lines.length, 2);
        assert.equal(lines[0].type, "item");
        assert.equal(lines[0].status, "new");
        assert.equal(lines[0].session_id, "a");
        assert.equal(lines[0].text, "hi");
        assert.equal(lines[1].type, "item");
        assert.equal(lines[1].status, "new");
        assert.equal(lines[1].session_id, "c");
        assert.equal(lines[1].message_id, "d");
      } finally {
        cleanup(tempDir);
      }
    });

    it("dedupes against existing ledger keys", () => {
      const { filePath, tempDir } = makeTempFile();
      try {
        // Pre-populate with one item line.
        fs.writeFileSync(
          filePath,
          JSON.stringify({ type: "item", session_id: "a", message_id: "b", text: "old" }) + "\n"
        );
        appendItems(filePath, [
          { session_id: "a", message_id: "b", text: "dup" },
          { session_id: "e", message_id: "f", text: "new" },
        ]);
        const lines = readLines(filePath);
        assert.equal(lines.length, 2, "expected original + new, not dup");
        assert.equal(lines[0].session_id, "a");
        assert.equal(lines[0].message_id, "b");
        assert.equal(lines[0].text, "old");
        assert.equal(lines[1].session_id, "e");
        assert.equal(lines[1].message_id, "f");
      } finally {
        cleanup(tempDir);
      }
    });

    it("dedupes within a single batch", () => {
      const { filePath, tempDir } = makeTempFile();
      try {
        appendItems(filePath, [
          { session_id: "a", message_id: "b" },
          { session_id: "a", message_id: "b" },
          { session_id: "a", message_id: "b" },
        ]);
        const lines = readLines(filePath);
        assert.equal(lines.length, 1, "expected one line after within-batch dedupe");
        assert.equal(lines[0].session_id, "a");
        assert.equal(lines[0].message_id, "b");
      } finally {
        cleanup(tempDir);
      }
    });
  });

  describe("appendRunRecord", () => {
    it("appends one line with only allowed fields", () => {
      const { filePath, tempDir } = makeTempFile();
      try {
        appendRunRecord(filePath, {
          session_id: "s1",
          message_id: "m1",
          status: "started",
          started_at: "2026-12-18T00:00:00Z",
          items_count: 5,
          errors_count: 0,
        });
        const lines = readLines(filePath);
        assert.equal(lines.length, 1);
        const line = lines[0];
        assert.equal(line.type, "run");
        assert.equal(line.session_id, "s1");
        assert.equal(line.message_id, "m1");
        assert.equal(line.status, "started");
        assert.equal(line.started_at, "2026-12-18T00:00:00Z");
        assert.equal(line.items_count, 5);
        assert.equal(line.errors_count, 0);
        // No extra keys.
        const allowed = new Set(["type", "session_id", "message_id", "status", "started_at", "ended_at", "items_count", "errors_count"]);
        for (const k of Object.keys(line)) {
          assert.ok(allowed.has(k), `unexpected key: ${k}`);
        }
      } finally {
        cleanup(tempDir);
      }
    });

    it("rejects unknown fields with an immediate throw", () => {
      const { filePath, tempDir } = makeTempFile();
      try {
        assert.throws(
          () => appendRunRecord(filePath, { session_id: "s1", message_id: "m1", _secret: "x" }),
          (err) => {
            assert.ok(err instanceof Error);
            assert.match(err.message, /disallowed field "_secret"/);
            return true;
          }
        );
        // File must remain empty (no partial write).
        assert.equal(fs.existsSync(filePath), false);
      } finally {
        cleanup(tempDir);
      }
    });

    it("rejects fields not on the allowlist by exact match", () => {
      const { filePath, tempDir } = makeTempFile();
      try {
        assert.throws(
          () =>
            appendRunRecord(filePath, {
              session_id: "s1",
              message_id: "m1",
              items_count: 1,
              something_else: "bad",
            }),
          (err) => {
            assert.ok(err instanceof Error);
            assert.match(err.message, /disallowed field "something_else"/);
            return true;
          }
        );
      } finally {
        cleanup(tempDir);
      }
    });
  });
});
