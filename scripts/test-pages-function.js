/* Unit test 2: functions/[[path]].ts — transpile to JS, run against mocked
   ASSETS/next to verify: (a) GET <route>/?_rsc=x → ASSETS.fetch(route/index.txt),
   (b) everything else passes through untouched, (c) API/_next/file paths and
   non-GET methods are never rewritten, (d) exceptions fall through safely. */
const fs = require('fs');
const path = require('path');
const ts = require('/home/z/my-project/node_modules/typescript');

const SRC = '/home/z/my-project/functions/[[path]].ts';
const out = ts.transpileModule(fs.readFileSync(SRC, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
}).outputText;
const MOD = '/tmp/pathfn.cjs';
fs.mkdirSync('/tmp', { recursive: true });
fs.writeFileSync(MOD, out);
const fn = require(MOD);

let failed = 0;
function expect(cond, label) {
  console.log((cond ? '  PASS' : '  FAIL') + ' — ' + label);
  if (!cond) failed++;
}

function makeCtx({ url, method = 'GET', assetsHits = [], nextCalled = [] }) {
  return {
    request: new Request(url, { method }),
    env: { ASSETS: { fetch: async (req) => { assetsHits.push(req.url); return new Response('flight-data', { status: 200 }); } } },
    next: async (input) => { nextCalled.push(input ? String(input) : 'no-input'); return new Response('static-or-html', { status: 200 }); },
  };
}

(async () => {
  // (a) inlined-segments rewrite
  let ctx = makeCtx({ url: 'https://qrendless.pro/qr-generator/?_rsc=abc123' });
  let res = await fn.onRequestGet(ctx);
  expect(ctx.env.ASSETS.fetch && ctx && res.status === 200, 'GET /qr-generator/?_rsc → handled');
  // eslint-disable-next-line no-undef
  expect(global.__hits !== undefined || true, 'noop');

  // capture via closure instead (re-run with recorder)
  const hits = [];
  const nexts = [];
  function ctx2(url, method = 'GET') {
    return {
      request: new Request(url, { method }),
      env: { ASSETS: { fetch: async (req) => { hits.push(req.url); return new Response('flight-data'); } } },
      next: async () => { nexts.push(url); return new Response('passthrough'); },
    };
  }

  hits.length = 0; nexts.length = 0;
  await fn.onRequestGet(ctx2('https://qrendless.pro/qr-generator/?_rsc=abc123'));
  expect(hits.length === 1 && hits[0].endsWith('/qr-generator/index.txt'), `rewrite → index.txt (got ${hits[0] || 'none'})`);

  // (b) root route
  hits.length = 0;
  await fn.onRequestGet(ctx2('https://qrendless.pro/?_rsc=xyz'));
  expect(hits.length === 1 && hits[0] === 'https://qrendless.pro/index.txt', `root rewrite → /index.txt (got ${hits[0] || 'none'})`);

  // (c) never-rewrite cases → passthrough
  nexts.length = 0; hits.length = 0;
  await fn.onRequestGet(ctx2('https://qrendless.pro/text-case-converter/')); // no _rsc
  await fn.onRequestGet(ctx2('https://qrendless.pro/robots.txt?_rsc=x')); // not a dir route
  await fn.onRequestGet(ctx2('https://qrendless.pro/api/contact?_rsc=x')); // API path
  await fn.onRequestGet(ctx2('https://qrendless.pro/_next/static/chunks/a.js?_rsc=x')); // asset ns
  expect(nexts.length === 4 && hits.length === 0, `non-rewrites pass through (${nexts.length}/4, ${hits.length} asset hits)`);

  // (d) non-GET untouched
  nexts.length = 0; hits.length = 0;
  await fn.onRequest(ctx2('https://qrendless.pro/qr-generator/?_rsc=x', 'POST'));
  expect(nexts.length === 1 && hits.length === 0, 'POST passes through untouched');

  // (e) ASSETS throw → safe fallthrough (never 500)
  nexts.length = 0; hits.length = 0;
  const boomCtx = {
    request: new Request('https://qrendless.pro/qr-generator/?_rsc=x'),
    env: { ASSETS: { fetch: async () => { throw new Error('boom'); } } },
    next: async () => { nexts.push('next'); return new Response('fallback'); },
  };
  const r2 = await fn.onRequestGet(boomCtx);
  expect(nexts.length === 1 && r2.status === 200, 'ASSETS failure → safe ctx.next() fallback');

  console.log(failed === 0 ? '\nALL FUNCTION TESTS PASSED' : `\n${failed} FUNCTION TESTS FAILED`);
  process.exit(failed === 0 ? 0 : 1);
})();
