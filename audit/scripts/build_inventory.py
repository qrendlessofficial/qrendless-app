#!/usr/bin/env python3
"""Build audit/INVENTORY.csv (+TEMPLATES.csv) from S1+S2+S3. A=/home/z/my-project/audit (persistent)."""
import csv
from collections import defaultdict

A = '/home/z/my-project/audit'
def lines(p): return [l.strip().rstrip('/') or '/' for l in open(p) if l.strip()]
s1 = set(lines(f'{A}/discovery/S1-expanded.txt'))
s2 = set(lines(f'{A}/discovery/S2-urls.txt'))
s3 = set(lines(f'{A}/discovery/S3-route-config.txt'))
allu = s1 | s2 | s3

def category(u):
    p = u.strip('/')
    if p == '': return 'Home', 'Home'
    if p.startswith('blog'): return 'Blog', 'Blog'
    if p in ('about', 'contact'): return 'Company', p.capitalize()
    if p in ('privacy', 'terms', 'disclaimer', 'cookies'): return 'Legal', p.capitalize()
    if p in ('wordpress-plugin', 'chrome-extension', 'api-docs', 'sitemap-page'): return 'Utility', p
    qr = ('qr-generator', 'bulk-qr', 'qr-customize', 'qr-scanner', 'qr-decoder', 'qr-enhancer', 'qr-expiry-checker')
    if p in qr or p.startswith(('qr-generator/', 'bulk-qr/', 'qr-customize/')): return 'QR Codes', p.split('/')[0]
    if p.startswith(('barcode', 'gs1-')) or p in ('sscc-generator', 'check-digit-calculator', 'zpl-generator', 'document-scanner', 'bulk-barcode'):
        return 'Barcode & Scanning', p.split('/')[0]
    if p.startswith('image-') or p in ('bulk-image-resizer', 'label-cover-designer', 'book-cover-designer', 'jpg-to-pdf'):
        return 'Image Tools', p
    if p.startswith('pdf-') or p in ('text-to-pdf', 'blank-pdf', 'html-to-pdf', 'pdf'): return 'PDF Tools', p
    if p in ('password-generator', 'passphrase-generator', 'uuid-generator', 'lorem-ipsum-generator', 'color-palette-generator', 'css-gradient-generator', 'box-shadow-generator', 'hash-generator', 'base64-encoder-decoder', 'url-encoder-decoder', 'slug-generator', 'text-case-converter', 'dummy-data-generator', 'robots-txt-generator', 'meta-tag-generator'):
        return 'Generators', p
    if p == 'calculators' or 'calculator' in p or p in ('unit-converter', 'statistics-calculator', 'day-counter', 'day-of-the-week-calculator', 'shoe-size-conversion', 'roman-numeral-converter', 'dice-roller', 'random-number-generator'):
        return 'Calculators', p
    return 'Uncategorized', p

def template(u):
    p = u.strip('/')
    if p.startswith('qr-generator/'):
        return 'qr-generator-type-page' if len(p.split('/')) == 3 else 'qr-generator-category-page'
    if p.startswith(('bulk-qr/', 'qr-customize/')): return p.split('/')[0] + '-category-page'
    if p.startswith('barcode-generator/'): return 'barcode-generator-type-page'
    if p.startswith('barcode/'): return 'barcode-type-page'
    if p.startswith('blog/'): return 'blog-post'
    return p or 'home'

HEAVY_PAT = ('pdf-', 'image-', 'barcode-scanner', 'barcode-billing-scanner', 'document-scanner', 'qr-scanner', 'qr-decoder',
             'barcode-generator', 'bulk-qr', 'qr-customize', 'barcode-labels', 'bulk-barcode', 'barcode-embed', 'barcode-enhancer',
             'label-cover-designer', 'book-cover-designer', 'sscc-generator', 'zpl-generator', 'gs1-digital-link', 'jpg-to-pdf', 'text-to-pdf', 'blank-pdf', 'html-to-pdf', 'image-to-pdf')
def tier(u, ar):
    p = u.strip('/')
    if ar == 'H': return 'CONTENT'
    if p.startswith(('qr-generator/', 'barcode-generator/', 'barcode/', 'bulk-qr/', 'qr-customize/')): return 'GENERATED'
    if p.startswith(HEAVY_PAT) or p in HEAVY_PAT: return 'HEAVY'
    return 'LIGHT'

def archetype(u):
    p = u.strip('/')
    if p in ('qr-scanner', 'barcode-scanner', 'barcode-billing-scanner', 'document-scanner'): return 'D'
    if p in ('', 'about', 'contact', 'privacy', 'terms', 'disclaimer', 'cookies', 'api-docs', 'sitemap-page', 'wordpress-plugin', 'chrome-extension', 'blog', 'calculators', 'pdf', 'barcode-generator', 'qr-generator', 'bulk-qr', 'qr-customize') or p.startswith('blog/'): return 'H'
    if p.startswith(('qr-generator/', 'barcode-generator/', 'barcode/', 'bulk-qr/', 'qr-customize/')) or p in ('css-gradient-generator', 'box-shadow-generator', 'color-palette-generator', 'sscc-generator', 'gs1-digital-link', 'zpl-generator', 'barcode-embed', 'barcode-labels', 'barcode-enhancer', 'bulk-barcode'): return 'C'
    if p in ('image-cropper', 'image-rotator', 'image-flipper', 'image-collage', 'image-combiner', 'image-watermark', 'image-border', 'image-splitter', 'pdf-organizer', 'pdf-page-reorder', 'pdf-crop', 'pdf-annotate', 'pdf-sign', 'pdf-redact', 'pdf-form-maker', 'pdf-form-filler', 'book-cover-designer', 'label-cover-designer', 'pdf-booklet', 'pdf-background', 'pdf-header-footer', 'pdf-bates-numbering', 'pdf-page-numbers', 'pdf-add-image', 'pdf-add-text', 'pdf-watermark', 'pdf-links', 'pdf-bookmarks', 'pdf-attachments', 'image-color-picker', 'image-to-pixel', 'image-to-bw', 'image-to-blur', 'image-to-oil-painting', 'image-exif-remover'): return 'E'
    if p in ('base64-encoder-decoder', 'url-encoder-decoder', 'hash-generator', 'slug-generator', 'text-case-converter', 'lorem-ipsum-generator', 'dummy-data-generator', 'robots-txt-generator', 'meta-tag-generator', 'uuid-generator', 'password-generator', 'passphrase-generator', 'qr-decoder', 'barcode-lookup', 'barcode-validator', 'barcode-verifier', 'gs1-prefix-lookup', 'check-digit-calculator', 'pdf-to-text', 'pdf-to-markdown', 'pdf-to-html', 'pdf-word-count', 'text-to-pdf', 'html-to-pdf'): return 'B'
    if p in ('pdf-ocr', 'pdf-to-word', 'pdf-compare', 'pdf-sanitize', 'pdf-image-extract', 'pdf-metadata', 'qr-expiry-checker'): return 'G'
    if p == 'calculators' or 'calculator' in p or p.endswith(('-converter', '-conversion')) or p in ('unit-converter', 'day-counter', 'dice-roller', 'random-number-generator', 'statistics-calculator'): return 'F'
    if p.startswith(('pdf-', 'image-')) or p in ('jpg-to-pdf', 'blank-pdf', 'bulk-image-resizer', 'image-resizer'): return 'A'
    return 'H'

rows, tpl_urls = [], defaultdict(list)
for i, u in enumerate(sorted(allu)):
    cat, sub = category(u); ar = archetype(u); t = template(u); tr = tier(u, ar)
    found = '+'.join(s for s, S in (('S1', s1), ('S2', s2), ('S3', s3)) if u in S) or 'NONE'
    tool = u.strip('/').split('/')[-1].replace('-', ' ').title() if u.strip('/') else 'Home'
    rows.append([i + 1, cat, sub, tool, u, ar, t, tr, found, 'NOT_TESTED'])
    tpl_urls[t].append(u)

with open(f'{A}/INVENTORY.csv', 'w', newline='') as f:
    w = csv.writer(f); w.writerow(['ID', 'category', 'subcategory', 'tool', 'URL', 'archetype', 'template', 'tier', 'found_in', 'status']); w.writerows(rows)
with open(f'{A}/TEMPLATES.csv', 'w', newline='') as f:
    w = csv.writer(f); w.writerow(['template', 'url_count', 'tiers', 'structure'])
    for t in sorted(tpl_urls):
        ts = sorted(set(tier(u, archetype(u)) for u in tpl_urls[t]))
        w.writerow([t, len(tpl_urls[t]), '+'.join(ts), 'KEEP'])

only = defaultdict(list)
for u in sorted(allu):
    srcs = [s for s, S in (('S1', s1), ('S2', s2), ('S3', s3)) if u in S]
    if len(srcs) < 3: only['+'.join(srcs)].append(u)
rep = [f'S1: {len(s1)}  S2: {len(s2)}  S3: {len(s3)}  UNION: {len(allu)}', '-- not in all sources --']
for k in sorted(only, key=lambda x: -len(only[x])): rep.append(f'  [{k}]: {len(only[k])} e.g. {only[k][:3]}')
cats = defaultdict(int)
for u in allu: cats[category(u)[0]] += 1
rep.append('-- categories --')
for c, n in sorted(cats.items(), key=lambda x: -x[1]): rep.append(f'  {c}: {n}')
open(f'{A}/discovery/reconciliation.txt', 'w').write('\n'.join(rep) + '\n')
print('\n'.join(rep[-14:])); print(f'INVENTORY: {len(rows)} rows, {len(tpl_urls)} templates')
