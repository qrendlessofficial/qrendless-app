#!/bin/bash
#
# QREndlessPro QR Tools — WordPress Plugin SVN Upload Script
# ============================================================
# This script uploads the plugin to the WordPress.org Plugin Directory via SVN.
#
# PREREQUISITES:
#   1. Install SVN:  sudo apt install subversion  (or brew install subversion on Mac)
#   2. Set your SVN password at: https://wordpress.org/support/wp-admin/profile.php
#      (WordPress.org → Profile → Account & Security → Set SVN Credentials)
#   3. Run this script from the svn-upload/ directory:
#      cd svn-upload && bash upload-to-svn.sh
#
# SVN DETAILS:
#   SVN URL:  https://plugins.svn.wordpress.org/qrendlesspro-qr-tools
#   Username: qrendlesspro
#   Public URL: https://wordpress.org/plugins/qrendlesspro-qr-tools

SVN_URL="https://plugins.svn.wordpress.org/qrendlesspro-qr-tools"
SVN_USER="qrendlesspro"
PLUGIN_VERSION="1.0.2"

echo "╔══════════════════════════════════════════════════════════╗"
echo "║  QREndlessPro QR Tools — SVN Upload Script               ║"
echo "║  Version: $PLUGIN_VERSION                                          ║"
echo "╚══════════════════════════════════════════════════════════╝"
echo ""

# Step 1: Checkout the SVN repository (creates a local working copy)
echo "📦 Step 1/5: Checking out SVN repository..."
svn co "$SVN_URL" qrendlesspro-qr-tools-svn --username "$SVN_USER"
cd qrendlesspro-qr-tools-svn || { echo "❌ Checkout failed!"; exit 1; }
echo "✅ Checked out to qrendlesspro-qr-tools-svn/"
echo ""

# Step 2: Copy plugin files to trunk/
echo "📁 Step 2/5: Copying plugin files to trunk/..."
cp -r ../trunk/* trunk/
echo "✅ Plugin files copied to trunk/"
echo ""

# Step 3: Copy assets (icons, banners, screenshots) to SVN root assets/
echo "🖼️ Step 3/5: Copying assets (icons, banners, screenshots)..."
cp ../assets/* assets/
echo "✅ Assets copied to assets/"
echo ""

# Step 4: Add all new files to SVN
echo "➕ Step 4/5: Adding files to SVN..."
svn add trunk/* --force
svn add assets/* --force
echo "✅ All files added to SVN"
echo ""

# Step 5: Commit to SVN
echo "📤 Step 5/5: Committing to SVN..."
echo "   You will be prompted for your SVN password."
echo "   (Set it at: https://wordpress.org/support/wp-admin/profile.php)"
echo ""
svn ci -m "Initial release of QREndlessPro QR Tools v$PLUGIN_VERSION — 6 free QR code tools for WordPress (100% browser-based, GPL v2)" --username "$SVN_USER"

echo ""
echo "╔══════════════════════════════════════════════════════════╗"
echo "║  ✅ Upload complete!                                      ║"
echo "║                                                           ║"
echo "║  Your plugin is now live at:                              ║"
echo "║  https://wordpress.org/plugins/qrendlesspro-qr-tools      ║"
echo "║                                                           ║"
echo "║  Note: It may take up to 72 hours for search results      ║"
echo "║  to properly update in the Plugin Directory.              ║"
echo "╚══════════════════════════════════════════════════════════╝"
