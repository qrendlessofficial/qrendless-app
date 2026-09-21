#!/usr/bin/env python3
"""
QREndlessPro QR Tools — WordPress.org SVN Upload Script (WebDAV-based)
======================================================================

This script uploads the plugin to WordPress.org SVN using WebDAV (no SVN client needed).

PREREQUISITES:
  1. Set your SVN password at:
     https://profiles.wordpress.org/me/profile/edit/group/3/?screen=svn-password
  2. Run this script:
     python3 svn-upload-webdav.py
  3. Enter your SVN username (qrendlesspro) and password when prompted

SVN DETAILS:
  SVN URL: https://plugins.svn.wordpress.org/qrendlesspro-qr-tools
  Username: qrendlesspro
  Public URL: https://wordpress.org/plugins/qrendlesspro-qr-tools
"""

import os
import sys
import getpass
import urllib.request
import urllib.error
import http.client
from pathlib import Path

# ─── Configuration ─────────────────────────────────────────────────────────────

SVN_BASE_URL = "https://plugins.svn.wordpress.org/qrendlesspro-qr-tools"
SVN_USERNAME = "qrendlesspro"
LOCAL_DIR = Path(__file__).parent / "svn-upload"

# Files to upload to trunk/ (relative to svn-upload/trunk/)
TRUNK_FILES = [
    "qrendlesspro-qr-tools.php",
    "readme.txt",
    "includes/class-analytics.php",
    "includes/class-blocks.php",
    "includes/class-cron.php",
    "includes/class-pages.php",
    "includes/class-shortcodes.php",
    "assets/css/plugin.css",
    "assets/js/blocks.js",
    "assets/js/plugin.js",
    "assets/images/banner-772x250.png",
    "assets/images/icon-128x128.png",
    "assets/images/icon-256x256.png",
]

# Files to upload to SVN root assets/ (for WordPress.org plugin listing)
ASSETS_FILES = [
    "icon-128x128.png",
    "icon-256x256.png",
    "banner-772x250.png",
    "screenshot-1.png",
    "screenshot-2.png",
    "screenshot-3.png",
    "screenshot-4.png",
    "screenshot-5.png",
    "screenshot-6.png",
    "screenshot-7.png",
]

# Directories that need to be created in trunk/
TRUNK_DIRS = [
    "includes",
    "assets/css",
    "assets/js",
    "assets/images",
]


# ─── WebDAV Operations ────────────────────────────────────────────────────────

class SVNUploader:
    def __init__(self, username: str, password: str):
        self.username = username
        self.password = password
        # Create auth handler
        self.auth_handler = urllib.request.HTTPBasicAuthHandler()
        self.auth_handler.add_password(
            realm="Subversion Repositories",
            uri="https://plugins.svn.wordpress.org",
            user=username,
            passwd=password,
        )
        self.opener = urllib.request.build_opener(self.auth_handler)

    def mkcol(self, url: str) -> bool:
        """Create a directory using MKCOL (WebDAV)"""
        req = urllib.request.Request(url, method="MKCOL")
        try:
            resp = self.opener.open(req)
            print(f"  ✅ MKCOL: {url.replace(SVN_BASE_URL, '')}")
            return True
        except urllib.error.HTTPError as e:
            if e.code == 405:  # Method Not Allowed = directory already exists
                return True
            print(f"  ⚠️ MKCOL {url}: HTTP {e.code}")
            return False
        except Exception as e:
            print(f"  ❌ MKCOL {url}: {e}")
            return False

    def put(self, url: str, filepath: Path) -> bool:
        """Upload a file using PUT (WebDAV)"""
        try:
            data = filepath.read_bytes()
            req = urllib.request.Request(url, data=data, method="PUT")
            req.add_header("Content-Type", "application/octet-stream")
            resp = self.opener.open(req)
            print(f"  ✅ PUT: {url.replace(SVN_BASE_URL, '')} ({len(data)} bytes)")
            return True
        except urllib.error.HTTPError as e:
            print(f"  ❌ PUT {url}: HTTP {e.code} {e.reason}")
            if e.code == 401:
                print("     → Check your SVN username/password!")
            return False
        except Exception as e:
            print(f"  ❌ PUT {url}: {e}")
            return False

    def test_auth(self) -> bool:
        """Test if authentication works"""
        try:
            req = urllib.request.Request(f"{SVN_BASE_URL}/trunk/")
            req.get_method = lambda: "PROPFIND"
            req.add_header("Depth", "0")
            req.add_header("Content-Type", "text/xml; charset=utf-8")
            req.data = b'<?xml version="1.0" encoding="utf-8"?><propfind xmlns="DAV:"><prop><resourcetype/></prop></propfind>'
            resp = self.opener.open(req)
            print("  ✅ Authentication successful!")
            return True
        except urllib.error.HTTPError as e:
            if e.code == 401:
                print("  ❌ Authentication failed! Check your SVN username/password.")
                print(f"     Set your SVN password at: https://profiles.wordpress.org/me/profile/edit/group/3/?screen=svn-password")
                return False
            # Other errors might mean the repo is empty (which is fine)
            print(f"  ⚠️ Auth test: HTTP {e.code} (repo might be empty — that's OK)")
            return True
        except Exception as e:
            print(f"  ⚠️ Auth test: {e}")
            return True


# ─── Main Upload Process ──────────────────────────────────────────────────────

def main():
    print()
    print("╔══════════════════════════════════════════════════════════╗")
    print("║  QREndlessPro QR Tools — SVN Upload (WebDAV)              ║")
    print("╠══════════════════════════════════════════════════════════╣")
    print("║                                                          ║")
    print("║  This script uploads your plugin to WordPress.org SVN    ║")
    print("║  using WebDAV (no SVN client installation needed).      ║")
    print("║                                                          ║")
    print("╚══════════════════════════════════════════════════════════╝")
    print()

    # Get credentials
    print("📋 SVN Credentials:")
    print(f"   Username: {SVN_USERNAME}")
    print(f"   Set your password at:")
    print(f"   https://profiles.wordpress.org/me/profile/edit/group/3/?screen=svn-password")
    print()
    password = getpass.getpass("🔑 Enter your SVN password: ")

    if not password:
        print("❌ No password entered. Exiting.")
        sys.exit(1)

    uploader = SVNUploader(SVN_USERNAME, password)

    # Step 0: Test authentication
    print("\n🔐 Step 0: Testing authentication...")
    if not uploader.test_auth():
        sys.exit(1)

    # Step 1: Create directories in trunk/
    print("\n📁 Step 1: Creating directories in trunk/...")
    for dir_path in TRUNK_DIRS:
        url = f"{SVN_BASE_URL}/trunk/{dir_path}/"
        uploader.mkcol(url)

    # Step 2: Upload trunk/ files
    print("\n📤 Step 2: Uploading plugin files to trunk/...")
    trunk_dir = LOCAL_DIR / "trunk"
    for file_path in TRUNK_FILES:
        local_file = trunk_dir / file_path
        if local_file.exists():
            url = f"{SVN_BASE_URL}/trunk/{file_path}"
            uploader.put(url, local_file)
        else:
            print(f"  ⚠️ File not found: {local_file}")

    # Step 3: Upload assets/ files (for WordPress.org plugin listing)
    print("\n🖼️ Step 3: Uploading assets (icons, banner, screenshots)...")
    assets_dir = LOCAL_DIR / "assets"
    for file_path in ASSETS_FILES:
        local_file = assets_dir / file_path
        if local_file.exists():
            url = f"{SVN_BASE_URL}/assets/{file_path}"
            uploader.put(url, local_file)
        else:
            print(f"  ⚠️ File not found: {local_file}")

    # Step 4: Create tags/1.0.2/ directory
    print("\n🏷️ Step 4: Creating tags/1.0.2/ directory...")
    for dir_path in ["1.0.2", "1.0.2/includes", "1.0.2/assets/css", "1.0.2/assets/js", "1.0.2/assets/images"]:
        url = f"{SVN_BASE_URL}/tags/{dir_path}/"
        uploader.mkcol(url)

    # Step 5: Upload tagged version files
    print("\n📦 Step 5: Uploading files to tags/1.0.2/...")
    tags_dir = LOCAL_DIR / "tags" / "1.0.2"
    for file_path in TRUNK_FILES:
        local_file = tags_dir / file_path
        if local_file.exists():
            url = f"{SVN_BASE_URL}/tags/1.0.2/{file_path}"
            uploader.put(url, local_file)

    # Done!
    print()
    print("╔══════════════════════════════════════════════════════════╗")
    print("║  ✅ Upload complete!                                      ║")
    print("║                                                          ║")
    print("║  Your plugin is now live at:                              ║")
    print("║  https://wordpress.org/plugins/qrendlesspro-qr-tools      ║")
    print("║                                                          ║")
    print("║  Note: It may take up to 72 hours for search results     ║")
    print("║  to properly update in the Plugin Directory.            ║")
    print("╚══════════════════════════════════════════════════════════╝")


if __name__ == "__main__":
    main()
