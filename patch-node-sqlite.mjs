#!/usr/bin/env node
/**
 * Patches node:sqlite references in the OpenNext build output.
 *
 * Cloudflare Pages' Git integration ignores `no_bundle: true` and re-bundles
 * _worker.js with esbuild. This fails because `node:sqlite` can't be resolved.
 * This script replaces all `require("node:sqlite")` and `require('node:sqlite')`
 * calls with a stub `(()=>({}))` so esbuild doesn't try to resolve them.
 */
import { readFileSync, writeFileSync, readdirSync, statSync } from 'fs';
import { join } from 'path';

function walkDir(dir) {
  const files = [];
  let entries;
  try {
    entries = readdirSync(dir);
  } catch {
    return files;
  }
  for (const entry of entries) {
    const fullPath = join(dir, entry);
    let stat;
    try {
      stat = statSync(fullPath);
    } catch {
      continue;
    }
    if (stat.isDirectory()) {
      files.push(...walkDir(fullPath));
    } else if (fullPath.endsWith('.mjs') || fullPath.endsWith('.js')) {
      files.push(fullPath);
    }
  }
  return files;
}

const dir = process.argv[2] || '.open-next';
console.log(`[patch-node-sqlite] Scanning directory: ${dir}`);

const files = walkDir(dir);
console.log(`[patch-node-sqlite] Found ${files.length} .js/.mjs files to check`);

let patched = 0;
let totalReplacements = 0;

for (const file of files) {
  let content;
  try {
    content = readFileSync(file, 'utf-8');
  } catch (e) {
    console.log(`[patch-node-sqlite] WARNING: Could not read ${file}: ${e.message}`);
    continue;
  }

  if (!content.includes('node:sqlite')) {
    continue;
  }

  // Count occurrences before patching
  const matches = content.match(/require\(["']node:sqlite["']\)/g) || [];
  const count = matches.length;

  // Replace require("node:sqlite") and require('node:sqlite') with stub
  const newContent = content.replace(
    /require\(["']node:sqlite["']\)/g,
    '(()=>({}))'
  );

  if (newContent !== content) {
    try {
      writeFileSync(file, newContent, 'utf-8');
      patched++;
      totalReplacements += count;
      console.log(`[patch-node-sqlite] ✅ Patched ${count} occurrence(s) in ${file}`);
    } catch (e) {
      console.error(`[patch-node-sqlite] ❌ ERROR writing ${file}: ${e.message}`);
    }
  } else {
    console.log(`[patch-node-sqlite] ⚠️  Found 'node:sqlite' in ${file} but no require() pattern matched - checking for other patterns`);

    // Try broader patterns
    const patterns = [
      // import statements
      { regex: /import\s+.*\s+from\s+["']node:sqlite["']/g, replacement: '/* removed node:sqlite import */' },
      // Dynamic import
      { regex: /import\(["']node:sqlite["']\)/g, replacement: 'Promise.resolve({})' },
      // String references that esbuild might try to resolve
      { regex: /"node:sqlite"/g, replacement: '"__node_sqlite_disabled__"' },
      { regex: /'node:sqlite'/g, replacement: "'__node_sqlite_disabled__'" },
    ];

    let modified = content;
    let anyChanged = false;
    for (const { regex, replacement } of patterns) {
      const newMod = modified.replace(regex, replacement);
      if (newMod !== modified) {
        anyChanged = true;
        modified = newMod;
      }
    }

    if (anyChanged) {
      try {
        writeFileSync(file, modified, 'utf-8');
        patched++;
        console.log(`[patch-node-sqlite] ✅ Patched (broad match) in ${file}`);
      } catch (e) {
        console.error(`[patch-node-sqlite] ❌ ERROR writing ${file}: ${e.message}`);
      }
    } else {
      console.error(`[patch-node-sqlite] ❌ Could not patch ${file} - unknown pattern`);
    }
  }
}

console.log(`[patch-node-sqlite] Summary: Patched ${patched} files, ${totalReplacements} total replacements`);

if (patched === 0) {
  console.log('[patch-node-sqlite] WARNING: No files were patched! node:sqlite references may still exist.');
}
