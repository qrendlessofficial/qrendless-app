#!/bin/bash
set -e

echo "=== Installing dependencies ==="
bun install

echo "=== Building with OpenNext for Cloudflare ==="
npx @opennextjs/cloudflare build

echo "=== Deploying to Cloudflare Workers ==="
npx wrangler deploy

echo "=== Deploy complete ==="
