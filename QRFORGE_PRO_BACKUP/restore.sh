#!/bin/bash
# ═══════════════════════════════════════════════════════════════════════════
# QRForge PRO — Full Project Restore Script
# ═══════════════════════════════════════════════════════════════════════════
# Usage: chmod +x restore.sh && ./restore.sh
# This script restores the entire QRForge PRO project from the backup.
# ═══════════════════════════════════════════════════════════════════════════

set -e

BACKUP_DIR="QRFORGE_PRO_BACKUP"
PROJECT_DIR="."

echo "🔧 QRForge PRO — Restoring project from backup..."
echo "   Backup: $BACKUP_DIR"
echo "   Target: $PROJECT_DIR"
echo ""

# 1. Restore config files
echo "📦 Restoring configuration files..."
cp "$BACKUP_DIR/config/package.json" "$PROJECT_DIR/package.json"
cp "$BACKUP_DIR/config/next.config.ts" "$PROJECT_DIR/next.config.ts"
cp "$BACKUP_DIR/config/tsconfig.json" "$PROJECT_DIR/tsconfig.json"
cp "$BACKUP_DIR/config/tailwind.config.ts" "$PROJECT_DIR/tailwind.config.ts"
cp "$BACKUP_DIR/config/components.json" "$PROJECT_DIR/components.json"

# 2. Restore app files
echo "📦 Restoring app files..."
mkdir -p "$PROJECT_DIR/src/app/api/scan"
cp "$BACKUP_DIR/app/page.tsx" "$PROJECT_DIR/src/app/page.tsx"
cp "$BACKUP_DIR/app/layout.tsx" "$PROJECT_DIR/src/app/layout.tsx"
cp "$BACKUP_DIR/app/globals.css" "$PROJECT_DIR/src/app/globals.css"
cp "$BACKUP_DIR/app/api/route.ts" "$PROJECT_DIR/src/app/api/route.ts"
cp "$BACKUP_DIR/app/api/scan/route.ts" "$PROJECT_DIR/src/app/api/scan/route.ts"

# 3. Restore lib files
echo "📦 Restoring lib files..."
mkdir -p "$PROJECT_DIR/src/lib"
cp "$BACKUP_DIR/lib/"*.ts "$PROJECT_DIR/src/lib/"

# 4. Restore QR components
echo "📦 Restoring QR components..."
mkdir -p "$PROJECT_DIR/src/components/qr"
cp "$BACKUP_DIR/components/qr/"*.tsx "$PROJECT_DIR/src/components/qr/"

# 5. Restore QR Protect components
echo "📦 Restoring QR Protect components..."
mkdir -p "$PROJECT_DIR/src/components/qr-protect"
cp "$BACKUP_DIR/components/qr-protect/"*.tsx "$PROJECT_DIR/src/components/qr-protect/"

# 6. Restore shared components
echo "📦 Restoring shared components..."
mkdir -p "$PROJECT_DIR/src/components/shared"
cp "$BACKUP_DIR/components/shared/"*.tsx "$PROJECT_DIR/src/components/shared/"

# 7. Restore hooks
echo "📦 Restoring hooks..."
mkdir -p "$PROJECT_DIR/src/hooks"
cp "$BACKUP_DIR/hooks/"*.ts "$PROJECT_DIR/src/hooks/"

# 8. Restore workers
echo "📦 Restoring workers..."
mkdir -p "$PROJECT_DIR/src/workers"
cp "$BACKUP_DIR/workers/"*.ts "$PROJECT_DIR/src/workers/"

# 9. Restore public files
echo "📦 Restoring public files..."
mkdir -p "$PROJECT_DIR/public"
cp "$BACKUP_DIR/public/"* "$PROJECT_DIR/public/" 2>/dev/null || true

# 10. Restore prisma
echo "📦 Restoring prisma schema..."
mkdir -p "$PROJECT_DIR/prisma"
cp "$BACKUP_DIR/prisma/schema.prisma" "$PROJECT_DIR/prisma/schema.prisma"

echo ""
echo "✅ All files restored successfully!"
echo ""
echo "📋 Next steps:"
echo "   1. bun install"
echo "   2. bun run db:push"
echo "   3. bun run dev"
echo ""
