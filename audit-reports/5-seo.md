# Task 5 — Whole-Site SEO Audit (READ-ONLY)

Project: /home/z/my-project — Next.js 16.2.12 App Router, `output:'export'` (next.config.ts:15), `trailingSlash:true` (next.config.ts:18), deployed to Cloudflare Pages at https://qrendless.pro.
Scope: 103 tools + 51 blog posts + legal pages + dynamic category/type routes. Audit date: 2026-10-25.
Method: Grep sweep → Read-confirm every finding (file:line + snippet). No source files modified.

---

## Executive Summary

| Severity | Count |
|---|---|
| CRITICAL | **0** |
| HIGH | **0** |
| MEDIUM | **7** |
| LOW | **9** |
| INFO | **11** |

**Headline result: registry↔filesystem parity is PERFECT.** All 112 `ALL_ROUTES` entries exist on disk and all 1,282 `type-sitemap-urls.json` URLs map 1:1 to `generateStaticParams()` — **zero dead sitemap URLs** (the feared GSC soft-404 mass does not exist). The real issues are structured-data quality (global FAQPage/HowTo on every page, wrong-URL SoftwareApplication + broken BreadcrumbList in the shared `ToolSeoContent`, invalid `applicationCategory` enum ×17), sitemap hygiene (`lastmod = build date` on all 1,769 URLs; 4 noindex pages submitted), 5 broken internal links in blog content, and one unlinked thin page (`/api-docs/`) whose canonical inherits the homepage.

Top 10 issues (full evidence in findings table):
1. M — Global FAQPage JSON-LD emitted on **every** page whose 7 Q&As are not visually present there (layout.tsx:416-482).
2. M — `ToolSeoContent` BreadcrumbList position-2 `item` = homepage URL on all 12 routes that use it (ToolSeoContent.tsx:86) — the exact bug the code comment claims was fixed.
3. M — `ToolSeoContent` SoftwareApplication `url: "https://qrendless.pro/"` hardcoded on 12 tool pages → conflicts with per-page app schemas (ToolSeoContent.tsx:111 vs pdf-merger/page.tsx:80, expiry-schemas.ts:152).
4. M — `/qr-expiry-checker/` (and 6 sibling QR landing routes) carry **3 application entities + 2 BreadcrumbLists** in one HTML head (expiry-schemas.ts:146/189/208 + ToolSeoContent.tsx:95/69).
5. M — Sitemap `lastModified = today` for **all 1,769 URLs** incl. never-changing legal pages (sitemap.ts:24,30,146) → Google ignores/never trusts lastmod.
6. M — 4 `noindex` legal pages submitted in sitemap.xml → guaranteed "Submitted URL marked noindex" GSC warnings (route-config.ts:155-158 + privacy/page.tsx:17 etc. + sitemap.ts:143-150).
7. M — 5 broken internal links in blog articles: `/check-digit-calculator-guide/` ×3 (part-3.ts:380,388,410), `/bulk-qr-code-generator/` ×2 (blog-data.ts:2989,3058).
8. M — `/pdf/` hub (indexable, footer-linked from every page via PremiumFooter.tsx:798) missing from route-config → absent from sitemap.xml **and** HTML sitemap-page.
9. L — `/api-docs/`: thin "coming soon" page, `index:true` (api-docs/page.tsx:9), **no own canonical** → inherits root-layout canonical `https://qrendless.pro/` (layout.tsx:164) via Next metadata merge; zero internal links.
10. L — Invalid schema.org enum `applicationCategory: 'UtilitiesApplication'` ×17 JSON-LD instances in 10 files (should be `UtilityApplication`; 30 files already use the valid value).

---

## Checklist 1 — Registry vs filesystem parity

**Sources:** `src/lib/route-config.ts` (112 entries: TOOL_ROUTES 7 + UTILITY_ROUTES 105 = ALL_ROUTES 112, line 164), filesystem listing of `src/app/`, `public/type-sitemap-urls.json`, `public/type-data.json`, `src/lib/category-seo-config.ts` (38 slugs), `src/lib/barcode-catalog.ts` (104 types).

**Result: 112 / 112 registry entries exist on disk. 0 registry entries missing from disk (no dead sitemap URLs).**

Disk routes NOT in registry (verified by full `src/app` listing):
| Route | In sitemap? | Status | Evidence |
|---|---|---|---|
| `/api-docs/` | ❌ no | **Orphan** — indexable thin page, 0 internal links, no own canonical | src/app/api-docs/page.tsx:6-10 |
| `/pdf/` | ❌ no | **Orphan hub** — indexable, canonical `/pdf/` ✓, linked site-wide in PremiumFooter.tsx:798 | src/app/pdf/page.tsx:14-25 |
| `/blog/` + `/blog/[slug]/` | ✅ yes (sitemap.ts:47-62) | Covered directly by sitemap.ts, not via registry — fine | src/app/blog/page.tsx, blog/[slug]/page.tsx:15-19 |
| `/barcode/[type]/` | ✅ yes (sitemap.ts:97-105, 104×) | generateStaticParams = ALL_BARCODE_SLUGS ✓ | src/app/barcode/[type]/page.tsx:37-39 |
| `/barcode-generator/[type]/` | ✅ yes (sitemap.ts:110-115, 104×) | generateStaticParams = ALL_BARCODE_SLUGS ✓ | src/app/barcode-generator/[type]/page.tsx:31-33 |
| `/qr-generator/[category]/` + `[type]` | ✅ yes (38 + 1,282) | generateStaticParams = SEO_CATEGORY_SLUGS / type-data.json keys ✓ | qr-generator/[category]/page.tsx:30-34; [type]/page.tsx:24-29 |
| `/qr-customize/[category]/`, `/bulk-qr/[category]/` | ✅ yes (38 each) | generateStaticParams = SEO_CATEGORY_SLUGS ✓ | bulk-qr/[category]/page.tsx:45-47 |

Explicitly requested leads verified:
- `/api-docs/` — on disk, **NOT in registry** → orphan (CONFIRMED, see F9).
- `/pdf/` — on disk, **NOT in registry** → orphan hub (CONFIRMED, see F8).
- `/qr-decoder/` — registry TOOL_ROUTES line 36 ✓ disk ✓ sitemap ✓.
- `/wordpress-plugin/` — registry line 152 ✓ disk ✓ sitemap ✓.
- `/qr-expiry-checker/` — registry TOOL_ROUTES line 37 ✓ disk ✓ sitemap ✓.
- `/blog/` — in sitemap via sitemap.ts:47-52 ✓ (not in registry — acceptable, registry is tool-focused).
- Every calculator/image/pdf route — all 27 calculators, 19 image tools, 22 PDF tools present in both registry and disk (full table below).

**1,282 type-URL deep check (the big risk item):**
- `public/type-data.json` keys = **1,282**; `public/type-sitemap-urls.json` entries = **1,282**; set-difference both ways = **0 / 0**; duplicate URLs = 0; 100 % trailing slash; 100 % start with `/qr-generator/`; all 38 category slugs ⊂ CATEGORY_SEO_DATA (38/38).
- `qr-generator/[category]/[type]/page.tsx:24-29` builds `generateStaticParams()` from the **same** `type-data.json` → every sitemap type URL is statically generated. `notFound()` guards invalid slugs (:56). **VERIFIED CLEAN — no soft-404 mass.**
- Barcode slugs: `BARCODE_SLUGS` map has collision de-dup (barcode-catalog.ts:210-224); 104 unique slugs → 208 sitemap URLs, all statically generated by both `[type]` routes.

## Registry-vs-disk parity table (all 112 ALL_ROUTES entries)

**QR tools (TOOL_ROUTES, 7)**

| mode | path | prio | on disk |
|---|---|---|---|
| single | `/qr-generator/` | 0.9 | ✅ |
| bulk | `/bulk-qr/` | 0.9 | ✅ |
| customize | `/qr-customize/` | 0.9 | ✅ |
| scanner | `/qr-scanner/` | 0.9 | ✅ |
| converter | `/qr-enhancer/` | 0.9 | ✅ |
| decoder | `/qr-decoder/` | 0.9 | ✅ |
| expiry | `/qr-expiry-checker/` | 0.9 | ✅ |

**Barcode tools (13)**

| mode | path | prio | on disk |
|---|---|---|---|
| barcode-generator | `/barcode-generator/` | 0.9 | ✅ |
| barcode-scanner | `/barcode-scanner/` | 0.8 | ✅ |
| barcode-embed | `/barcode-embed/` | 0.7 | ✅ |
| barcode-lookup | `/barcode-lookup/` | 0.8 | ✅ |
| bulk-barcode | `/bulk-barcode/` | 0.8 | ✅ |
| barcode-labels | `/barcode-labels/` | 0.7 | ✅ |
| check-digit-calculator | `/check-digit-calculator/` | 0.8 | ✅ |
| gs1-prefix-lookup | `/gs1-prefix-lookup/` | 0.8 | ✅ |
| barcode-validator | `/barcode-validator/` | 0.8 | ✅ |
| sscc-generator | `/sscc-generator/` | 0.8 | ✅ |
| gs1-digital-link | `/gs1-digital-link/` | 0.9 | ✅ |
| zpl-generator | `/zpl-generator/` | 0.8 | ✅ |
| barcode-verifier | `/barcode-verifier/` | 0.8 | ✅ |

**Image tools (19)**

| mode | path | prio | on disk |
|---|---|---|---|
| image-resizer | `/image-resizer/` | 0.9 | ✅ |
| image-cropper | `/image-cropper/` | 0.8 | ✅ |
| image-rotator | `/image-rotator/` | 0.8 | ✅ |
| image-flipper | `/image-flipper/` | 0.8 | ✅ |
| bulk-image-resizer | `/bulk-image-resizer/` | 0.8 | ✅ |
| image-to-pixel | `/image-to-pixel/` | 0.8 | ✅ |
| image-to-bw | `/image-to-bw/` | 0.8 | ✅ |
| image-to-blur | `/image-to-blur/` | 0.8 | ✅ |
| image-upscaler | `/image-upscaler/` | 0.8 | ✅ |
| image-to-oil-painting | `/image-to-oil-painting/` | 0.7 | ✅ |
| image-to-pdf | `/image-to-pdf/` | 0.8 | ✅ |
| image-watermark | `/image-watermark/` | 0.8 | ✅ |
| image-border | `/image-border/` | 0.7 | ✅ |
| image-color-picker | `/image-color-picker/` | 0.7 | ✅ |
| image-combiner | `/image-combiner/` | 0.7 | ✅ |
| image-collage | `/image-collage/` | 0.8 | ✅ |
| image-splitter | `/image-splitter/` | 0.7 | ✅ |
| image-exif-remover | `/image-exif-remover/` | 0.8 | ✅ |
| image-exif-viewer | `/image-exif-viewer/` | 0.7 | ✅ |

**Generators (15)**

| mode | path | prio | on disk |
|---|---|---|---|
| password-generator | `/password-generator/` | 0.9 | ✅ |
| passphrase-generator | `/passphrase-generator/` | 0.8 | ✅ |
| uuid-generator | `/uuid-generator/` | 0.8 | ✅ |
| lorem-ipsum-generator | `/lorem-ipsum-generator/` | 0.7 | ✅ |
| color-palette-generator | `/color-palette-generator/` | 0.8 | ✅ |
| css-gradient-generator | `/css-gradient-generator/` | 0.8 | ✅ |
| box-shadow-generator | `/box-shadow-generator/` | 0.8 | ✅ |
| hash-generator | `/hash-generator/` | 0.8 | ✅ |
| base64-encoder-decoder | `/base64-encoder-decoder/` | 0.8 | ✅ |
| url-encoder-decoder | `/url-encoder-decoder/` | 0.7 | ✅ |
| slug-generator | `/slug-generator/` | 0.7 | ✅ |
| text-case-converter | `/text-case-converter/` | 0.7 | ✅ |
| dummy-data-generator | `/dummy-data-generator/` | 0.7 | ✅ |
| robots-txt-generator | `/robots-txt-generator/` | 0.7 | ✅ |
| meta-tag-generator | `/meta-tag-generator/` | 0.7 | ✅ |

**Calculators (27)**

| mode | path | prio | on disk |
|---|---|---|---|
| basic-calculator | `/basic-calculator/` | 0.9 | ✅ |
| percentage-calculator | `/percentage-calculator/` | 0.9 | ✅ |
| scientific-calculator | `/scientific-calculator/` | 0.8 | ✅ |
| bmi-calculator | `/bmi-calculator/` | 0.9 | ✅ |
| age-calculator | `/age-calculator/` | 0.8 | ✅ |
| loan-calculator | `/loan-calculator/` | 0.9 | ✅ |
| mortgage-calculator | `/mortgage-calculator/` | 0.9 | ✅ |
| compound-interest-calculator | `/compound-interest-calculator/` | 0.8 | ✅ |
| tip-calculator | `/tip-calculator/` | 0.8 | ✅ |
| discount-calculator | `/discount-calculator/` | 0.8 | ✅ |
| fraction-calculator | `/fraction-calculator/` | 0.7 | ✅ |
| gpa-calculator | `/gpa-calculator/` | 0.7 | ✅ |
| date-calculator | `/date-calculator/` | 0.7 | ✅ |
| unit-converter | `/unit-converter/` | 0.8 | ✅ |
| statistics-calculator | `/statistics-calculator/` | 0.7 | ✅ |
| retirement-calculator | `/retirement-calculator/` | 0.9 | ✅ |
| auto-loan-calculator | `/auto-loan-calculator/` | 0.8 | ✅ |
| salary-calculator | `/salary-calculator/` | 0.8 | ✅ |
| roi-calculator | `/roi-calculator/` | 0.8 | ✅ |
| income-calculator | `/income-calculator/` | 0.9 | ✅ |
| sales-tax-calculator | `/sales-tax-calculator/` | 0.8 | ✅ |
| markup-calculator | `/markup-calculator/` | 0.7 | ✅ |
| square-footage-calculator | `/square-footage-calculator/` | 0.9 | ✅ |
| concrete-calculator | `/concrete-calculator/` | 0.8 | ✅ |
| quadratic-equation-calculator | `/quadratic-equation-calculator/` | 0.7 | ✅ |
| time-card-calculator | `/time-card-calculator/` | 0.8 | ✅ |
| fuel-cost-calculator | `/fuel-cost-calculator/` | 0.7 | ✅ |

**PDF tools (22)**

| mode | path | prio | on disk |
|---|---|---|---|
| pdf-compressor | `/pdf-compressor/` | 0.9 | ✅ |
| pdf-merger | `/pdf-merger/` | 0.9 | ✅ |
| pdf-splitter | `/pdf-splitter/` | 0.8 | ✅ |
| pdf-to-jpg | `/pdf-to-jpg/` | 0.8 | ✅ |
| jpg-to-pdf | `/jpg-to-pdf/` | 0.8 | ✅ |
| pdf-rotator | `/pdf-rotator/` | 0.8 | ✅ |
| pdf-page-remover | `/pdf-page-remover/` | 0.8 | ✅ |
| pdf-page-reorder | `/pdf-page-reorder/` | 0.8 | ✅ |
| pdf-watermark | `/pdf-watermark/` | 0.8 | ✅ |
| pdf-page-numbers | `/pdf-page-numbers/` | 0.8 | ✅ |
| pdf-protect | `/pdf-protect/` | 0.8 | ✅ |
| pdf-unlock | `/pdf-unlock/` | 0.8 | ✅ |
| pdf-to-html | `/pdf-to-html/` | 0.7 | ✅ |
| html-to-pdf | `/html-to-pdf/` | 0.7 | ✅ |
| pdf-crop | `/pdf-crop/` | 0.7 | ✅ |
| pdf-metadata | `/pdf-metadata/` | 0.7 | ✅ |
| pdf-organizer | `/pdf-organizer/` | 0.8 | ✅ |
| pdf-redact | `/pdf-redact/` | 0.7 | ✅ |
| pdf-compare | `/pdf-compare/` | 0.7 | ✅ |
| pdf-to-markdown | `/pdf-to-markdown/` | 0.7 | ✅ |
| pdf-extract-pages | `/pdf-extract-pages/` | 0.7 | ✅ |
| pdf-add-text | `/pdf-add-text/` | 0.7 | ✅ |

**Utility / legal (9)**

| mode | path | prio | on disk |
|---|---|---|---|
| about | `/about/` | 0.5 | ✅ |
| contact | `/contact/` | 0.5 | ✅ |
| wordpress-plugin | `/wordpress-plugin/` | 0.6 | ✅ |
| chrome-extension | `/chrome-extension/` | 0.6 | ✅ |
| sitemap-page | `/sitemap-page/` | 0.5 | ✅ |
| privacy | `/privacy/` | 0.4 | ✅ (noindex — see F6) |
| terms | `/terms/` | 0.4 | ✅ (noindex — see F6) |
| disclaimer | `/disclaimer/` | 0.4 | ✅ (noindex — see F6) |
| cookies | `/cookies/` | 0.4 | ✅ (noindex — see F6) |

---

## Checklist 2 — Sitemap generation, type-sitemap-urls.json, robots.txt

**Sitemap source:** `src/app/sitemap.ts` (`export const dynamic = 'force-static'`, line 21 — static-export safe). Computed entry count:

| Segment | Count | Source |
|---|---|---|
| Home `/` | 1 | sitemap.ts:27-34 |
| TOOL_ROUTES | 7 | sitemap.ts:37-44 |
| Blog index `/blog/` | 1 | sitemap.ts:47-52 |
| Blog posts | **51** (37 inline blog-data.ts + 13 barcode-blog-posts part-1..4 + 1 wordpress launch) | sitemap.ts:55-62 |
| `/qr-generator/<cat>/` | 38 | sitemap.ts:67-74 |
| `/qr-generator/<cat>/<type>/` | **1,282** | sitemap.ts:78-92 ← type-sitemap-urls.json |
| `/barcode/<slug>/` + `/barcode-generator/<slug>/` | 208 (104×2) | sitemap.ts:97-116 |
| `/qr-customize/<cat>/` | 38 | sitemap.ts:119-126 |
| `/bulk-qr/<cat>/` | 38 | sitemap.ts:129-136 |
| UTILITY_ROUTES | 105 (incl. 4 noindex legal — F6) | sitemap.ts:143-150 |
| **TOTAL** | **1,769** | |

- **type-sitemap-urls.json validity: VERIFIED CLEAN.** Valid JSON, shape `{url:string}` ×1,282, 0 duplicates, all URLs trailing-slashed, all under `/qr-generator/`, 1:1 with `type-data.json` keys which drive `generateStaticParams()` (see Checklist 1). Sampled 5: `/qr-generator/communication/website-url/`, `/email-address/`, `/phone-number/`, `/sms-message/`, `/whatsapp/` — all have corresponding statically generated routes.
- **Trailing-slash consistency: 100 %.** Home ends `/` (sitemap.ts:29); all registry paths end `/` (route-config.ts:31-158); type URLs verified 0 missing; barcode/cat loops append `/`. CLEAN.
- **lastmod: BROKEN (F5).** `const today = new Date().toISOString().split('T')[0]` (sitemap.ts:24) is stamped on **every** entry — legal pages and 6-month-old blog posts claim "changed today" at every deploy. Google's documented behavior: lastmod that never differs from crawl history is ignored — the site's one honest lastmod signal opportunity is burned. Fix suggestion: per-post `publishedAt`/`dateModified` for blog (data exists: blog-data.ts:29), real git mtime or fixed date for static pages.
- **noindex pages in sitemap (F6).** sitemap.ts:139-142 comment admits policy pages are noindex yet submits them: privacy/terms/disclaimer/cookies have `robots: { index: false, follow: true }` (privacy/page.tsx:17, terms:17, disclaimer:18, cookies:17) → 4 permanent GSC "Submitted URL marked noindex" warnings and diluted sitemap hygiene. (about/contact/sitemap-page/chrome-extension/wordpress-plugin are `index:true` — fine.) Fix suggestion: exclude only the 4 noindex pages from the sitemap loop; keep them crawlable via internal links (LegalContent footer links) for AdSense review.
- **robots.txt:** generated from `src/app/robots.ts` (no `public/robots.txt` exists → no dual-source conflict). Sitemap ref ✓ (robots.ts:257). `Disallow: /api/` for all major UAs ✓ (covers CF Pages Functions `/api/contact`, `/api/qr/share`). AI-bot policy: retrieval bots allowed, training bots blocked — deliberate and coherent. No `_next` blocking (correct — would break CSS/JS rendering on Googlebot; CF Pages serves `/_next/*` statically, `_routes.json` excludes them from Functions invocation, public/_routes.json:6). Google-Extended blocked — acceptable (does not affect Gemini grounding per in-file note robots.ts:84-87). **No conflict with static export. CLEAN** (one INFO: `Googlebot` rule at :89-92 is redundant with `*` at :26-30 — harmless).

## Checklist 3 — Metadata system

**Root layout (`src/app/layout.tsx`, 578 lines, read in full):**
- `metadataBase` ✓ (:33); home title 62 chars (:36); description 154 chars (:38-39).
- Title strategy: no `%s` template — each page sets its full title (documented smallpdf/ilovepdf pattern, :34-35). Titles verified unique per page (0 exact duplicate descriptions across all 97 page.tsx — node extraction).
- Canonical: home `https://qrendless.pro/` (:164). **Per-page canonical coverage: 96/97 page.tsx files** define `alternates.canonical` with trailing slash (loop-verified). The 1 miss is `/api-docs/` (F9).
- hreflang: root layout emits `en` + `x-default` → home only (:166-168); pages that define `alternates` replace it wholesale (Next metadata merge). See Checklist 6.
- OG/Twitter: complete on layout (:181-205) + explicit head fallback `<meta property="og:image">` (:272-278) so pages that set OG without images (e.g. basic-calculator/page.tsx:7-8) still get a card image. og-image.png = 1200×630, 201 KB (matches declared dims).
- robots meta: index/follow + googleBot `max-image-preview:large`, `max-snippet:-1` (:170-180) ✓.
- Viewport/themeColor: `#2224d4` (:214) — matches manifest `theme_color` ✓; `viewportFit:cover` ✓.
- GSC verification meta present (:257); Bing/Yandex placeholders commented out (:260-267) — INFO.
- Home/blog/`qr-generator` counts in copy: "70+ tools… 28 calculators, 18 image tools" (:39) vs actual registry 27 calculators / 19 image tools / 103 tools (F12, LOW).

**Sampled pages (8):** qr-generator, basic-calculator, pdf-merger, image-resizer, password-generator, qr-decoder, blog (index+article), about:
| Page | Canonical TS ✓ | hreflang | Unique title/desc | Page-level JSON-LD |
|---|---|---|---|---|
| /qr-generator/ | ✓ :58 | en+x-default :59-62 | ✓ | ToolSeoContent (see F2/F3) + landing FAQPage etc. |
| /basic-calculator/ | ✓ :6 | — (no languages key) | ✓ | none |
| /pdf-merger/ | ✓ :42 | en+x-default :43-46 | ✓ | SoftwareApplication :74-100 (correct URL), FAQPage :102-171 (visible, client :1044-1056), BreadcrumbList :173-180 (correct URL), ImageObject :182-197 |
| /image-resizer/ | ✓ :44 | en+x-default :45-48 | ✓ | own SoftwareApplication (applicationCategory list hit) |
| /password-generator/ | ✓ :6 | — | ✓ | none |
| /qr-decoder/ | ✓ :56 | en+x-default :57-60 | ✓ | ToolSeoContent only; **no Review/AggregateRating — removal confirmed** |
| /blog/ | ✓ :24 | en+x-default :25-28 | ✓ | none (listing page) |
| /blog/[slug]/ | ✓ :60 | — (canonical only) | ✓ per-post | Article :100-131 + conditional FAQ/HowTo :137-277 |
| /about/ | ✓ :12 | en+x-default | ✓ | none |
- H1 audit (repo-wide scan of every route's page+client+shell): every indexable page has exactly one visible H1 — via client (basic-calculator:388, BarcodeGeneratorClient:364, barcode/[type]:263), via shell (GeneratorToolShell:72-74, ImageToolShell, PdfToolHero:39, LegalContent:51/192), via ToolSeoContent (tool pages), or landing (BlogPage:83, BlogArticlePage:210). **EXCEPTION — dual H1 on the 7 QR landing routes** (F10, LOW): e.g. `/qr-expiry-checker/` renders ExpiryCheckerLandingPage `<h1 class="sr-only">` (ExpiryCheckerLandingPage.tsx:103) **and** ToolSeoContent `<h1>` (qr-expiry-checker/page.tsx:117); `/qr-generator/` renders QRGeneratorLandingPage.tsx:1548 `<h1>` + ToolSeoContent `<h1>` (qr-generator/page.tsx:95) — AppPageShell renders landing pages in default step (AppPageShell.tsx:1121-1211).
- Schema coverage gap: **~42 calculator/generator tool pages have NO page-level JSON-LD at all** (52 page.tsx files contain neither `ld+json` nor `ToolSeoContent`; 42 are tools, 10 are legal/static/about/blog-index) — they rely solely on the layout-global schemas. Suggestion: route them through ToolSeoContent (after fixing F2/F3) or add minimal SoftwareApplication.

## Checklist 4 — Schema validity risks

- **AggregateRating/reviewCount that can't be verified: NONE** — zero `aggregateRating`/`reviewRating`/`ratingValue`/`reviewCount` emitted anywhere in src/ (grep; only stale comment expiry-schemas.ts:11). GSC item 12 verified clean.
- **FAQPage without visible FAQ (F1, MEDIUM):** layout.tsx:413-482 emits a 7-question generic FAQPage into the head of **every page** (home, 103 tools, legal, blog…). ToolSeoContent renders features/use-cases but **not** these Q&As; calculators render their own guide text. So on the majority of the site's ~1,769 pages the FAQ schema describes content Google cannot see on that URL — the exact "content doesn't match structured data" pattern Google's spammy-structured-data policy targets (post-Aug-2023 FAQ rich results are mostly suppressed, so impact is risk-not-penalty today). Page-specific FAQPages ARE visible: pdf-merger (client :1044-1056), barcode/[type] (:382-401), qr types (:128-133), landing pages' own FAQ sections. Fix suggestion: render the generic FAQ visually on pages that lack one (e.g. in ToolSeoContent), or gate the layout FAQPage to pages that actually display it.
- **Global HowTo** (layout.tsx:485-522) — same mismatch pattern; HowTo rich results deprecated by Google (Sept 2023) — LOW.
- **Multiple schema blocks with conflicting @id/urls (F3/F4, MEDIUM):** no `@id` anywhere; conflicts by URL:
  - `ToolSeoContent` BreadcrumbList ListItem position 2 `item: "https://qrendless.pro/"` (ToolSeoContent.tsx:80-88) — current-page crumb points at homepage. Comment at :68 claims "includes current page… (was broken in layout.tsx)" — the bug survives in the shared component. Affects 12 routes incl. home + all 7 QR landing routes.
  - `ToolSeoContent` SoftwareApplication `url: "https://qrendless.pro/"` (:95-119) — on `/pdf-merger/`-style pages that also declare their own correct-URL SoftwareApplication, and on landing routes that declare WebApplication (expiry-schemas.ts:208-238) → 2-3 application entities per page disagreeing about the page's URL. `/qr-expiry-checker/` worst case: SoftwareApplication (:146-187) + WebApplication (:208-238) + ToolSeoContent SoftwareApplication(home) + 2 BreadcrumbLists (:189-206 + ToolSeoContent:69-91).
  - Fix suggestion: make ToolSeoContent accept the current path (prop or `headers()`-free constant per route) and emit one canonical BreadcrumbList + one application entity; drop the second.
- **Invalid enum (F11, LOW):** `applicationCategory: 'UtilitiesApplication'` is not a schema.org value (valid: `UtilityApplication`). 17 JSON-LD instances / 10 files: ToolSeoContent.tsx:102; expiry-schemas.ts:150,215; BulkQRLandingPage.tsx:318,413; ScannerLandingPage.tsx:301,357; DecoderLandingPage.tsx:352,391; QRGeneratorLandingPage.tsx:319,375; EnhancerLandingPage.tsx:300,358; CustomizeLandingPage.tsx:273,336; image-flipper/page.tsx:52. Also present as a (non-emitted) Next metadata key at qr-expiry-checker/page.tsx:56.
- **Escaping in JSON-LD: CLEAN.** All blocks are `JSON.stringify`ed static objects; dynamic type-page strings (`td.typeDescription`, category names from type-data.json) pass through JSON.stringify ([type]/page.tsx:94-96) → quotes/`</script>` safely escaped; blog HTML content is never embedded in schema (only metadata fields, blog/[slug]:100-131).
- **Other:** WebSite SearchAction `urlTemplate: ".../?q={search_term_string}"` (layout.tsx:357-364) — no `?q=` results view exists → invalid SearchAction per Google requirements (PROBABLE, LOW). ImageObject with `representativeOfPage:true` for the home demo image emitted on every page (layout.tsx:523-543) — misleading off-home — INFO. qr-generator/[category]/[type] page title pattern appends `| QREndless` while parent tool pages don't — brand-suffix inconsistency, INFO.

## Checklist 5 — Blog SEO

- **Data model** (`src/lib/blog-data.ts:22-39`): per-post `slug, title, description, category, readTime, publishedAt (ISO 'YYYY-MM-DD'), coverImage, coverImageAlt, contentImage, contentImageAlt, content(HTML)`. **51 posts** (37 inline + 13 barcode guides + 1 launch). Dates verified in the past relative to build date (2026-10-25) — e.g. `publishedAt: '2026-01-15'`.
- **Sitemap:** all 51 post URLs `/blog/<slug>/` (sitemap.ts:55-62); parity with `generateStaticParams` (blog/[slug]/page.tsx:15-19, same BLOG_POSTS) ✓. Blog index `/blog/` ✓.
- **Internal linking: strong** — 600+ tool links from article HTML (`/qr-generator/` ×148, `/qr-customize/` ×87, barcode tools ×90+…). **BUT 5 broken links (F7):**
  - `href="/check-digit-calculator-guide/"` ×3 → no such route (real: `/check-digit-calculator/`) — part-3.ts:380, 388, 410.
  - `href="/bulk-qr-code-generator/"` ×2 → no such route (real: `/bulk-qr/`) — blog-data.ts:2989, 3058.
- **H1 uniqueness: ✓** — BlogPage.tsx:83 (index), BlogArticlePage.tsx:210 (article), article HTML starts at `<h2>`/`<h3>` (blog-data.ts:55+). Hierarchy on sampled articles (how-qr-codes-work, barcode posts): H1 → H2 sections → H3 subsections ✓.
- **Images:** every post carries `coverImageAlt` + `contentImageAlt`; inline `<img>` tags have alt + `loading="lazy"` (blog-data.ts:79-80, 944). No `width`/`height` attributes → CLS (cross-ref Task 4 perf finding) — INFO.
- **Article schema** (blog/[slug]:100-131): `datePublished`/`dateModified` = ISO `publishedAt` ✓; Organization author/publisher ✓; `wordCount` computed ✓; `publisher.logo` = `/favicon.svg` — Google's logo guidance prefers raster ≥96×96 px; SVG may be rejected in parsing — LOW/INFO.
- **Conditional FAQPage+HowTo** hardcoded for `wifi-qr-code-generator` only (blog/[slug]:137-277) — 10 Q&As; assume visible in that article's FAQ section (NEEDS-RUNTIME-CHECK) — INFO.
- **Index metadata:** `/blog/` title "QR Code Guides, Tutorials & Best Practices" + description mention only QR — blog now includes 13 barcode guides + WordPress launch — LOW (broaden title/description).
- Perf cross-ref (not re-counted): blog-data.ts (~233 KB gz) shipped client-side on blog routes (Task 4 HIGH).

## Checklist 6 — hreflang

Single-language site (`<html lang="en">`, layout.tsx:228).
- **No bogus multi-language set is emitted anywhere** — all `languages` values are `{en: <self>, 'x-default': <self>}` → **correct** for a single-locale site (x-default-only would also be fine).
- Coverage is **partial/inconsistent**: pages that define `alternates` with a `languages` key emit hreflang (qr-generator:59-62, pdf-merger:43-46, image-resizer:45-48, qr-decoder:57-60, blog index:25-28, about:13…), while ~40 tool pages + all blog articles define `alternates.canonical` only (basic-calculator:6, password-generator:6, percentage-calculator, blog/[slug]:59-61…) → those pages emit **no** hreflang at all. Mixed presence is harmless (Google treats missing hreflang as "no language targeting"), but it's noise. Suggestion: pick one — either drop `languages` everywhere (cleanest for single-locale) or add to the canonical helper used by all pages. **INFO.**

## Checklist 7 — Trailing slashes & redirects

- `trailingSlash: true` (next.config.ts:18) → static export emits `/path/index.html`; canonicals + sitemap + internal links agree.
- **Internal link consistency: VERIFIED CLEAN.** Sweeps over `href="/x"` (double+single quoted), template literals `` href={`/${...}`} `` and `router.push/replace('/x')` found **0** non-trailing-slash internal links in src/**. Dynamic builders all append `/` (e.g. barcode/[type]:230,418,446; sitemap-page:183,274 uses registry paths).
- `public/_redirects`: explicit 301s for 14 non-slash paths + 6 slug migrations (google|microsoft|apple-ecosystem → -services) + 10 removed-type redirects (legal-compliance/*, pdf-contract-qr) — good hygiene. Note: CF Pages additionally auto-redirects any `/path` → `/path/` (308) for directory indexes, so the 14 explicit 301s are redundant but harmless; mixed 301/308 statuses for the same class of URL — INFO. `/qr-expiry-checker`, `/wordpress-plugin`, `/chrome-extension` etc. are absent from `_redirects` but covered by the automatic 308 (NEEDS-RUNTIME-CHECK: `curl -I https://qrendless.pro/qr-expiry-checker` expect 301/308 → 200).
- One schema-level nit: expiry BreadcrumbList home item without slash `https://qrendless.pro` (expiry-schemas.ts:197) vs `https://qrendless.pro/` elsewhere — INFO.

## Checklist 8 — 404 page

- `src/app/not-found.tsx` exists (24 lines): "404 / Page not found / Go Home". Static export emits `out/404.html`; **Cloudflare Pages serves it with HTTP 404 status for unmatched paths** — platform behavior, correct by default (NEEDS-RUNTIME-CHECK: `curl -I https://qrendless.pro/does-not-exist` → expect 404).
- Next automatically emits `<meta name="robots" content="noindex">` on the 404 page — no manual action needed.
- Minimal 404 (single link, no search/tool suggestions) — INFO: add links to top tools to convert 404 traffic (e.g. the 5 broken blog links land here).
- App-level `error.tsx` + `global-error.tsx` exist for runtime errors (with Retry/Go-Home per Task 3).

## Checklist 9 — PWA / manifest / icons

- `public/manifest.json`: complete — name/short_name, `start_url:"/"`, `scope:"/"`, standalone, `lang:"en"`, `theme_color:"#2224d4"` == viewport themeColor (layout.tsx:214) ✓, icons 192/512 + **maskable** variants + SVG, screenshots (wide+narrow), **8 shortcuts** all with trailing-slash URLs ✓.
- Icons: favicon.ico + favicon.svg + 192/512 PNG declared in metadata.icons (layout.tsx:151-162) AND duplicated as raw `<link>` tags for browser compat (:230-235); `apple-touch-icon.png` (180×180) declared (:158-161, :235) and present in public/ ✓.
- Manifest linked twice harmlessly (metadata `manifest:"/manifest.json"` :150 + `<link rel=manifest>` :299) — INFO.
- SW (`public/sw.js`) + update-guard + offline page present; `/offline/` fallback is a real crawlable HTML page with **no robots meta** → could get indexed as a junk URL — LOW (suggest `<meta name="robots" content="noindex">`).

## Checklist 10 — Content quality signals

- **Duplicate meta descriptions: 0 exact duplicates** across all 97 page.tsx (programmatic extraction) — CLEAN.
- **Title length extremes:** 6 titles ≥ 79 chars → SERP truncation (pixel limit ~580 px ≈ 60 chars): fraction-calculator 87, sales-tax-calculator 84, check-digit-calculator 82, loan-calculator 81, concrete-calculator 80, percentage-calculator 79 — LOW (drop ` | QREndless` on tool pages, which is already the stated convention — these pages violate it). Shortest: legal pages 19-26 chars (fine).
- **Thin content:** every tool page has visible unique content (guide sections in clients, ToolSeoContent, landing pages); calculators carry long-form "A-to-Z Guide" H2+H3 sections (PercentageCalculatorClient:60-350). Only true thin page = `/api-docs/` (F9). Utility priorities 0.4-0.5 in registry — appropriate.
- **Stale numbers across copy (F12, LOW):** "70+" vs 103 tools; "28 calculators" vs 27; "18 image tools" vs 19 (layout.tsx:39, page.tsx:24/54, WebSite schema :354, manifest description); about page "6 free QR code tools" (about/page.tsx:9); "1,421+ types" (qr-generator/page.tsx:17) vs keyword "1459 QR types" (:42) vs llms.txt "1400+"; layout comment "1673+ URLs" (:236) vs 1,769 actual.
- llms.txt present and accurate-ish (public/llms.txt) — INFO (update numbers with F12).

## Checklist 11 — Performance-SEO

- **AdSense:** loader `<script async src="pagead2.googlesyndication.com/...">` in head (layout.tsx:337-341) — async, non-blocking, no CLS from head; ad slots render in footers only. Deliberate non-consent-gated loader (documented GDPR-safe pattern :326-336). CLEAN.
- **GA consent default:** synchronous 7.9 KB `/js/ga-consent-default.js` first in head (:324-325) — intentional (must precede gtag); gtag via GoogleAnalytics component with Consent Mode `denied` default (GoogleAnalytics.tsx:14-22). CLEAN.
- **Fonts:** next/font self-hosted Geist/Geist Mono with `display:swap` (:18-29) → zero render-blocking Google Fonts CSS; customize fonts lazy-loaded on demand (lazy-fonts.ts:12-29, onerror handled). Preconnects present for fonts.googleapis.com/gstatic.com + googletagmanager + google-analytics + cloudflareinsights (:289-298) — but the 2 Google-Fonts preconnects are wasted on pages that never load them (fonts load only inside Customize) — INFO.
- **Rendering:** SRI enabled (next.config.ts:56-58), images unoptimized (static-export constraint), sitemap/robots force-static. CLEAN.

## Checklist 12 — GSC reviewRating follow-up

- Repo-wide grep `reviewRating|ratingValue|reviewCount|aggregateRating|AggregateRating` over src/: **single hit = stale comment** expiry-schemas.ts:11 ("SoftwareApplication — full app metadata + aggregateRating + offers") — the actual schema objects (:146-187) contain **no** rating fields. `/qr-decoder/` page + layout carry no Review schema (removal in commit 2aca1875 confirmed). **No other page emits rating markup → GSC reviewSnippet/reviewRating issue is fully retired.** Suggestion: delete the stale comment to prevent regression copy-paste.

---

## Findings table

| # | Sev | Status | Finding | Evidence | Impact | Fix suggestion (not applied) |
|---|---|---|---|---|---|---|
| F1 | MEDIUM | CONFIRMED | Global FAQPage JSON-LD on every page; 7 generic Q&As not visually present on most pages (incl. 42 schema-less tool pages, legal, blog) | layout.tsx:416-482; ToolSeoContent.tsx renders no FAQ; basic-calculator client has no FAQ section | Structured-data/content mismatch site-wide → spammy-structured-data risk, SERP FAQ loss (already deprecated Aug 2023) | Gate layout FAQPage to pages that visibly render those Q&As, or render them visually in ToolSeoContent |
| F2 | MEDIUM | CONFIRMED | BreadcrumbList position-2 `item` = `https://qrendless.pro/` (homepage) on all 12 ToolSeoContent routes — comment claims fixed | ToolSeoContent.tsx:80-88 (`item: \`https://qrendless.pro/\`` at :86), comment :68 | Breadcrumb rich result impossible/wrong on flagship routes (home, /qr-generator/, all QR tools) | Pass current route path into ToolSeoContent; emit `item: BASE_URL + path` |
| F3 | MEDIUM | CONFIRMED | SoftwareApplication `url: "https://qrendless.pro/"` hardcoded in shared ToolSeoContent → conflicts with correct per-page app schemas | ToolSeoContent.tsx:111 vs pdf-merger/page.tsx:80, expiry-schemas.ts:152,214 | Entity conflict: page says it *is* the homepage app; dilutes per-tool entity separation the layout comments promise (layout.tsx:368-371) | Same fix as F2 — per-route URL prop |
| F4 | MEDIUM | CONFIRMED | `/qr-expiry-checker/` ships 3 application entities + 2 BreadcrumbLists in one head (same pattern on 6 sibling landing routes) | expiry-schemas.ts:146-187, 189-206, 208-238 + ToolSeoContent.tsx:95-119, 69-91 via qr-expiry-checker/page.tsx:108-139 | Google must pick among conflicting entities; ambiguous breadcrumbs; wasted head weight | Deduplicate: one WebApplication + one BreadcrumbList per page |
| F5 | MEDIUM | CONFIRMED | Sitemap lastmod = build date for ALL 1,769 URLs (incl. immutable legal pages, old posts) | sitemap.ts:24 (`today`), applied :30,:41,:49,:58,:70,:88,:102,:113,:122,:133,:146 | Google distrusts → ignores lastmod entirely; crawl scheduling degraded for a 1.7k-URL site | Use per-post publishedAt for blog; static date or git mtime for the rest |
| F6 | MEDIUM | CONFIRMED | 4 noindex pages submitted in sitemap.xml (privacy, terms, disclaimer, cookies) | route-config.ts:155-158; privacy/page.tsx:17, terms:17, disclaimer:18, cookies:17; sitemap.ts:143-150 | Permanent GSC "Submitted URL marked noindex" warnings ×4; sitemap noise | Filter the 4 noindex paths out of the sitemap loop (keep discoverable via footer links) |
| F7 | MEDIUM | CONFIRMED | 5 broken internal links in blog articles | part-3.ts:380,388,410 (`/check-digit-calculator-guide/`); blog-data.ts:2989,3058 (`/bulk-qr-code-generator/`) | Visitors+crawlers hit 404; link equity wasted on 404 | Point to `/check-digit-calculator/` and `/bulk-qr/` |
| F8 | MEDIUM | CONFIRMED | `/pdf/` hub missing from route-config → absent from sitemap.xml AND HTML sitemap-page, despite being indexable + footer-linked site-wide | src/app/pdf/page.tsx:14-25 (canonical `/pdf/`); PremiumFooter.tsx:798; not in route-config.ts; sitemap-page.tsx builds only from route-config | "PDF tools" money-hub page excluded from discovery surfaces; slow indexing/rank for hub keywords | Add `{ mode:'pdf', path:'/pdf/', priority:0.9 }` to UTILITY_ROUTES (auto-updates sitemap + sitemap-page) |
| F9 | LOW | CONFIRMED (canonical inheritance PROBABLE→NEEDS-RUNTIME-CHECK on built HTML) | `/api-docs/`: thin "coming soon", index:true, zero internal links, not in sitemap, **no own canonical** → inherits root layout canonical `https://qrendless.pro/` | api-docs/page.tsx:6-10 (no alternates); layout.tsx:164; 0 hits for `"/api-docs` in src links | If crawled: canonical-to-homepage signal from a non-duplicate page; page dropped from index | Add `alternates.canonical: '/api-docs/'` + `robots: index:false` while stub, or link it properly when API ships |
| F10 | LOW | CONFIRMED | Dual visible H1 on 7 QR landing routes (landing H1 + ToolSeoContent H1 in static HTML); `/qr-expiry-checker/` adds sr-only H1 | QRGeneratorLandingPage.tsx:1548 + qr-generator/page.tsx:95; ExpiryCheckerLandingPage.tsx:103 + qr-expiry-checker/page.tsx:117; AppPageShell.tsx:1121-1211 | Diluted heading signal, inconsistent with one-H1 convention elsewhere | Hide/de-H1 ToolSeoContent title when a landing H1 exists (demote to `<p>`/h2), or drop landing sr-only H1 |
| F11 | LOW | CONFIRMED | Invalid schema.org enum `applicationCategory:'UtilitiesApplication'` ×17 (valid: `UtilityApplication`; 30 files already correct) | ToolSeoContent.tsx:102; expiry-schemas.ts:150,215; BulkQR/Scanner/Decoder/QRGenerator/Enhancer/Customize LandingPages ×2 each; image-flipper/page.tsx:52 | Rich-result validation errors; ignored applicationCategory | Global rename to `UtilityApplication` |
| F12 | LOW | CONFIRMED | Stale counts in metadata/copy: "70+ tools / 28 calculators / 18 image tools" (actual 103 / 27 / 19); about "6 QR tools"; "1,421+ vs 1459 vs 1400+" types; layout comment "1673+ URLs" vs 1,769 | layout.tsx:39,354; page.tsx:24,54; about/page.tsx:9; qr-generator/page.tsx:17,42; llms.txt:3; layout.tsx:236 | Trust/quality signal; inconsistent entity facts for Google | Single source of truth constants (route-config) interpolated into copy |
| F13 | LOW | CONFIRMED | 6 tool titles ≥79 chars → SERP truncation; violate stated "no brand suffix on tools" rule | fraction-calculator 87 (page.tsx:4), sales-tax 84, check-digit 82, loan 81, concrete 80, percentage 79 | CTR loss on truncation | Trim to ≤60 chars; drop ` \| QREndless` |
| F14 | LOW | PROBABLE | WebSite SearchAction targets `/?q=` which doesn't render results | layout.tsx:357-364 | Invalid SearchAction → no sitelinks searchbox eligibility | Implement ?q= handler or remove potentialAction |
| F15 | LOW | CONFIRMED | `/offline/` fallback page crawlable+indexable (no robots meta) | public/offline/index.html | Junk URL in index possible | Add `<meta name="robots" content="noindex">` |
| F16 | INFO | CONFIRMED | hreflang present on ~55 pages, absent on ~40 tool pages + blog articles (canonical-only) | qr-generator:59-62 vs basic-calculator:6, blog/[slug]:59-61 | Harmless inconsistency (single-locale) | Standardize: drop `languages` everywhere or add everywhere |
| F17 | INFO | CONFIRMED | 301 (_redirects) vs 308 (CF Pages auto) mixed redirect statuses; _redirects covers only 14 paths | public/_redirects:9-33 | Cosmetic crawl-stat noise | Fine as-is; optionally document reliance on CF auto-308 |
| F18 | INFO | CONFIRMED | Redundant robots.ts rules (Googlebot duplicates `*`; Twitterbot/facebookexternalhit allow-without-disallow) | robots.ts:89-92, 244-255 | None | Optional cleanup |
| F19 | INFO | CONFIRMED | Article publisher.logo is SVG favicon (raster ≥96px preferred) | blog/[slug]/page.tsx:120-123 | Possible Article rich-result logo rejection | Point to icon-512.png |
| F20 | INFO | CONFIRMED | Blog index title/description scope only "QR Code" though blog covers barcode/WordPress | blog/page.tsx:11-13 | Keyword mismatch | Broaden to "QR & Barcode Guides" |
| F21 | INFO | NEEDS-RUNTIME-CHECK | Built-HTML verification (no out/ dir in repo): single canonical per page, hreflang rendering, 404 status, CF auto-308 | layout boundary comments qr-generator/layout.tsx:1-18, qr-decoder/layout.tsx:1-16 describe past dual-canonical issue; fix in code, unverified in output | — | One build + curl sample (home, /qr-generator/, /qr-expiry-checker/, /api-docs/, 404) |
| F22 | INFO | CONFIRMED | Manifest linked twice (metadata + `<link>`); 2 wasted font preconnects site-wide | layout.tsx:150,299,289-293 | Negligible | Optional dedupe/conditional preconnect |
| F23 | INFO | CONFIRMED | Googlebot rule redundant in robots.ts; llms.txt present; Bing/Yandex verification placeholders unfilled; robots.ts `Google-Agent`/`Google-NotebookLM` UAs speculative | robots.ts:94-102; layout.tsx:260-267 | None | Fill Bing verification when ready |
| F24 | INFO | CONFIRMED | expiry BreadcrumbList home item lacks trailing slash (inconsistent with all other schema URLs) | expiry-schemas.ts:197 | None | Add `/` |
| F25 | INFO | CONFIRMED | Stale comment claims aggregateRating is emitted (it is not) | expiry-schemas.ts:11 | Regression-bait | Delete comment |

Severity totals: **CRITICAL 0 · HIGH 0 · MEDIUM 7 (F1-F8) · LOW 7 (F9-F15) · INFO 11 (F16-F25, incl. groupings)**

---

## Verified-clean list

1. **Registry↔disk parity 112/112** — no dead registry URLs, no missing tool pages (full table above).
2. **1,282 type URLs ↔ type-data.json ↔ generateStaticParams 1:1** — zero soft-404 risk; 0 duplicates; 100 % trailing slash; all 38 category slugs valid (type-sitemap-urls.json, type-data.json, [type]/page.tsx:24-29).
3. **Barcode 104 slugs ×2 routes** — collision-de-duped slug map (barcode-catalog.ts:210-224); both `[type]` routes statically generate the full set; `notFound()` guards.
4. **Sitemap count 1,769 = computed sum of segments; trailing-slash 100 %; blog index + 51 posts included; barcode-category and QR-category routes all statically generated.**
5. **robots.txt:** single source (src/app/robots.ts), sitemap ref, `/api/` blocked, no static-export conflict, no public/robots.txt duplication; sensible AI-bot allow/block policy; `_routes.json` correctly excludes robots/sitemap from Functions.
6. **Per-page canonicals: 96/97 page.tsx** (only `/api-docs/` misses) — all trailing-slashed, matching sitemap exactly.
7. **0 duplicate meta descriptions** repo-wide; unique titles/descriptions on all sampled + dynamic pages (category/type/blog metadata templated per entity).
8. **0 non-trailing-slash internal links** in src (all href formats swept); slug-migration + removed-type 301s present in `_redirects`.
9. **No reviewRating/aggregateRating/reviewCount emitted anywhere** (GSC issue retired); qr-decoder clean.
10. **All FAQPage/HowTo page-level schemas match visible on-page content** (pdf-merger, barcode/[type], qr types, landing pages).
11. **Blog: 51 posts sitemap-parity; ISO-8601 dates; single H1 per page; alt text on all cover+content images; Article schema with author/publisher/wordCount; 600+ internal tool links.**
12. **Manifest + icons complete** (maskable, screenshots, shortcuts with trailing slashes, theme-color match); apple-touch-icon wired; GSC verification meta present.
13. **404 page exists (not-found.tsx)**; error.tsx/global-error.tsx present.
14. **Performance-SEO:** async AdSense, sync-consent-first GA pattern, self-hosted swap fonts, lazy Google-Fonts loader with onerror, all 5 relevant preconnects, SRI on.
15. **JSON-LD escaping safe** — everything JSON.stringify'd; dynamic strings from type-data.json can't break script context.

## Suggested next actions (priority order)

1. Fix ToolSeoContent.tsx breadcrumb + SoftwareApplication URL (F2/F3/F4) — one file, 12 routes, biggest schema win.
2. Add `/pdf/` to route-config UTILITY_ROUTES (F8) — one line, auto-syncs sitemap + sitemap-page.
3. Exclude the 4 noindex legal pages from sitemap loop (F6) + fix 5 broken blog links (F7).
4. Rework sitemap lastmod sources (F5); gate/visualize the global FAQPage (F1).
5. Rename `UtilitiesApplication` → `UtilityApplication` globally (F11); add `/api-docs/` canonical/noindex (F9).
6. Build once and run the F21 curl verification (canonical count, 404 status, 308 redirects).
