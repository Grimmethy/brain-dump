'use strict';

/**
 * Default sort-destination adapter: writes a brain-dump entry to
 * SECOND_BRAIN_DIR (today's behaviour).
 *
 * Replace this module to route brain-dumps elsewhere (Feature Forge,
 * a vault note path of your own, etc.). The hook contract is:
 *   - Receives the full entry object.
 *   - Resolves to undefined on success.
 *   - Throws on failure; the caller MUST NOT swallow.
 */

const fs = require('node:fs/promises');
const path = require('node:path');

function localDate(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function isValidDate(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [y, m, d] = s.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

async function applyGroupABrainDump(entry) {
  const dest = process.env.SECOND_BRAIN_DIR;
  if (!dest) {
    throw new Error('SECOND_BRAIN_DIR is not set or empty; set it to the directory brain-dump entries are written to');
  }
  await fs.mkdir(dest, { recursive: true });
  const file = path.join(dest, `${entry.id || entry.slug || 'untitled'}.md`);
  const date = isValidDate(entry.date) ? entry.date : localDate();
  const body = [
    `# ${entry.title || 'Untitled'}`,
    `Date: ${date}`,
    '',
    `> Brain-dump entry from ${entry.source || 'unknown'}`,
    '',
    entry.body || '',
    '',
  ].join('\n');
  await fs.writeFile(file, body, 'utf8');
}

module.exports = { applyGroupABrainDump };
