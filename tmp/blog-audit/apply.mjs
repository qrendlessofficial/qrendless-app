// Task 48: replace ONE blog post's content in blog-post-content.ts with
// full snapshot proof that every other entry is byte-identical.
// Usage: node tmp/blog-audit/apply.mjs <slug> <new-html-file>
import fs from 'fs';

const slug = process.argv[2];
const newFile = process.argv[3];
if (!slug || !newFile) throw new Error('usage: node apply.mjs <slug> <new-html-file>');

const FILE = 'src/lib/blog-post-content.ts';
const before = fs.readFileSync(FILE, 'utf8');
const html = fs.readFileSync(newFile, 'utf8').trim();

// ---- entry index: raw quote positions (raw quotes only exist as delimiters,
// ---- because in-content quotes are JSON-escaped as \")
function indexEntries(f) {
  const map = new Map();
  const re = /"([a-z0-9-]+)": "/g;
  let m;
  while ((m = re.exec(f)) !== null) {
    const key = m[1];
    const start = m.index + m[0].length - 1; // position OF the opening quote
    const e = f.indexOf('",\n', start);
    if (e < 0) throw new Error('no closing delimiter for ' + key);
    map.set(key, { start, close: e });
  }
  return map;
}

function fingerprint(f, entries) {
  const out = {};
  for (const [key, { start, close }] of entries) {
    const body = f.slice(start + 1, close);
    out[key] = {
      len: body.length,
      head: body.slice(0, 60),
      tail: body.slice(-60),
    };
  }
  return out;
}

const entriesBefore = indexEntries(before);
if (!entriesBefore.has(slug)) throw new Error('slug not found: ' + slug);
const fpBefore = fingerprint(before, entriesBefore);

// ---- build replacement
const { start, close } = entriesBefore.get(slug);
if (before[start] !== '"') throw new Error('sanity fail: expected opening quote');
const newValue = '\n' + html + '\n';
const after =
  before.slice(0, start) + JSON.stringify(newValue) + before.slice(close + 1);

// ---- re-parse sanity on the new entry
const entriesAfter = indexEntries(after);
if (entriesAfter.size !== entriesBefore.size) {
  throw new Error(`entry count changed: ${entriesBefore.size} -> ${entriesAfter.size}`);
}
const { start: s2, close: c2 } = entriesAfter.get(slug);
const reparsed = JSON.parse(after.slice(s2, c2 + 1));
if (reparsed !== newValue) throw new Error('re-parse mismatch');

// ---- proof: every OTHER entry byte-identical (length + boundaries)
const fpAfter = fingerprint(after, entriesAfter);
const changed = [];
for (const key of entriesBefore.keys()) {
  const a = JSON.stringify(fpBefore[key]);
  const b = JSON.stringify(fpAfter[key]);
  if (a !== b) changed.push(key);
}
if (changed.length !== 1 || changed[0] !== slug) {
  throw new Error('UNEXPECTED CHANGES: ' + JSON.stringify(changed));
}

fs.writeFileSync(FILE, after);
console.log(`APPLIED ${slug}`);
console.log(`  old body: ${fpBefore[slug].len} chars`);
console.log(`  new body: ${fpAfter[slug].len} chars`);
console.log(`  other ${entriesBefore.size - 1} entries byte-identical: OK`);
console.log(`  total entries: ${entriesBefore.size}`);
