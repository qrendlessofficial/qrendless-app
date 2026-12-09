#!/bin/bash
#
# QREndlessPro QR Tools — SVN Upload via curl (WebDAV)
# =====================================================
# Alternative to the Python script — uses curl + WebDAV directly.
#
# USAGE:
#   1. Set your SVN password: https://profiles.wordpress.org/me/profile/edit/group/3/?screen=svn-password
#   2. Run: bash svn-upload-curl.sh
#   3. Enter your SVN password when prompted
#

SVN_URL="https://plugins.svn.wordpress.org/qrendlesspro-qr-tools"
SVN_USER="qrendlesspro"
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"

echo ""
echo "╔══════════════════════════════════════════════════════════╗"
echo "║  QREndlessPro QR Tools — SVN Upload (curl + WebDAV)       ║"
echo "╚══════════════════════════════════════════════════════════╝"
echo ""
echo "📋 SVN Username: $SVN_USER"
echo "🔑 Set your password at:"
echo "   https://profiles.wordpress.org/me/profile/edit/group/3/?screen=svn-password"
echo ""

read -s -p "Enter your SVN password: " SVN_PASS
echo ""

# Function to MKCOL (create directory)
mkcol() {
  local path="$1"
  local url="${SVN_URL}${path}"
  local result=$(curl -s -o /dev/null -w "%{http_code}" -X MKCOL \
    --user "$SVN_USER:$SVN_PASS" \
    "$url")
  if [ "$result" = "201" ] || [ "$result" = "405" ]; then
    echo "  ✅ MKCOL: $path"
  else
    echo "  ⚠️ MKCOL: $path (HTTP $result)"
  fi
}

# Function to PUT (upload file)
put() {
  local local_path="$1"
  local remote_path="$2"
  local url="${SVN_URL}${remote_path}"
  local result=$(curl -s -o /dev/null -w "%{http_code}" -X PUT \
    --user "$SVN_USER:$SVN_PASS" \
    -H "Content-Type: application/octet-stream" \
    --data-binary @"${SCRIPT_DIR}/svn-upload/${local_path}" \
    "$url")
  if [ "$result" = "201" ] || [ "$result" = "204" ]; then
    local size=$(stat -f%z "${SCRIPT_DIR}/svn-upload/${local_path}" 2>/dev/null || stat -c%s "${SCRIPT_DIR}/svn-upload/${local_path}" 2>/dev/null)
    echo "  ✅ PUT: $remote_path ($size bytes)"
  else
    echo "  ❌ PUT: $remote_path (HTTP $result)"
  fi
}

# Step 0: Test auth
echo "🔐 Step 0: Testing authentication..."
auth_test=$(curl -s -o /dev/null -w "%{http_code}" -X PROPFIND \
  --user "$SVN_USER:$SVN_PASS" \
  -H "Depth: 0" \
  -H "Content-Type: text/xml; charset=utf-8" \
  -d '<?xml version="1.0" encoding="utf-8"?><propfind xmlns="DAV:"><prop><resourcetype/></prop></propfind>' \
  "${SVN_URL}/trunk/")
if [ "$auth_test" = "401" ]; then
  echo "  ❌ Authentication failed! Check your SVN username/password."
  echo "     Set your password at: https://profiles.wordpress.org/me/profile/edit/group/3/?screen=svn-password"
  exit 1
else
  echo "  ✅ Authentication OK (HTTP $auth_test)"
fi

# Step 1: Create trunk/ directories
echo ""
echo "📁 Step 1: Creating trunk/ directories..."
mkcol "/trunk/includes"
mkcol "/trunk/assets"
mkcol "/trunk/assets/css"
mkcol "/trunk/assets/js"
mkcol "/trunk/assets/images"

# Step 2: Upload trunk/ files
echo ""
echo "📤 Step 2: Uploading plugin files to trunk/..."
put "trunk/qrendlesspro-qr-tools.php" "/trunk/qrendlesspro-qr-tools.php"
put "trunk/readme.txt" "/trunk/readme.txt"
put "trunk/includes/class-analytics.php" "/trunk/includes/class-analytics.php"
put "trunk/includes/class-blocks.php" "/trunk/includes/class-blocks.php"
put "trunk/includes/class-cron.php" "/trunk/includes/class-cron.php"
put "trunk/includes/class-pages.php" "/trunk/includes/class-pages.php"
put "trunk/includes/class-shortcodes.php" "/trunk/includes/class-shortcodes.php"
put "trunk/assets/css/plugin.css" "/trunk/assets/css/plugin.css"
put "trunk/assets/js/blocks.js" "/trunk/assets/js/blocks.js"
put "trunk/assets/js/plugin.js" "/trunk/assets/js/plugin.js"
put "trunk/assets/images/banner-772x250.png" "/trunk/assets/images/banner-772x250.png"
put "trunk/assets/images/icon-128x128.png" "/trunk/assets/images/icon-128x128.png"
put "trunk/assets/images/icon-256x256.png" "/trunk/assets/images/icon-256x256.png"

# Step 3: Upload assets (icons, banner, screenshots)
echo ""
echo "🖼️ Step 3: Uploading assets..."
put "assets/icon-128x128.png" "/assets/icon-128x128.png"
put "assets/icon-256x256.png" "/assets/icon-256x256.png"
put "assets/banner-772x250.png" "/assets/banner-772x250.png"
put "assets/screenshot-1.png" "/assets/screenshot-1.png"
put "assets/screenshot-2.png" "/assets/screenshot-2.png"
put "assets/screenshot-3.png" "/assets/screenshot-3.png"
put "assets/screenshot-4.png" "/assets/screenshot-4.png"
put "assets/screenshot-5.png" "/assets/screenshot-5.png"
put "assets/screenshot-6.png" "/assets/screenshot-6.png"
put "assets/screenshot-7.png" "/assets/screenshot-7.png"

# Step 4: Create tags/1.0.2/ directories
echo ""
echo "🏷️ Step 4: Creating tags/1.0.2/ directories..."
mkcol "/tags/1.0.2"
mkcol "/tags/1.0.2/includes"
mkcol "/tags/1.0.2/assets"
mkcol "/tags/1.0.2/assets/css"
mkcol "/tags/1.0.2/assets/js"
mkcol "/tags/1.0.2/assets/images"

# Step 5: Upload tagged version
echo ""
echo "📦 Step 5: Uploading tags/1.0.2/ files..."
put "tags/1.0.2/qrendlesspro-qr-tools.php" "/tags/1.0.2/qrendlesspro-qr-tools.php"
put "tags/1.0.2/readme.txt" "/tags/1.0.2/readme.txt"
put "tags/1.0.2/includes/class-analytics.php" "/tags/1.0.2/includes/class-analytics.php"
put "tags/1.0.2/includes/class-blocks.php" "/tags/1.0.2/includes/class-blocks.php"
put "tags/1.0.2/includes/class-cron.php" "/tags/1.0.2/includes/class-cron.php"
put "tags/1.0.2/includes/class-pages.php" "/tags/1.0.2/includes/class-pages.php"
put "tags/1.0.2/includes/class-shortcodes.php" "/tags/1.0.2/includes/class-shortcodes.php"
put "tags/1.0.2/assets/css/plugin.css" "/tags/1.0.2/assets/css/plugin.css"
put "tags/1.0.2/assets/js/blocks.js" "/tags/1.0.2/assets/js/blocks.js"
put "tags/1.0.2/assets/js/plugin.js" "/tags/1.0.2/assets/js/plugin.js"
put "tags/1.0.2/assets/images/banner-772x250.png" "/tags/1.0.2/assets/images/banner-772x250.png"
put "tags/1.0.2/assets/images/icon-128x128.png" "/tags/1.0.2/assets/images/icon-128x128.png"
put "tags/1.0.2/assets/images/icon-256x256.png" "/tags/1.0.2/assets/images/icon-256x256.png"

# Done!
echo ""
echo "╔══════════════════════════════════════════════════════════╗"
echo "║  ✅ Upload complete!                                      ║"
echo "║                                                          ║"
echo "║  Your plugin is now live at:                              ║"
echo "║  https://wordpress.org/plugins/qrendlesspro-qr-tools      ║"
echo "║                                                          ║"
echo "║  Note: It may take up to 72 hours for search results     ║"
echo "║  to properly update in the Plugin Directory.            ║"
echo "╚══════════════════════════════════════════════════════════╝"
