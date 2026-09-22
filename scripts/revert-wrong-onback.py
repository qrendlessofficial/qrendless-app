#!/usr/bin/env python3
"""
Revert the wrongly-inserted `onBack={handleReset}` lines that the previous
version of hide-marketing-on-upload.py inserted INSIDE nested components
(PdfFileCard, etc.) instead of inside <PdfToolWorkspace>.

After running this, re-run hide-marketing-on-upload.py (now with the
fixed find_pdf_workspace_close that matches the closing `/>` by indent).
"""
import os
import re

FILES = [
    '/home/z/my-project/src/app/pdf-compressor/PdfCompressorClient.tsx',
    '/home/z/my-project/src/app/pdf-splitter/PdfSplitterClient.tsx',
    '/home/z/my-project/src/app/pdf-to-jpg/PdfToJpgClient.tsx',
    '/home/z/my-project/src/app/pdf-rotator/PdfRotatorClient.tsx',
    '/home/z/my-project/src/app/pdf-page-remover/PdfPageRemoverClient.tsx',
    '/home/z/my-project/src/app/pdf-page-reorder/PdfPageReorderClient.tsx',
    '/home/z/my-project/src/app/pdf-watermark/PdfWatermarkClient.tsx',
    '/home/z/my-project/src/app/pdf-page-numbers/PdfPageNumbersClient.tsx',
    '/home/z/my-project/src/app/pdf-protect/PdfProtectClient.tsx',
    '/home/z/my-project/src/app/pdf-unlock/PdfUnlockClient.tsx',
    '/home/z/my-project/src/app/pdf-to-html/PdfToHtmlClient.tsx',
    '/home/z/my-project/src/app/pdf-crop/PdfCropClient.tsx',
    '/home/z/my-project/src/app/pdf-metadata/PdfMetadataClient.tsx',
    '/home/z/my-project/src/app/pdf-organizer/PdfOrganizerClient.tsx',
    '/home/z/my-project/src/app/pdf-redact/PdfRedactClient.tsx',
    '/home/z/my-project/src/app/pdf-to-markdown/PdfToMarkdownClient.tsx',
    '/home/z/my-project/src/app/pdf-extract-pages/PdfExtractPagesClient.tsx',
    '/home/z/my-project/src/app/pdf-add-text/PdfAddTextClient.tsx',
    '/home/z/my-project/src/app/pdf-merger/PdfMergerClient.tsx',
    '/home/z/my-project/src/app/jpg-to-pdf/JpgToPdfClient.tsx',
    '/home/z/my-project/src/app/pdf-compare/PdfCompareClient.tsx',
]

# Pattern: line whose stripped content is exactly `onBack={handleReset}`
PAT = re.compile(r'^\s*onBack=\{handleReset\}\s*$')

for path in FILES:
    if not os.path.exists(path):
        print(f'MISSING: {path}')
        continue
    with open(path, 'r') as f:
        lines = f.readlines()
    new_lines = []
    removed = 0
    for line in lines:
        if PAT.match(line):
            removed += 1
            continue
        new_lines.append(line)
    with open(path, 'w') as f:
        f.writelines(new_lines)
    print(f'{path}: removed {removed} onBack line(s)')
