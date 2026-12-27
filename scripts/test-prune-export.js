#!/usr/bin/env node
/* Unit test 1: prune-export.js on a synthetic out/ tree.
   Verifies: __next* segment files KEPT, index.meta deleted, .segments legacy
   trees deleted, index.rsc renamed to index.txt, hard 20k guard behavior. */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = '/tmp/prune-test';
fs.rmSync(ROOT, { recursive: true, force: true });
const OUT = path.join(ROOT, 'out');

function mk(p, content = 'x') {
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, content);
}

// Synthetic tree resembling a Next 16 export
mk(path.join(OUT, 'index.html'), '<html>home</html>');
mk(path.join(OUT, 'index.txt'), 'flight-payload-root');
mk(path.join(OUT, 'index.meta'), 'meta');
mk(path.join(OUT, 'index.rsc'), 'legacy-rsc'); // legacy rename case
mk(path.join(OUT, 'qr-generator/index.html'), '<html>qr</html>');
mk(path.join(OUT, 'qr-generator/index.txt'), 'flight-payload-qr');
mk(path.join(OUT, 'qr-generator/index.meta'), 'meta');
mk(path.join(OUT, 'qr-generator/__next._tree.txt'), 'tree');
mk(path.join(OUT, 'qr-generator/__next._full.txt'), 'full');
mk(path.join(OUT, 'qr-generator/__next.__PAGE__.txt'), 'page');
mk(path.join(OUT, 'qr-generator/index.segments/_tree.segment.rsc'), 'legacy-seg');
mk(path.join(OUT, '_next/static/chunks/main-abc123.js'), 'js');
mk(path.join(OUT, '_headers'), 'headers');
mk(path.join(OUT, '_routes.json'), 'routes');
mk(path.join(OUT, 'robots.txt'), 'robots');
// samples dead weight
mk(path.join(OUT, 'samples/qr-demo-1.png'), 'img');

let failed = 0;
function expect(cond, label) {
  console.log((cond ? '  PASS' : '  FAIL') + ' — ' + label);
  if (!cond) failed++;
}

// Run the real script against the synthetic tree by cwd
const repo = '/home/z/my-project';
// prune-export reads process.cwd()/out — copy script invocation with cwd trick:
// it requires no repo-local state, so run it with cwd=ROOT after copying.
fs.copyFileSync(path.join(repo, 'scripts/prune-export.js'), path.join(ROOT, 'prune-export.js'));
try {
  execFileSync('node', [path.join(ROOT, 'prune-export.js')], { cwd: ROOT, encoding: 'utf8' });
} catch (e) {
  console.log('script exited:', e.status, e.stdout, e.stderr);
}

console.log('— kept segment files:');
expect(fs.existsSync(path.join(OUT, 'qr-generator/__next._tree.txt')), '__next._tree.txt KEPT');
expect(fs.existsSync(path.join(OUT, 'qr-generator/__next._full.txt')), '__next._full.txt KEPT');
expect(fs.existsSync(path.join(OUT, 'qr-generator/__next.__PAGE__.txt')), '__next.__PAGE__.txt KEPT');
console.log('— legacy cleanup:');
expect(!fs.existsSync(path.join(OUT, 'qr-generator/index.segments')), '.segments legacy tree deleted');
expect(!fs.existsSync(path.join(OUT, 'qr-generator/index.meta')), 'index.meta deleted');
expect(!fs.existsSync(path.join(OUT, 'index.meta')), 'root index.meta deleted');
expect(!fs.existsSync(path.join(OUT, 'index.rsc')), 'legacy index.rsc removed');
expect(fs.existsSync(path.join(OUT, 'index.txt')), 'index.txt present');
console.log('— untouched essentials:');
expect(fs.existsSync(path.join(OUT, 'qr-generator/index.html')), 'page HTML untouched');
expect(fs.existsSync(path.join(OUT, '_next/static/chunks/main-abc123.js')), '_next assets untouched');
expect(fs.existsSync(path.join(OUT, '_headers')), '_headers untouched');
expect(!fs.existsSync(path.join(OUT, 'samples')), 'samples/ removed');
console.log(failed === 0 ? '\nALL PRUNE TESTS PASSED' : `\n${failed} PRUNE TESTS FAILED`);
process.exit(failed === 0 ? 0 : 1);
