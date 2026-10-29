#!/usr/bin/env node
/**
 * QREndless — P3.1 external SVG sprite generator.
 *
 * Scans src/ for named value imports from 'lucide-react', renders every
 * imported icon with renderToStaticMarkup, de-duplicates identical icon
 * markup, and emits:
 *
 *   public/icons.svg                       — <symbol> sprite (external <use> target)
 *   src/components/shared/sprite-icons.tsx — same-named drop-in exports
 *
 * Rerun after adding new lucide imports:  bun run icons:generate
 * Codemod (import specifier rewrite):     bun run icons:codemod
 */
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import * as Lucide from 'lucide-react';

const ROOT = join(process.cwd());
const SRC = join(ROOT, 'src');

// ── 1. Collect every file under src/ ────────────────────────────────────────
function walk(dir, acc = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) walk(p, acc);
    else if (/\.(tsx?|jsx?)$/.test(name)) acc.push(p);
  }
  return acc;
}
const files = walk(SRC);

// ── 2. Extract named VALUE imports from 'lucide-react' AND from the sprite
// shim ('@/components/shared/sprite-icons') — the codemod flips specifiers,
// so both sources must be scanned to build the complete name set.
// (type-only imports and namespace imports are left untouched by design;
//  inline `// comments` inside import braces and inline `type Foo` specifiers
//  are stripped/skipped)
const IMPORT_RE =
  /import\s+(type\s+)?\{([^}]*)\}\s+from\s+['"](?:lucide-react|@\/components\/shared\/sprite-icons)['"]/gs;
const namesToFiles = new Map(); // iconName -> Set<file>
for (const file of files) {
  const src = readFileSync(file, 'utf8');
  let m;
  while ((m = IMPORT_RE.exec(src)) !== null) {
    if (m[1]) continue; // import type { ... } — skip
    const specifiers = m[2]
      .replace(/\/\/[^\n]*/g, '') // strip inline comments inside braces
      .split(',');
    for (const raw of specifiers) {
      let name = raw.trim();
      if (!name) continue;
      if (/^type\s/.test(name)) continue; // inline `type LucideIcon` — type-only
      name = name.split(/\s+as\s+/)[0].trim();
      if (!name) continue;
      if (!namesToFiles.has(name)) namesToFiles.set(name, new Set());
      namesToFiles.get(name).add(relative(ROOT, file));
    }
  }
}
const iconNames = [...namesToFiles.keys()].sort();
if (iconNames.length === 0) {
  console.error('generate-icon-sprite: no lucide-react value imports found under src/');
  process.exit(1);
}
console.log(`scanned ${files.length} files → ${iconNames.length} unique lucide imports`);

// ── 3. Render every icon, de-dup by inner markup ────────────────────────────
const pascalToKebab = (s) =>
  s.replace(/([a-z0-9])([A-Z])/g, '$1-$2').replace(/([A-Z]+)([A-Z][a-z])/g, '$1-$2').toLowerCase();
const innerOf = (markup) => {
  const openEnd = markup.indexOf('>') + 1;
  const closeStart = markup.lastIndexOf('</svg>');
  return markup.slice(openEnd, closeStart);
};

const symbols = new Map(); // symbolId -> { inner, names: [] }
const exportNames = [];
const missing = [];
for (const name of iconNames) {
  const Comp = Lucide[name];
  if (typeof Comp !== 'function' && typeof Comp !== 'object') {
    missing.push(name);
    continue;
  }
  const markup = renderToStaticMarkup(React.createElement(Comp));
  const inner = innerOf(markup);
  const symId = 'li-' + pascalToKebab(name);
  const existing = [...symbols.entries()].find(([, v]) => v.inner === inner);
  if (existing) {
    existing[1].names.push(name);
    exportNames.push({ name, symId: existing[0] });
  } else {
    symbols.set(symId, { inner, names: [name] });
    exportNames.push({ name, symId });
  }
}
if (missing.length) {
  console.error(`generate-icon-sprite: icons not found in lucide-react: ${missing.join(', ')}`);
  process.exit(1);
}
console.log(`${symbols.size} unique symbols (from ${exportNames.length} import names)`);

// ── 4. Emit public/icons.svg ────────────────────────────────────────────────
// Presentation defaults (fill/stroke/linecap/linejoin) live in a <g> wrapper
// inside each symbol; stroke-width is NOT set here so it always inherits from
// the consuming .lucide CSS rule / inline style (override-safe).
const svgParts = [
  '<svg xmlns="http://www.w3.org/2000/svg" style="display:none" aria-hidden="true">',
];
for (const [symId, { inner }] of symbols) {
  svgParts.push(
    `<symbol id="${symId}" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">${inner}</g></symbol>`
  );
}
svgParts.push('</svg>');
const spriteSvg = svgParts.join('');
writeFileSync(join(ROOT, 'public', 'icons.svg'), spriteSvg + '\n');
console.log(`public/icons.svg written (${(spriteSvg.length / 1024).toFixed(0)} KB)`);

// ── 5. Emit src/components/shared/sprite-icons.tsx ─────────────────────────
const HEADER = `// AUTO-GENERATED by scripts/generate-icon-sprite.mjs — DO NOT EDIT.
// Source of truth: the 'lucide-react' imports present under src/ at generation
// time. Adding a new icon? Import it from 'lucide-react' in a scratch commit,
// run \`bun run icons:generate\`, then codemod (bun run icons:codemod).
// Drop-in replacement for lucide-react: identical prop API (className, size,
// strokeWidth, style, aria-*, onClick, ...) rendered via external <use>.
import SpriteIcon, { type SpriteIconOwnProps } from './SpriteIcon';

export type { SpriteIconOwnProps as SpriteIconProps };

// Type-compatibility layer: consumers annotate icon variables/props as
// LucideIcon (the pre-sprite lucide contract). Re-exporting the TYPE is
// build-time-only (erased) — zero runtime cost — and typing every export as
// LucideIcon keeps assignments like  const Icon: LucideIcon = Download;
// valid for files still importing the type from 'lucide-react' too.
export type { LucideIcon } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
`;
const body = exportNames
  .map(
    ({ name, symId }) =>
      `export const ${name} = ((p: SpriteIconOwnProps) => <SpriteIcon name="${symId}" cls="${pascalToKebab(
        name
      )}" {...p} />) as unknown as LucideIcon;`
  )
  .join('\n');
writeFileSync(join(ROOT, 'src', 'components', 'shared', 'sprite-icons.tsx'), HEADER + '\n' + body + '\n');
console.log(`src/components/shared/sprite-icons.tsx written (${exportNames.length} exports)`);

// ── 6. Emit usage manifest for gates/docs ───────────────────────────────────
const manifest = {
  generatedAt: new Date().toISOString(),
  iconImportNames: exportNames.length,
  uniqueSymbols: symbols.size,
  spriteBytes: spriteSvg.length,
  filesUsingSprite: [...new Set([...namesToFiles.values()].flatMap((s) => [...s]))].length,
  multiNameSymbols: [...symbols.values()].filter((v) => v.names.length > 1).map((v) => v.names),
};
writeFileSync(join(ROOT, 'scripts', 'icon-sprite-manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
console.log('scripts/icon-sprite-manifest.json written');
