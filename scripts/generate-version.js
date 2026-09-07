#!/usr/bin/env node
/**
 * Generates /public/version.json with a build timestamp + major version.
 *
 * MAJOR VERSION SYSTEM (like Twitter/X, Instagram):
 *   - majorVersion: Increment manually for BIG updates (new features, UI changes)
 *   - buildId: Auto-generated per build (changes every deploy)
 *
 * PWA Update Behavior:
 *   - majorVersion SAME → SILENT background update (no popup, no annoyance)
 *   - majorVersion CHANGED → Show update notification banner
 *
 * Usage:
 *   - Daily pushes (bug fixes, content): Don't change majorVersion → silent update
 *   - Big rollout (new features): Change MAJOR_VERSION below → show notification
 */
const fs = require('fs');
const path = require('path');

// ═══ MAJOR VERSION ═════════════════════════════════════════════════════════
// Increment this number ONLY for major updates (new features, big UI changes).
// Daily pushes (bug fixes, blog posts, content) = DON'T change this number.
// PWA users will get silent background updates for same majorVersion.
// ═══════════════════════════════════════════════════════════════════════════
const MAJOR_VERSION = 1;

const version = {
  buildId: Date.now().toString(36) + Math.random().toString(36).slice(2, 8),
  timestamp: Date.now(),
  version: new Date().toISOString(),
  majorVersion: MAJOR_VERSION,
};

const outputPath = path.join(process.cwd(), 'public', 'version.json');
fs.writeFileSync(outputPath, JSON.stringify(version, null, 2));

console.log('[version] Generated version.json:', version.version, '| majorVersion:', MAJOR_VERSION);
