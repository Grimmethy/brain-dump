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

const SECOND_BRAIN_DIR = process.env.SECOND_BRAIN_DIR || './second-brain';

async function applyGroupABrainDump(entry) {
  const dest = process.env.SECOND_BRAIN_DIR || SECOND_BRAIN_DIR;
  await fs.mkdir(dest, { recursive: true });
  const file = path.join(dest, `${entry.id || entry.slug || 'untitled'}.md`);
  const body = [
    `# ${entry.title || 'Untitled'}`,
    '',
    `> Brain-dump entry from ${entry.source || 'unknown'}`,
    '',
    entry.body || '',
    '',
  ].join('\n');
  await fs.writeFile(file, body, 'utf8');
}

module.exports = { applyGroupABrainDump };
