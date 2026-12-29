'use strict';

const test = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');

const { applyGroupABrainDump } = require('../src/apply-group-a-brain-dump.js');

function localToday() {
  const d = new Date();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

async function writeAndRead(entry) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'brain-dump-date-test-'));
  const prev = process.env.SECOND_BRAIN_DIR;
  process.env.SECOND_BRAIN_DIR = tmp;
  try {
    await applyGroupABrainDump(entry);
    const files = fs.readdirSync(tmp);
    assert.strictEqual(files.length, 1);
    return fs.readFileSync(path.join(tmp, files[0]), 'utf8');
  } finally {
    if (prev === undefined) delete process.env.SECOND_BRAIN_DIR;
    else process.env.SECOND_BRAIN_DIR = prev;
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

test('entry with a valid date writes that date on a Date: line', async () => {
  const body = await writeAndRead({ id: 'a1', title: 'T', source: 's', body: 'b', date: '2024-03-15' });
  assert.match(body, /^# T\nDate: 2024-03-15\n/);
});

test('entry with no date writes today as a Date: line', async () => {
  const body = await writeAndRead({ id: 'a2', title: 'T', source: 's', body: 'b' });
  assert.ok(body.includes(`Date: ${localToday()}\n`), body);
});

test('entry with a malformed date falls back to today', async () => {
  const body = await writeAndRead({ id: 'a3', title: 'T', source: 's', body: 'b', date: '2024-13-45' });
  assert.ok(body.includes(`Date: ${localToday()}\n`), body);
  assert.ok(!body.includes('2024-13-45'));
});

async function writeAndList(entry) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'brain-dump-name-test-'));
  const prev = process.env.SECOND_BRAIN_DIR;
  process.env.SECOND_BRAIN_DIR = tmp;
  try {
    await applyGroupABrainDump(entry);
    const files = fs.readdirSync(tmp);
    assert.strictEqual(files.length, 1);
    return { name: files[0], body: fs.readFileSync(path.join(tmp, files[0]), 'utf8') };
  } finally {
    if (prev === undefined) delete process.env.SECOND_BRAIN_DIR;
    else process.env.SECOND_BRAIN_DIR = prev;
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

test('impossible calendar date that matches the shape falls back to today', async () => {
  const body = await writeAndRead({ id: 'a4', title: 'T', source: 's', body: 'b', date: '2024-02-30' });
  assert.ok(body.includes(`Date: ${localToday()}\n`), body);
  assert.ok(!body.includes('2024-02-30'));
});

test('date with trailing text falls back to today', async () => {
  const body = await writeAndRead({ id: 'a5', title: 'T', source: 's', body: 'b', date: '2024-03-15x' });
  assert.ok(body.includes(`Date: ${localToday()}\n`), body);
  assert.ok(!body.includes('2024-03-15x'));
});

test('valid leap day 2024-02-29 is kept', async () => {
  const body = await writeAndRead({ id: 'a6', title: 'T', source: 's', body: 'b', date: '2024-02-29' });
  assert.match(body, /^# T\nDate: 2024-02-29\n/);
});

test('missing title renders # Untitled', async () => {
  const body = await writeAndRead({ id: 'a7', source: 's', body: 'b', date: '2024-03-15' });
  assert.ok(body.startsWith('# Untitled\n'), body);
});

test('missing source renders unknown', async () => {
  const body = await writeAndRead({ id: 'a8', title: 'T', body: 'b', date: '2024-03-15' });
  assert.ok(body.includes('> Brain-dump entry from unknown\n'), body);
});

test('slug without id names the file after the slug', async () => {
  const { name } = await writeAndList({ slug: 'my-note', title: 'T', source: 's', body: 'b' });
  assert.strictEqual(name, 'my-note.md');
});

test('no id and no slug writes untitled.md', async () => {
  const { name } = await writeAndList({ title: 'T', source: 's', body: 'b' });
  assert.strictEqual(name, 'untitled.md');
});

async function rejectsWithoutDir(value) {
  const prev = process.env.SECOND_BRAIN_DIR;
  const mdFiles = () => fs.readdirSync(process.cwd()).filter((f) => f.endsWith('.md')).sort();
  try {
    if (value === undefined) delete process.env.SECOND_BRAIN_DIR;
    else process.env.SECOND_BRAIN_DIR = value;
    const before = mdFiles();
    await assert.rejects(
      applyGroupABrainDump({ id: 'u1', title: 'T', source: 's', body: 'b' }),
      (err) => err instanceof Error && /SECOND_BRAIN_DIR is not set or empty/.test(err.message)
    );
    assert.deepStrictEqual(mdFiles(), before);
  } finally {
    if (prev === undefined) delete process.env.SECOND_BRAIN_DIR;
    else process.env.SECOND_BRAIN_DIR = prev;
  }
}

test('unset SECOND_BRAIN_DIR rejects naming the variable and writes no .md to cwd', async () => {
  await rejectsWithoutDir(undefined);
});

test('empty SECOND_BRAIN_DIR rejects naming the variable and writes no .md to cwd', async () => {
  await rejectsWithoutDir('');
});
