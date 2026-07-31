#!/bin/bash
set -e

echo "=== Installing dependencies ==="
bun install

echo "=== Building with OpenNext for Cloudflare ==="
npx @opennextjs/cloudflare build

echo "=== Renaming worker.js to _worker.js ==="
mv .open-next/worker.js .open-next/_worker.js

echo "=== Patching node:sqlite references ==="
node -e "
const fs = require('fs');
const path = require('path');

function patchFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  let content = fs.readFileSync(filePath, 'utf8');
  const original = content;
  // Replace require('node:sqlite') and require(\"node:sqlite\") with a stub
  content = content.replace(/require\(['\"]node:sqlite['\"]\)/g, '{}');
  // Replace dynamic import('node:sqlite') with Promise.resolve({})
  content = content.replace(/import\(['\"]node:sqlite['\"]\)/g, 'Promise.resolve({ default: {} })');
  // Replace detectRuntimeFeatureByNodeModule for sqlite to return false
  content = content.replace(
    /runtimeFeaturesAsNodeModule\s*=\s*\[\"crypto\",\s*\"sqlite\"\]/g,
    'runtimeFeaturesAsNodeModule=[\"crypto\"]'
  );
  if (content !== original) {
    fs.writeFileSync(filePath, content);
    console.log('  Patched: ' + filePath);
  }
}

// Patch handler.mjs
const handlerPath = '.open-next/server-functions/default/handler.mjs';
patchFile(handlerPath);

// Patch _worker.js
patchFile('.open-next/_worker.js');

// Also scan for any other files containing node:sqlite
const dirs = ['.open-next/cloudflare', '.open-next/middleware', '.open-next/.build'];
dirs.forEach(dir => {
  if (!fs.existsSync(dir)) return;
  fs.readdirSync(dir, { recursive: true }).forEach(file => {
    const fullPath = path.join(dir, file);
    try {
      if (fs.statSync(fullPath).isFile() && (fullPath.endsWith('.js') || fullPath.endsWith('.mjs'))) {
        patchFile(fullPath);
      }
    } catch(e) {}
  });
});

// Patch meta.json files to remove node:sqlite external module references
// This prevents esbuild from trying to resolve node:sqlite during re-bundling
const metaFiles = [
  '.open-next/server-functions/default/handler.mjs.meta.json',
];
metaFiles.forEach(filePath => {
  if (!fs.existsSync(filePath)) return;
  try {
    let content = fs.readFileSync(filePath, 'utf8');
    const original = content;
    // Remove node:sqlite from the inputs section
    content = content.replace(/\"node:sqlite\"[^}]*?}/g, '');
    // Remove entries with path: node:sqlite
    content = content.replace(/,\s*\"node:sqlite\"\s*:\s*\{[^}]*\}/g, '');
    content = content.replace(/\"node:sqlite\"\s*:\s*\{[^}]*\},?\s*/g, '');
    if (content !== original) {
      fs.writeFileSync(filePath, content);
      console.log('  Patched meta: ' + filePath);
    }
  } catch(e) {
    console.log('  Warning: Could not patch meta file ' + filePath + ': ' + e.message);
  }
});

console.log('node:sqlite patching complete');
"

echo "=== Build complete ==="
echo "Output directory: .open-next"
echo "Worker entry: .open-next/_worker.js"
