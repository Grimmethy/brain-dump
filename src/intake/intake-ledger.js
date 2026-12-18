// intake-ledger.js — append-only JSONL reader/writer for the Cletus intake state file.
//
// Schema:
//   Item line:  {"type":"item","session_id":...,"message_id":...,...}
//     Key for dedupe: `${session_id}|${message_id}`
//   Run record line: {"type":"run",...}
//     Strict allowlist: session_id, message_id, status, started_at, ended_at, items_count, errors_count
//     Any other field throws immediately, before any write.

import fs from "node:fs";
import path from "node:path";

const ALLOWED_RUN_KEYS = new Set([
  "session_id",
  "message_id",
  "status",
  "started_at",
  "ended_at",
  "items_count",
  "errors_count",
]);

/**
 * Load all "session_id|message_id" keys for existing item lines.
 *
 * - If `path` does not exist, returns an empty Set.
 * - Parses each line as JSON; throws on malformed JSON with path + line number.
 * - Only lines with `type === "item"` contribute keys. Run records and unknown
 *   types are ignored.
 *
 * @param {string} filePath
 * @returns {Set<string>}
 */
export function loadKeys(filePath) {
  const keys = new Set();

  let content;
  try {
    content = fs.readFileSync(filePath, "utf8");
  } catch (err) {
    if (err.code === "ENOENT") {
      return keys;
    }
    throw err;
  }

  const lines = content.split("\n");
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.trim() === "") continue;

    let parsed;
    try {
      parsed = JSON.parse(line);
    } catch (parseErr) {
      throw new Error(
        `${filePath}: invalid JSON at line ${i + 1}: ${parseErr.message}`
      );
    }

    if (parsed && parsed.type === "item") {
      const key = `${parsed.session_id}|${parsed.message_id}`;
      keys.add(key);
    }
  }

  return keys;
}

/**
 * Append each item as a status:"new" line.
 *
 * - Dedupes against existing keys in the ledger AND within the batch.
 * - Preserves all original item fields plus adds `type: "item"` and `status: "new"`.
 * - If `path` does not exist, creates it.
 *
 * @param {string} filePath
 * @param {Array<object>} items
 */
export function appendItems(filePath, items) {
  const existingKeys = loadKeys(filePath);

  const batchSeen = new Set();
  const kept = [];

  for (const item of items) {
    const key = `${item.session_id}|${item.message_id}`;

    // Skip if already in ledger or already seen in this batch.
    if (existingKeys.has(key) || batchSeen.has(key)) {
      continue;
    }
    batchSeen.add(key);

    kept.push({ ...item, type: "item", status: "new" });
  }

  if (kept.length === 0) return;

  const lines = kept.map((item) => JSON.stringify(item));
  const data = lines.join("\n") + "\n";
  fs.appendFileSync(filePath, data, { encoding: "utf8" });
}

/**
 * Append one run record line.
 *
 * - Strict allowlist: only the seven allowed fields enter the ledger.
 * - Throws immediately (before any write) if any unknown field is present.
 * - The thrown error names the disallowed field.
 *
 * @param {string} filePath
 * @param {object} record
 */
export function appendRunRecord(filePath, record) {
  // Validate before writing — reject unknown fields immediately.
  for (const key of Object.keys(record)) {
    if (!ALLOWED_RUN_KEYS.has(key)) {
      throw new Error(
        `appendRunRecord: disallowed field "${key}"`
      );
    }
  }

  // Build the line with only allowed fields plus the type marker.
  const line = { type: "run" };
  for (const key of ALLOWED_RUN_KEYS) {
    if (record[key] !== undefined) {
      line[key] = record[key];
    }
  }

  fs.appendFileSync(filePath, JSON.stringify(line) + "\n", {
    encoding: "utf8",
  });
}
