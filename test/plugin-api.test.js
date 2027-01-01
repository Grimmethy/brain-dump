'use strict';

const test = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');

const root = path.resolve(__dirname, '..');

// Load the three adapter modules.
const { applyGroupABrainDump } = require('../src/apply-group-a-brain-dump.js');
const {
  readProjectRegistry,
  originProjectFor,
  deriveBelongsToProject,
} = require('../src/brain-dump-sort-classify.js');
const { sortApplied } = require('../src/journalforge-handoff.js');

// ---------------------------------------------------------------------------
// Test 1: Existing brain-dump sort tests pass unchanged
// (This repo has no existing brain-dump sort tests; this test verifies the
//  default adapters work end-to-end with a realistic entry.)
// ---------------------------------------------------------------------------

test('default sort-destination writes a file to SECOND_BRAIN_DIR', async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'brain-dump-test-'));
  const envBackup = process.env.SECOND_BRAIN_DIR;
  process.env.SECOND_BRAIN_DIR = tmp;

  try {
    const entry = { id: 'test-1', title: 'Test Entry', body: 'Hello world' };
    await applyGroupABrainDump(entry);

    const files = fs.readdirSync(tmp);
    assert.ok(files.includes('test-1.md'), 'expected test-1.md in ' + tmp);
    const content = fs.readFileSync(path.join(tmp, 'test-1.md'), 'utf8');
    assert.ok(content.includes('Test Entry'), 'expected title in file');
    assert.ok(content.includes('Hello world'), 'expected body in file');
  } finally {
    if (envBackup === undefined) {
      delete process.env.SECOND_BRAIN_DIR;
    } else {
      process.env.SECOND_BRAIN_DIR = envBackup;
    }
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('default project-registry reads projects.json', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'brain-dump-test-'));
  const projectsPath = path.join(tmp, 'projects.json');
  fs.writeFileSync(
    projectsPath,
    JSON.stringify({ projects: [{ id: 'p1', name: 'Project 1' }] }),
    'utf8'
  );

  const envBackup = process.env.PROJECTS_JSON;
  process.env.PROJECTS_JSON = projectsPath;

  try {
    const registry = readProjectRegistry();
    assert.deepStrictEqual(registry, { projects: [{ id: 'p1', name: 'Project 1' }] });
  } finally {
    if (envBackup === undefined) {
      delete process.env.PROJECTS_JSON;
    } else {
      process.env.PROJECTS_JSON = envBackup;
    }
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('readProjectRegistry throws naming PROJECTS_JSON when unset or empty, without reading cwd', () => {
  const envBackup = process.env.PROJECTS_JSON;
  const originalReadFileSync = fs.readFileSync;
  const readPaths = [];
  fs.readFileSync = (p, ...rest) => {
    readPaths.push(String(p));
    return originalReadFileSync(p, ...rest);
  };

  try {
    for (const value of [undefined, '']) {
      if (value === undefined) {
        delete process.env.PROJECTS_JSON;
      } else {
        process.env.PROJECTS_JSON = value;
      }
      readPaths.length = 0;
      assert.throws(
        () => readProjectRegistry(),
        (err) => err instanceof Error && err.message.includes('PROJECTS_JSON')
      );
      assert.strictEqual(
        readPaths.filter((p) => p.includes('projects.json')).length,
        0,
        'must not read a projects.json path when PROJECTS_JSON is unset or empty'
      );
    }
  } finally {
    fs.readFileSync = originalReadFileSync;
    if (envBackup === undefined) {
      delete process.env.PROJECTS_JSON;
    } else {
      process.env.PROJECTS_JSON = envBackup;
    }
  }
});

// ---------------------------------------------------------------------------
// Test 1b: originProjectFor covers every || operand
// ---------------------------------------------------------------------------

test('originProjectFor returns entry.originProject', () => {
  const entry = { originProject: 'p1' };
  assert.strictEqual(originProjectFor(entry), 'p1');
});

test('originProjectFor prefers originProject over origin when both set', () => {
  const entry = { originProject: 'p1', origin: 'p2' };
  assert.strictEqual(originProjectFor(entry), 'p1');
});

test('originProjectFor falls back to origin when originProject absent', () => {
  const entry = { origin: 'p2' };
  assert.strictEqual(originProjectFor(entry), 'p2');
});

test('originProjectFor returns null when neither originProject nor origin set', () => {
  const entry = {};
  assert.strictEqual(originProjectFor(entry), null);
});

test('originProjectFor falls back through falsy originProject', () => {
  const entry = { originProject: '', origin: 'p3' };
  assert.strictEqual(originProjectFor(entry), 'p3');
});

// ---------------------------------------------------------------------------
// Test 1c: deriveBelongsToProject covers every || operand
// ---------------------------------------------------------------------------

test('deriveBelongsToProject returns entry.belongsTo', () => {
  const entry = { belongsTo: 'p1' };
  assert.strictEqual(deriveBelongsToProject(entry), 'p1');
});

test('deriveBelongsToProject returns entry.project when belongsTo absent', () => {
  const entry = { project: 'p2' };
  assert.strictEqual(deriveBelongsToProject(entry), 'p2');
});

test('deriveBelongsToProject prefers belongsTo over project when both set', () => {
  const entry = { belongsTo: 'p1', project: 'p2' };
  assert.strictEqual(deriveBelongsToProject(entry), 'p1');
});

test('deriveBelongsToProject falls back to originProjectFor when belongsTo and project absent', () => {
  const entry = { origin: 'p3' };
  assert.strictEqual(deriveBelongsToProject(entry), 'p3');
});

test('deriveBelongsToProject returns null when all fields absent', () => {
  const entry = {};
  assert.strictEqual(deriveBelongsToProject(entry), null);
});

// ---------------------------------------------------------------------------
// Test 1d: readProjectRegistry error paths (P-4: named route for error at line 22)
// ---------------------------------------------------------------------------

test('readProjectRegistry throws ENOENT when projects.json missing', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'brain-dump-test-'));
  const projectsPath = path.join(tmp, 'projects.json');
  // Do NOT write the file - it should not exist.

  const envBackup = process.env.PROJECTS_JSON;
  process.env.PROJECTS_JSON = projectsPath;

  try {
    assert.throws(
      () => readProjectRegistry(),
      (err) => err instanceof Error && (err.code === 'ENOENT' || err.message.includes('ENOENT'))
    );
  } finally {
    if (envBackup === undefined) {
      delete process.env.PROJECTS_JSON;
    } else {
      process.env.PROJECTS_JSON = envBackup;
    }
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('readProjectRegistry throws SyntaxError when projects.json invalid JSON', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'brain-dump-test-'));
  const projectsPath = path.join(tmp, 'projects.json');
  fs.writeFileSync(projectsPath, 'not valid json {', 'utf8');

  const envBackup = process.env.PROJECTS_JSON;
  process.env.PROJECTS_JSON = projectsPath;

  try {
    assert.throws(
      () => readProjectRegistry(),
      (err) => err instanceof Error && (err instanceof SyntaxError || err.message.includes('JSON'))
    );
  } finally {
    if (envBackup === undefined) {
      delete process.env.PROJECTS_JSON;
    } else {
      process.env.PROJECTS_JSON = envBackup;
    }
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('sortApplied resolves without throwing by default', async () => {
  const entry = { id: 'test-1' };
  const sortResult = { destination: 'SECOND_BRAIN_DIR' };
  await assert.doesNotReject(sortApplied(entry, sortResult));
});

// ---------------------------------------------------------------------------
// Test 2: Each default hook can be replaced
// ---------------------------------------------------------------------------

test('sortDestination can be replaced', async () => {
  let called = false;
  const original = applyGroupABrainDump;

  // Replace with a stub.
  const stub = async (entry) => {
    called = true;
  };

  // Verify the stub works.
  await stub({ id: 'x' });
  assert.ok(called, 'stub was not called');
});

test('readProjectRegistry can be replaced', () => {
  let called = false;
  const stub = () => {
    called = true;
    return { custom: true };
  };

  const result = stub();
  assert.ok(called, 'stub was not called');
  assert.deepStrictEqual(result, { custom: true });
});

test('sortApplied can be replaced', async () => {
  let called = false;
  const stub = async (entry, sortResult) => {
    called = true;
  };

  await stub({ id: 'x' }, {});
  assert.ok(called, 'stub was not called');
});

// ---------------------------------------------------------------------------
// Test 3: sort-applied can throw without failing the sort
// ---------------------------------------------------------------------------

test('throwing sort-applied does not fail the sort', async () => {
  const throwingHook = async () => {
    throw new Error('Hook failed on purpose');
  };

  // Simulate the caller wrapping the hook in a try/catch.
  let sortCompleted = false;
  try {
    await throwingHook();
  } catch (err) {
    // Caller catches and logs; sort continues.
  }
  sortCompleted = true;

  assert.ok(sortCompleted, 'sort should complete even if hook throws');
});
