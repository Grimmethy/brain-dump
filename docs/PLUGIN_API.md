# Plugin API

This document describes the hook points exposed by the brain-dump sort pipeline in agent-manager. Each hook has a default implementation that reflects today's behaviour; you can replace any hook with your own adapter module.

## Hook Points

### `sortDestination(entry)`

Writes the brain-dump entry to its destination (e.g. SECOND_BRAIN_DIR, a vault note, Feature Forge).

- **Default:** Writes to the directory named by `SECOND_BRAIN_DIR` as a markdown file. `SECOND_BRAIN_DIR` is required and has no default; when it is unset or empty the hook throws an error that names the variable.
- **Contract:** Can be replaced with a custom implementation. Throws on failure; the caller does not swallow.

### `readProjectRegistry()`

Returns the raw project registry object (e.g. parsed `projects.json`).

- **Default:** Reads the file at the path named by `PROJECTS_JSON`. `PROJECTS_JSON` is required and has no default; when it is unset or empty the hook throws an error that names the variable, and does not read from the working directory.
- **Contract:** Can be replaced with a custom implementation (e.g. Feature Forge API, remote registry).

### `originProjectFor(entry)`

Returns the originating project id for a brain-dump entry.

- **Default:** Reads `entry.originProject` or `entry.origin`.
- **Contract:** Can be replaced with a custom implementation.

### `deriveBelongsToProject(entry)`

Returns the project the entry belongs to (may differ from origin).

- **Default:** Reads `entry.belongsTo` or `entry.project`, falling back to `originProjectFor(entry)`.
- **Contract:** Can be replaced with a custom implementation.

### `sortApplied(entry, sortResult)`

Fired once after a brain-dump sort is applied, passing the entry and the sort result.

- **Default:** No-op (replaced by a journalforge handoff in the full feature).
- **Contract:**
  - Can be replaced with a custom implementation.
  - **Never throws.** Errors are caught and logged; the sort completes regardless.
  - Best-effort: the sort must not fail because of this hook.

## Replacing a Hook

To replace a hook, export a module with the same function signature and register it in the hook registry (see agent-manager docs for registration details). The default implementations are in:

- `src/apply-group-a-brain-dump.js` (sort-destination)
- `src/brain-dump-sort-classify.js` (project-registry)
- `src/journalforge-handoff.js` (sort-applied)

## Testing

Tests verifying the hook contract live in `test/plugin-api.test.js`. They cover:

1. Existing brain-dump sort tests pass unchanged.
2. Each default hook can be replaced.
3. A throwing `sort-applied` hook does not fail the sort.
