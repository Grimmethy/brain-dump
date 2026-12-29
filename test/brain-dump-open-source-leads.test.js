'use strict';

// Format check for docs/leads/brain-dump-open-source-leads.md.
// Each lead line under "## Leads" must carry a GitHub URL, a license
// statement, and a last-pushed date. Pure file read; no network.

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const DOC = path.join(__dirname, '..', 'docs', 'leads', 'brain-dump-open-source-leads.md');

function readLeadLines(text) {
  const lines = text.split('\n');
  const start = lines.indexOf('## Leads');
  assert.notEqual(start, -1, 'doc must keep a "## Leads" heading');
  const leads = [];
  for (let i = start + 1; i < lines.length; i++) {
    if (lines[i].startsWith('## ')) break;
    if (lines[i].startsWith('- https://github.com/')) leads.push(lines[i]);
  }
  return leads;
}

describe('docs/leads/brain-dump-open-source-leads.md', () => {
  const text = fs.readFileSync(DOC, 'utf8');
  const leads = readLeadLines(text);

  it('has at least one lead line under ## Leads', () => {
    assert.ok(leads.length >= 1, 'expected at least one lead line');
  });

  it('gives every lead a GitHub repository URL', () => {
    for (const line of leads) {
      assert.match(line, /^- https:\/\/github\.com\/[^\s/]+\/[^\s/]+ — /, `missing GitHub URL: ${line}`);
    }
  });

  it('states a license for every lead', () => {
    for (const line of leads) {
      assert.match(line, /MIT licensed|no license listed/, `missing license statement: ${line}`);
    }
  });

  it('gives every lead a last-pushed date in YYYY-MM-DD form', () => {
    for (const line of leads) {
      assert.match(line, /last pushed \d{4}-\d{2}-\d{2}\./, `missing last-pushed date: ${line}`);
    }
  });

  it('keeps the search-status and relevance caveats', () => {
    assert.match(text, /\*\*Status: search incomplete\.\*\*/);
    assert.match(text, /\*\*Relevance definition used/);
  });
});
