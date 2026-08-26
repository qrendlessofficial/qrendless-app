#!/usr/bin/env bash
# ═══════════════════════════════════════════════════════════════
# QRForge PRO — Full Project Restore Script
# This script restores the entire project from the git bundle
# ═══════════════════════════════════════════════════════════════
set -e

PROJECT_DIR="my-project"
BUNDLE_FILE="my-project-git-bundle.bundle"

echo "🚀 QRForge PRO — Project Restore"
echo "================================="

# Step 1: Clone from bundle
if [ -f "$BUNDLE_FILE" ]; then
  echo "📦 Restoring from git bundle..."
  git clone "$BUNDLE_FILE" "$PROJECT_DIR" 2>/dev/null || {
    echo "⚠️  Directory may already exist, trying to pull..."
    cd "$PROJECT_DIR" && git pull 2>/dev/null || true
  }
else
  echo "❌ Bundle file not found: $BUNDLE_FILE"
  exit 1
fi

cd "$PROJECT_DIR"

# Step 2: Install dependencies
echo "📥 Installing dependencies with bun..."
bun install 2>&1

# Step 3: Generate Prisma client
echo "🗄️  Generating Prisma client..."
bun run db:push 2>&1 || true
bun run db:generate 2>&1 || true

# Step 4: Start dev server
echo "🔥 Starting development server on port 3000..."
bun run dev &

echo ""
echo "✅ Project restored successfully!"
echo "🌐 Open http://localhost:3000 to see your QR Forge app"
echo ""
echo "To stop the server: kill \$(lsof -t -i:3000)"

