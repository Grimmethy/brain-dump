# Codebase Map

Where each file of brain-dump is, and what it is for. Written once by the wiki index from git's file list; add or correct
rows by hand. The last column of each table, Context, holds wiki links only.

## Section 1 — root folder

| File | What it is for | Context |
|---|---|---|
| `AGENTS.md` | The file defines four agent operating rules checked by tests and human review. | [[doc/index/brain-dump-root]] |
| `CONTEXT.md` | A glossary listing nine terms, each marked as needing confirmation by the owner. | [[doc/index/brain-dump-root]] |
| `README.md` | A small project with test instructions, configuration docs, a glossary, and placeholder data only. | [[doc/index/brain-dump-root]] |
| `package.json` | The file defines a Node.js package named brain-dump with a test script running node --test on the tests directory. | [[doc/index/brain-dump-root]] |

## Section 2 — `adapters/`

| File | What it is for | Context |
|---|---|---|
| `adapters/.gitkeep` | an empty file | [[doc/index/brain-dump-adapters]] |

## Section 3 — `docs/`

| File | What it is for | Context |
|---|---|---|
| `docs/CONFIG.md` | It lists six external configuration settings with their source, type, default, and example values. | [[doc/index/brain-dump-docs]] |
| `docs/PLUGIN_API.md` | It describes hook points, their defaults, replacement, and testing for a brain-dump sort pipeline. | [[doc/index/brain-dump-docs]] |

## Section 4 — `plugin/`

| File | What it is for | Context |
|---|---|---|
| `plugin/register.js` | It is a plugin registration entry point that currently exports nothing and awaits later wiring. | [[doc/index/brain-dump-plugin]] |

## Section 5 — `service/`

| File | What it is for | Context |
|---|---|---|
| `service/.gitkeep` | an empty file | [[doc/index/brain-dump-service]] |

## Section 6 — `sorter/`

| File | What it is for | Context |
|---|---|---|
| `sorter/.gitkeep` | an empty file | [[doc/index/brain-dump-sorter]] |

## Section 7 — `src/`

| File | What it is for | Context |
|---|---|---|
| `src/apply-group-a-brain-dump.js` | It exports a function that writes a markdown file containing a brain-dump entry to a directory specified by an environment variable. | [[doc/index/brain-dump-src]] |
| `src/brain-dump-sort-classify.js` | It exports three functions that read a projects.json file and derive project metadata from brain-dump entries. | [[doc/index/brain-dump-src]] |
| `src/journalforge-handoff.js` | It exports a default no-op sortApplied function that receives an entry and sortResult. | [[doc/index/brain-dump-src]] |

## Section 8 — `src/intake/`

| File | What it is for | Context |
|---|---|---|
| `src/intake/cletus-source.js` | It exports an async function that fetches Cletus session candidates from an admin endpoint and returns items and a skipped count. | [[doc/index/brain-dump-src-intake]] |
| `src/intake/intake-ledger.js` | It defines three Node.js functions for reading, appending items, and appending run records to a JSONL file. | [[doc/index/brain-dump-src-intake]] |

## Section 9 — `test/`

| File | What it is for | Context |
|---|---|---|
| `test/cletus-source.test.js` | Tests for fetchCletusSessions using node:test with a stubbed HTTP client verifying response handling and error cases. | [[doc/index/brain-dump-test]] |
| `test/intake-ledger.test.js` | It contains Node.js tests using node:test for loadKeys, appendItems, and appendRunRecord functions. | [[doc/index/brain-dump-test]] |
| `test/plugin-api.test.js` | It tests default brain-dump sort adapters, their replaceability, and sort-applied error handling. | [[doc/index/brain-dump-test]] |

## Section 10 — `tests/`

| File | What it is for | Context |
|---|---|---|
| `tests/hygiene.test.js` | Tests that required files exist, no file contains emails or long digit runs, and docs/CONFIG.md has six headings. | [[doc/index/brain-dump-tests]] |

## Section 11 — `ui/`

| File | What it is for | Context |
|---|---|---|
| `ui/.gitkeep` | an empty file | [[doc/index/brain-dump-ui]] |
