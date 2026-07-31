#!/bin/bash
set -e

echo "=== Installing dependencies ==="
bun install

echo "=== Building with OpenNext for Cloudflare ==="
npx @opennextjs/cloudflare build

echo "=== Post-processing build output ==="
cd .open-next

# Rename worker.js to _worker.js for Cloudflare Pages
if [ -f worker.js ]; then
  mv worker.js _worker.js
  echo "Renamed worker.js -> _worker.js"
fi

# Flatten assets directory
if [ -d assets ]; then
  cp -r assets/* . 2>/dev/null || true
  echo "Flattened assets directory"
fi

# Patch node:sqlite references using Node.js script
# Cloudflare Pages' Git integration ignores no_bundle: true and re-bundles
# _worker.js with esbuild, which fails on node:sqlite references.
cd ..
echo "=== Patching node:sqlite references ==="
node patch-node-sqlite.mjs .open-next
echo "=== Patching complete ==="

echo "=== Build complete ==="
