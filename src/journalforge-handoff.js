'use strict';

/**
 * Default sort-applied hook: fires a journalforge handoff after a
 * brain-dump sort is applied.
 *
 * Replace this module to route post-sort notifications elsewhere
 * (Feature Forge webhook, a local queue, etc.). The hook contract is:
 *   - Receives (entry, sortResult).
 *   - Resolves to undefined on success.
 *   - NEVER throws; errors are caught and logged by the caller.
 *   - Best-effort: the sort must complete even if this hook fails.
 */

async function sortApplied(entry, sortResult) {
  // Default no-op: the entry has been sorted; nothing to hand off.
  // Replace with a journalforge call, Feature Forge webhook, etc.
  return undefined;
}

module.exports = { sortApplied };
