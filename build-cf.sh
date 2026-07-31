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

# Patch node:sqlite references - Cloudflare Workers doesn't support node:sqlite
# but Prisma's runtime detection code references it, causing esbuild to fail
# during Cloudflare Pages' forced re-bundling step (which ignores no_bundle: true)
echo "=== Patching node:sqlite references ==="
find . -name '*.mjs' -exec sed -i 's/require("node:sqlite")/(()=>({}))/g' {} + 2>/dev/null || true
find . -name '*.js' -exec sed -i 's/require("node:sqlite")/(()=>({}))/g' {} + 2>/dev/null || true
echo "Patched node:sqlite references"

echo "=== Build complete ==="
