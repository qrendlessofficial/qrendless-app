#!/usr/bin/env node
/**
 * Generates /public/version.json with a build timestamp.
 * This file is fetched by SWUpdateNotifier to detect new deploys
 * EVEN when the Service Worker hasn't updated yet (e.g., on mobile
 * PWAs where the SW update check is slow or delayed).
 *
 * The file is small (~50 bytes) and fetched with cache: no-store,
 * so it's a reliable way to detect new deploys instantly.
 */
const fs = require('fs');
const path = require('path');

const version = {
  buildId: Date.now().toString(36) + Math.random().toString(36).slice(2, 8),
  timestamp: Date.now(),
  version: new Date().toISOString(),
};

const outputPath = path.join(process.cwd(), 'public', 'version.json');
fs.writeFileSync(outputPath, JSON.stringify(version, null, 2));

console.log('[version] Generated version.json:', version.version);
