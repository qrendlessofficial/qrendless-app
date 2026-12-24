import { readFileSync, writeFileSync } from 'node:fs';
// The suite source is already self-filtering (ONLY env + runTestIfSelected).
writeFileSync('/home/z/my-project/tmp-debug/bm-e2e/run-filtered.mjs', readFileSync('/home/z/my-project/tmp-debug/bm-e2e/run-bm-lnk.mjs', 'utf8'));
console.log('wrote run-filtered.mjs (identity)');
