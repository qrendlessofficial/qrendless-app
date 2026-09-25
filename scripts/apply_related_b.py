#!/usr/bin/env python3
"""
Apply RelatedPdfTools shared component to 10 PDF tool files (Batch B, Task 29-B).

For each file:
  - Step A: add `import RelatedPdfTools from '@/components/shared/RelatedPdfTools';`
            immediately after the PdfToolNavRail import (idempotent).
  - Step B: replace the inline SECTION 6.5 comment + `<section className="bg-muted/20
            scroll-mt-14">...</section>` block with the canonical replacement
            (idempotent — if `<RelatedPdfTools currentHref="..." />` is already
            present, skip).
"""

from pathlib import Path

ROOT = Path('/home/z/my-project')

FILES = [
    ('src/app/pdf-page-reorder/PdfPageReorderClient.tsx', '/pdf-page-reorder/'),
    ('src/app/pdf-protect/PdfProtectClient.tsx',         '/pdf-protect/'),
    ('src/app/pdf-redact/PdfRedactClient.tsx',           '/pdf-redact/'),
    ('src/app/pdf-rotator/PdfRotatorClient.tsx',         '/pdf-rotator/'),
    ('src/app/pdf-splitter/PdfSplitterClient.tsx',       '/pdf-splitter/'),
    ('src/app/pdf-to-html/PdfToHtmlClient.tsx',         '/pdf-to-html/'),
    ('src/app/pdf-to-jpg/PdfToJpgClient.tsx',            '/pdf-to-jpg/'),
    ('src/app/pdf-to-markdown/PdfToMarkdownClient.tsx',  '/pdf-to-markdown/'),
    ('src/app/pdf-unlock/PdfUnlockClient.tsx',           '/pdf-unlock/'),
    ('src/app/pdf-watermark/PdfWatermarkClient.tsx',     '/pdf-watermark/'),
]

IMPORT_LINE = "import RelatedPdfTools from '@/components/shared/RelatedPdfTools';"
NAV_IMPORT  = "import PdfToolNavRail from '@/components/shared/PdfToolNavRail';"

BAR = "\u2550" * 72  # ═ x72

def build_replacement(currentHref: str) -> str:
    return (
        f"        {{/* {BAR}\n"
        f"            SECTION 6.5: RELATED PDF TOOLS (A-Z of all other PDF tools)\n"
        f"            {BAR} */}}\n"
        f"        <RelatedPdfTools currentHref=\"{currentHref}\" />"
    )

for relpath, currentHref in FILES:
    path = ROOT / relpath
    text = path.read_text()
    original_text = text

    canonical_marker = f'<RelatedPdfTools currentHref="{currentHref}" />'
    already_done = canonical_marker in text

    # Step A: add import (idempotent)
    if IMPORT_LINE not in text:
        assert NAV_IMPORT in text, f"[{relpath}] Nav rail import missing; cannot anchor RelatedPdfTools import"
        text = text.replace(NAV_IMPORT, NAV_IMPORT + "\n" + IMPORT_LINE, 1)

    # Step B: replace SECTION 6.5 block (idempotent)
    if not already_done:
        marker = "SECTION 6.5: RELATED PDF TOOLS"
        idx = text.find(marker)
        assert idx != -1, f"[{relpath}] SECTION 6.5 marker not found"

        opener_idx = text.rfind('        {/*', 0, idx)
        assert opener_idx != -1, f"[{relpath}] comment opener not found before SECTION 6.5"

        closing_idx = text.find('</section>', idx)
        assert closing_idx != -1, f"[{relpath}] closing </section> not found"
        block_end = closing_idx + len('</section>')

        replacement = build_replacement(currentHref)
        text = text[:opener_idx] + replacement + text[block_end:]
    else:
        # already done — make sure import is present
        pass

    if text != original_text:
        path.write_text(text)
        print(f"WROTE: {relpath}")
    else:
        print(f"NOCHANGE: {relpath}")

print("done")
