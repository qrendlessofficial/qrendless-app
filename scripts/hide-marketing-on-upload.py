#!/usr/bin/env python3
"""
Task 3-F: Hide marketing sections + footer in post-upload state, wire onBack.

For each tool:
1. Wrap EVERYTHING after the <section id="tool"> closing </section>
   (all marketing sections: features / how-it-works / use cases /
   related tools / FAQ / final CTA + <PremiumFooter />) in
   `{!fileVar && (<> ... </>)}` so they ONLY render pre-upload.
2. Wire onBack={handleReset} (or the tool's reset handler) to <PdfToolWorkspace>.

Idempotent: re-running on an already-modified file is a no-op.
"""
import os
import sys
import re

# (path, wrap_condition, reset_handler_name)
TOOLS = [
    # single-file tools
    ('/home/z/my-project/src/app/pdf-compressor/PdfCompressorClient.tsx',      '!originalFile',       'handleReset'),
    ('/home/z/my-project/src/app/pdf-splitter/PdfSplitterClient.tsx',         '!originalFile',       'handleReset'),
    ('/home/z/my-project/src/app/pdf-to-jpg/PdfToJpgClient.tsx',              '!pdfFile',            'handleReset'),
    ('/home/z/my-project/src/app/pdf-rotator/PdfRotatorClient.tsx',            '!pdfFile',            'handleReset'),
    ('/home/z/my-project/src/app/pdf-page-remover/PdfPageRemoverClient.tsx',   '!pdfFile',            'handleReset'),
    ('/home/z/my-project/src/app/pdf-page-reorder/PdfPageReorderClient.tsx',   '!pdfFile',            'handleReset'),
    ('/home/z/my-project/src/app/pdf-watermark/PdfWatermarkClient.tsx',        '!pdfFile',            'handleReset'),
    ('/home/z/my-project/src/app/pdf-page-numbers/PdfPageNumbersClient.tsx',  '!originalFile',       'handleReset'),
    ('/home/z/my-project/src/app/pdf-protect/PdfProtectClient.tsx',           '!originalFile',       'handleReset'),
    ('/home/z/my-project/src/app/pdf-unlock/PdfUnlockClient.tsx',             '!originalFile',       'handleReset'),
    ('/home/z/my-project/src/app/pdf-to-html/PdfToHtmlClient.tsx',            '!pdfFile',            'handleReset'),
    ('/home/z/my-project/src/app/pdf-crop/PdfCropClient.tsx',                 '!pdfFile',            'handleReset'),
    ('/home/z/my-project/src/app/pdf-metadata/PdfMetadataClient.tsx',         '!pdfFile',            'handleReset'),
    ('/home/z/my-project/src/app/pdf-organizer/PdfOrganizerClient.tsx',       '!pdfFile',            'handleReset'),
    ('/home/z/my-project/src/app/pdf-redact/PdfRedactClient.tsx',             '!pdfFile',            'handleReset'),
    ('/home/z/my-project/src/app/pdf-to-markdown/PdfToMarkdownClient.tsx',    '!pdfFile',            'handleReset'),
    ('/home/z/my-project/src/app/pdf-extract-pages/PdfExtractPagesClient.tsx','!pdfFile',            'handleReset'),
    ('/home/z/my-project/src/app/pdf-add-text/PdfAddTextClient.tsx',          '!pdfFile',            'handleReset'),
    # array tools
    ('/home/z/my-project/src/app/pdf-merger/PdfMergerClient.tsx',             'items.length === 0',  'handleReset'),
    ('/home/z/my-project/src/app/jpg-to-pdf/JpgToPdfClient.tsx',              'imageItems.length === 0','handleReset'),
    # two-file tool (compare)
    ('/home/z/my-project/src/app/pdf-compare/PdfCompareClient.tsx',           '!fileA && !fileB',    'handleReset'),
    # NOTE: html-to-pdf skipped (no file var; spec says leave alone)
]


def get_indent(line):
    return line[:len(line) - len(line.lstrip())]


def find_tool_section_close(lines, tool_open_idx):
    """From the line index of `<section id="tool"`, scan forward counting
    nested <section> opens/closes. Return the index of the matching </section>
    that closes the tool section. (Counts depth; assumes well-formed.)"""
    depth = 0
    for i in range(tool_open_idx, len(lines)):
        s = lines[i]
        # count opens (avoid self-closing tags by skipping `<section ... />`)
        opens = len(re.findall(r'<section(?=\s|>|/)', s))
        # count closes (standalone or end-of-line `</section>`)
        closes = len(re.findall(r'</section>', s))
        depth += opens - closes
        if depth == 0:
            # this line contains the close that balanced the open
            if '</section>' in s:
                return i
    return None


def find_marketing_start(lines, tool_close_idx, cond):
    """From the line after the tool section close, find the FIRST non-blank
    line — that's the start of marketing content (either a JSX comment or
    a <section> opening). Skips any `{cond && (<>` wrap-open lines from a
    prior idempotent run."""
    wrap_open_pat = '{' + cond + ' && (<>'
    for i in range(tool_close_idx + 1, len(lines)):
        s = lines[i].strip()
        if s == '':
            continue
        if s == wrap_open_pat:
            # already wrapped; skip this line, keep searching for the
            # actual marketing content
            continue
        return i
    return None


def find_premium_footer(lines):
    """Find the line index of `<PremiumFooter />`."""
    for i, line in enumerate(lines):
        if '<PremiumFooter' in line and '/>' in line:
            return i
    return None


def find_pdf_workspace_close(lines, ws_open_idx):
    """From the line of `<PdfToolWorkspace`, scan forward to find the
    standalone `/>` line that closes the component.

    Heuristic: the closing `/>` is on its own line, and its indentation
    matches the indentation of the `<PdfToolWorkspace` opening line. This
    correctly skips any nested self-closing components (e.g. PdfFileCard
    used inside the `leftPane={...}` prop) whose `/>` is at a deeper indent.
    """
    ws_indent = get_indent(lines[ws_open_idx])
    for i in range(ws_open_idx + 1, len(lines)):
        if lines[i].strip() == '/>':
            if get_indent(lines[i]) == ws_indent:
                return i
    # Fallback: first standalone `/>` after ws_open_idx (less reliable).
    for i in range(ws_open_idx + 1, len(lines)):
        if lines[i].strip() == '/>':
            return i
    return None


def find_pdf_workspace_open(lines):
    """Find the line index of `<PdfToolWorkspace` (opening tag)."""
    for i, line in enumerate(lines):
        if '<PdfToolWorkspace' in line and not line.strip().startswith('//'):
            return i
    return None


def already_has_onback(lines, ws_open_idx, ws_close_idx):
    """Check if any line between <PdfToolWorkspace open and close contains
    `onBack=`."""
    for i in range(ws_open_idx, ws_close_idx + 1):
        if re.search(r'\bonBack\s*=', lines[i]):
            return True
    return False


def marketing_already_wrapped(lines, marketing_start_idx, cond):
    """Check if marketing is already wrapped — i.e., the line at
    marketing_start_idx - 1 (skipping blanks) is `{cond && (<>`."""
    for i in range(marketing_start_idx - 1, max(marketing_start_idx - 3, -1), -1):
        s = lines[i].strip()
        if s == '':
            continue
        return s == '{' + cond + ' && (<>'
    return False


def process_tool(path, cond, handler):
    with open(path, 'r') as f:
        lines = f.readlines()
    notes = []

    # ─── STEP 1: wrap marketing + footer ───
    # find `<section id="tool"` line
    tool_open_idx = None
    for i, line in enumerate(lines):
        if '<section id="tool"' in line:
            tool_open_idx = i
            break
    if tool_open_idx is None:
        return f'{path}: NO <section id="tool"> found'

    tool_close_idx = find_tool_section_close(lines, tool_open_idx)
    if tool_close_idx is None:
        return f'{path}: NO </section> closing tool section'

    marketing_start_idx = find_marketing_start(lines, tool_close_idx, cond)
    if marketing_start_idx is None:
        return f'{path}: NO marketing content found after tool section'

    footer_idx = find_premium_footer(lines)
    if footer_idx is None:
        return f'{path}: NO <PremiumFooter /> found'
    if footer_idx < marketing_start_idx:
        return f'{path}: <PremiumFooter /> at line {footer_idx+1} is BEFORE marketing start at {marketing_start_idx+1} — unexpected'

    if marketing_already_wrapped(lines, marketing_start_idx, cond):
        notes.append('marketing+footer already wrapped')
    else:
        indent = get_indent(lines[marketing_start_idx])
        # insert wrap-close AFTER footer_idx first (footer_idx is AFTER
        # marketing_start_idx so marketing_start_idx stays valid)
        lines.insert(footer_idx + 1, f'{indent}</>)}}\n')
        # then insert wrap-open BEFORE marketing_start_idx
        lines.insert(marketing_start_idx, f'{indent}{{{cond} && (<>\n')
        notes.append(f'marketing+footer wrapped: cond={cond}')

    # ─── STEP 2: wire onBack to <PdfToolWorkspace> ───
    ws_open_idx = find_pdf_workspace_open(lines)
    if ws_open_idx is None:
        notes.append('NO <PdfToolWorkspace> found — skipping onBack')
    else:
        ws_close_idx = find_pdf_workspace_close(lines, ws_open_idx)
        if ws_close_idx is None:
            notes.append(f'NO closing `/>` for <PdfToolWorkspace> at line {ws_open_idx+1}')
        else:
            if already_has_onback(lines, ws_open_idx, ws_close_idx):
                notes.append(f'onBack already present (line {ws_open_idx+1}..{ws_close_idx+1})')
            else:
                # insert onBack={handler} as a new prop line BEFORE the closing />
                # use the same indentation as the line just above the `/>`
                above = ws_close_idx - 1
                while above >= ws_open_idx and lines[above].strip() == '':
                    above -= 1
                indent = get_indent(lines[above])
                lines.insert(ws_close_idx, f'{indent}onBack={{{handler}}}\n')
                notes.append(f'onBack={{{handler}}} wired at line {ws_close_idx+1}')

    with open(path, 'w') as f:
        f.writelines(lines)
    return f'{path}: OK — ' + '; '.join(notes)


def main():
    rc = 0
    for path, cond, handler in TOOLS:
        if not os.path.exists(path):
            print(f'MISSING: {path}', file=sys.stderr)
            rc = 1
            continue
        result = process_tool(path, cond, handler)
        print(result)
    sys.exit(rc)


if __name__ == '__main__':
    main()
