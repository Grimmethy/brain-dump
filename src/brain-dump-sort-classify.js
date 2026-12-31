'use strict';

/**
 * Default project-registry adapter: reads projects.json and derives
 * project metadata for a brain-dump entry.
 *
 * Replace this module to route project lookups elsewhere (Feature Forge
 * API, a remote registry, etc.). The hook contract is:
 *   - readProjectRegistry() returns the raw registry object.
 *   - originProjectFor(entry) returns the originating project id.
 *   - deriveBelongsToProject(entry) returns the project the entry belongs to.
 *   - All functions resolve to undefined or a string on success.
 *   - Throw on failure; the caller MUST NOT swallow.
 */

const fs = require('node:fs');
const path = require('node:path');

function readProjectRegistry() {
  const projectsPath = process.env.PROJECTS_JSON;
  if (!projectsPath) {
    throw new Error('PROJECTS_JSON is not set or empty; set it to the path of the project registry file');
  }
  const raw = fs.readFileSync(projectsPath, 'utf8');
  return JSON.parse(raw);
}

function originProjectFor(entry) {
  return entry.originProject || entry.origin || null;
}

function deriveBelongsToProject(entry) {
  return entry.belongsTo || entry.project || originProjectFor(entry);
}

module.exports = { readProjectRegistry, originProjectFor, deriveBelongsToProject };
