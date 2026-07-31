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
  content = content.replace(/require\(['\"]node:sqlite['\"]\)/g, '{}');
  content = content.replace(/import\(['\"]node:sqlite['\"]\)/g, 'Promise.resolve({ default: {} })');
  content = content.replace(
    /runtimeFeaturesAsNodeModule\s*=\s*\[\"crypto\",\s*\"sqlite\"\]/g,
    'runtimeFeaturesAsNodeModule=[\"crypto\"]'
  );
  if (content !== original) {
    fs.writeFileSync(filePath, content);
    console.log('  Patched: ' + filePath);
  }
}

const handlerPath = '.open-next/server-functions/default/handler.mjs';
patchFile(handlerPath);
patchFile('.open-next/_worker.js');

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

// Patch meta.json to remove node:sqlite references
const metaFiles = ['.open-next/server-functions/default/handler.mjs.meta.json'];
metaFiles.forEach(filePath => {
  if (!fs.existsSync(filePath)) return;
  try {
    let content = fs.readFileSync(filePath, 'utf8');
    const original = content;
    content = content.replace(/\"node:sqlite\"[^}]*?}/g, '');
    content = content.replace(/,\s*\"node:sqlite\"\s*:\s*\{[^}]*\}/g, '');
    content = content.replace(/\"node:sqlite\"\s*:\s*\{[^}]*\},?\s*/g, '');
    if (content !== original) {
      fs.writeFileSync(filePath, content);
      console.log('  Patched meta: ' + filePath);
    }
  } catch(e) {
    console.log('  Warning: Could not patch meta file: ' + e.message);
  }
});

console.log('node:sqlite patching complete');
"

echo "=== Deploying with wrangler pages deploy (respects no_bundle) ==="
# Deploy directly using wrangler pages deploy which respects no_bundle: true
# This avoids the Git integration's forced esbuild re-bundling that exceeds the 3 MiB limit
if [ -n "$CLOUDFLARE_API_TOKEN" ]; then
  npx wrangler pages deploy .open-next --project-name=qrendless-app --branch=main
  echo "=== Deploy via wrangler pages deploy complete ==="
else
  echo "WARNING: CLOUDFLARE_API_TOKEN not set. Skipping direct deployment."
  echo "The Git integration will attempt deployment, but it will likely fail due to the 3 MiB size limit."
  echo "Please set CLOUDFLARE_API_TOKEN in your Cloudflare Pages environment variables."
fi

echo "=== Build complete ==="
echo "Output directory: .open-next"
echo "Worker entry: .open-next/_worker.js"
