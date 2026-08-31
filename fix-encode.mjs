/**
 * Fix QR data encoding bug: types with 2+ formFields but encodeData
 * only returns a single field value (typically d.some_url).
 */

import { readFileSync, writeFileSync } from 'fs';

const filePath = '/home/z/my-project/src/lib/qr-types.ts';
const content = readFileSync(filePath, 'utf-8');
const lines = content.split('\n');

// ── Parse type entries ──────────────────────────────────────────────────
const types = [];
let currentType = null;
let inFormFields = false;
let braceDepth = 0;

for (let i = 0; i < lines.length; i++) {
  const line = lines[i];
  const trimmed = line.trim();

  // Skip comment-only lines
  if (/^\s*\/\//.test(line) || /^\s*\/\*/.test(line) || /^\s*\*/.test(line)) continue;

  // Detect start of a type entry: a line that is just "  {" (inside the array)
  // This is typically at 2-space indent
  if (/^\s+\{\s*$/.test(line)) {
    // Check if next line has "id:" to confirm it's a type entry
    const nextLine = (i + 1 < lines.length) ? lines[i + 1].trim() : '';
    if (/^id:/.test(nextLine)) {
      currentType = {
        startLine: i,
        formFields: [],
        encodeLine: -1,
        encodeText: '',
        id: null,
        name: null,
        categoryId: null,
      };
      continue;
    }
  }

  // If we're in a type entry, parse its properties
  if (!currentType) continue;

  // Detect end of a type entry: "  }," or "  }" at same indent level
  if (/^\s+\},?\s*$/.test(line)) {
    currentType.endLine = i;
    types.push(currentType);
    currentType = null;
    inFormFields = false;
    continue;
  }

  // Extract id and name from any line that has them
  if (currentType.id === null) {
    const idMatch = trimmed.match(/^id:\s*(\d+)/);
    if (idMatch) currentType.id = parseInt(idMatch[1]);
  }
  if (currentType.name === null) {
    const nameMatch = trimmed.match(/name:\s*'([^']+)'/);
    if (nameMatch) currentType.name = nameMatch[1];
  }
  if (currentType.categoryId === null) {
    const catMatch = trimmed.match(/categoryId:\s*(\d+)/);
    if (catMatch) currentType.categoryId = parseInt(catMatch[1]);
  }

  // Track formFields
  if (/formFields:\s*\[/.test(line)) {
    inFormFields = true;
    // If the array opens and closes on the same line
    if (/\]\s*,?\s*$/.test(line) && !/\[\s*$/.test(line)) {
      inFormFields = false;
    }
    // If there's a field definition on the same line
    const nameMatch = trimmed.match(/name:\s*'([^']+)'/);
    const labelMatch = trimmed.match(/label:\s*'([^']+)'/);
    const typeMatch = trimmed.match(/type:\s*'([^']+)'/);
    if (nameMatch && labelMatch) {
      currentType.formFields.push({
        name: nameMatch[1],
        label: labelMatch[1],
        fieldType: typeMatch ? typeMatch[1] : 'text',
      });
    }
    continue;
  }
  if (inFormFields && /^\s*\]\s*,?\s*$/.test(line)) {
    inFormFields = false;
    continue;
  }

  if (inFormFields) {
    // Parse field: { name: 'field_name', label: 'Field Label', type: 'text', ... }
    const nameMatch = trimmed.match(/name:\s*'([^']+)'/);
    const labelMatch = trimmed.match(/label:\s*'([^']+)'/);
    const typeMatch = trimmed.match(/type:\s*'([^']+)'/);
    if (nameMatch && labelMatch) {
      currentType.formFields.push({
        name: nameMatch[1],
        label: labelMatch[1],
        fieldType: typeMatch ? typeMatch[1] : 'text',
      });
    }
    continue;
  }

  // Detect encodeData
  if (/^\s*encodeData:/.test(line)) {
    currentType.encodeLine = i;
    currentType.encodeText = line;
  }
}

console.log(`Parsed ${types.length} type entries`);

// ── Identify buggy entries ──────────────────────────────────────────────
// A "buggy" entry has:
// 1. 2+ formFields
// 2. encodeData is a simple field reference: (d) => d.field_name
//    (no buildUrl, no string concat, no protocol prefix, no template literal, no block)

const SIMPLE_FIELD_PATTERN = /^(\s*)encodeData:\s*\(d\)\s*=>\s*d\.(\w+),?\s*$/;

const buggyEntries = [];
const correctSingleField = [];

for (const t of types) {
  if (t.encodeLine === -1) continue; // No encodeData found
  
  const match = t.encodeText.match(SIMPLE_FIELD_PATTERN);
  if (!match) continue; // Not a simple field reference

  const fieldName = match[2];
  
  if (t.formFields.length < 2) {
    // Only 1 formField - returning just that field is correct
    correctSingleField.push(t);
    continue;
  }
  
  // This is buggy: 2+ formFields but only returning one field
  buggyEntries.push({ ...t, returnedField: fieldName });
}

console.log(`Found ${buggyEntries.length} buggy entries (2+ fields but encodeData returns single field)`);
console.log(`Found ${correctSingleField.length} correct single-field entries`);

// ── Generate replacement encodeData ─────────────────────────────────────
// Format: "TypeName | Field Label: value1 | Field Label: value2 | https://url-if-any"

function generateRichEncode(typeName, formFields) {
  // Separate URL fields from non-URL fields
  const urlFields = formFields.filter(f => 
    f.fieldType === 'url' || f.name.endsWith('_url') || f.name === 'url' || f.name === 'link'
  );
  const nonUrlFields = formFields.filter(f => 
    f.fieldType !== 'url' && !f.name.endsWith('_url') && f.name !== 'url' && f.name !== 'link'
  );
  
  const parts = [];
  
  // Start with type name
  const escapedName = typeName.replace(/'/g, "\\'");
  parts.push(`'${escapedName}'`);
  
  // Add non-URL fields
  for (const f of nonUrlFields) {
    const escapedLabel = f.label.replace(/'/g, "\\'");
    parts.push(`(d.${f.name} ? '${escapedLabel}: ' + d.${f.name} : '')`);
  }
  
  // Add URL fields at the end (for machine readability)
  for (const f of urlFields) {
    parts.push(`(d.${f.name} || '')`);
  }
  
  const encodeBody = `[${parts.join(', ')}].filter(Boolean).join(' | ')`;
  return `    encodeData: (d) => ${encodeBody},`;
}

// ── Apply replacements ──────────────────────────────────────────────────
const replacements = new Map();

for (const entry of buggyEntries) {
  const newEncode = generateRichEncode(entry.name, entry.formFields);
  replacements.set(entry.encodeLine, newEncode);
}

console.log(`Generated ${replacements.size} replacements`);

// Apply replacements to lines
const newLines = [...lines];
for (const [lineNum, newLine] of replacements) {
  newLines[lineNum] = newLine;
}

// Write the modified file
writeFileSync(filePath, newLines.join('\n'), 'utf-8');
console.log(`\nFile updated successfully!`);

// Print some examples
console.log('\n── Sample replacements ──');
let sampleCount = 0;
for (const entry of buggyEntries) {
  if (sampleCount >= 15) break;
  console.log(`\nid:${entry.id} "${entry.name}" (cat:${entry.categoryId}) fields: ${entry.formFields.map(f => f.name).join(', ')}`);
  console.log(`  OLD: ${entry.encodeText.trim()}`);
  console.log(`  NEW: ${replacements.get(entry.encodeLine)?.trim()}`);
  sampleCount++;
}

// Stats by category
const buggyByCategory = {};
for (const entry of buggyEntries) {
  const cat = entry.categoryId || 'unknown';
  buggyByCategory[cat] = (buggyByCategory[cat] || 0) + 1;
}
console.log('\n── Buggy entries by category ──');
for (const [cat, count] of Object.entries(buggyByCategory).sort((a, b) => b[1] - a[1])) {
  console.log(`  Category ${cat}: ${count} entries`);
}
