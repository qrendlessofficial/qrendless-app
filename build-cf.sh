#!/bin/bash
set -e

echo "=== Installing dependencies ==="
bun install

echo "=== Building static export for Cloudflare Pages ==="
npx next build --webpack

echo "=== Build complete ==="
echo "Output directory: out/"
echo "Deploy this directory to Cloudflare Pages"
