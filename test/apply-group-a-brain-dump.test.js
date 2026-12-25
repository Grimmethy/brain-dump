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
