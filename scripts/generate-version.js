#!/usr/bin/env node
/**
 * Generates /public/version.json — P2 sanitised build artifact.
 *
 * HISTORY / WHY {"v":1} ONLY (master prompt P2):
 *   This file previously leaked a per-build `buildId` + wall-clock
 *   `timestamp` + ISO `version` string. That is a deploy fingerprint:
 *   every visitor could be correlated against a specific build, and the
 *   values added zero security value.
 *
 *   The PWA update consumers degrade gracefully without them:
 *     - public/update-guard.js  → `if (!sig) return;` → toast retires
 *       (it was toast-only and never auto-reloaded; HTML is no-cache
 *       revalidated and the SW is NetworkFirst, so freshness is unaffected).
 *     - public/sw.js            → readBuild() now falls back to the fixed
 *       namespace 'stable'; old build-scoped caches are purged exactly once
 *       on the first activation after this change, then the SW stops
 *       rotating (static assets are content-hashed + immutable, HTML is
 *       network-first — rotation is no longer needed).
 *
 * DETERMINISTIC: the output is byte-identical on every build, so the
 * committed file and the deployed file never differ and no build metadata
 * is exposed.
 */
const fs = require('fs');
const path = require('path');

const version = { v: 1 };

const outputPath = path.join(process.cwd(), 'public', 'version.json');
fs.writeFileSync(outputPath, JSON.stringify(version) + '\n');

console.log('[version] version.json = {"v":1} (sanitised, no buildId/timestamp)');
