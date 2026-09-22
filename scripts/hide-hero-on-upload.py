#!/usr/bin/env python3
"""
Hide hero+stats when a file is loaded — ilovepdf.com pattern.

For each tool:
1. Wrap the HERO <section> + STATS <section> (consecutive) in `{!fileVar && (...)}`
   so they only render pre-upload.
2. In the loadFile / set<FileVar> callback, append an auto-scroll to #tool.

Idempotent: re-running on an already-wrapped file is a no-op.
"""
import os
import sys
import re

# (path, wrap_condition, set_call_substring)
# wrap_condition: the JS expression to gate the hero+stats render on
# set_call_substring: a substring that uniquely identifies the line in the
#   loadFile/addFiles callback where the file state is set (e.g. `setOriginalFile(file)`)
TOOLS = [
    # single-file tools (most common)
    ('/home/z/my-project/src/app/pdf-compressor/PdfCompressorClient.tsx', '!originalFile', 'setOriginalFile(file)'),
    ('/home/z/my-project/src/app/pdf-splitter/PdfSplitterClient.tsx',     '!originalFile', 'setOriginalFile(file)'),
    ('/home/z/my-project/src/app/pdf-to-jpg/PdfToJpgClient.tsx',           '!pdfFile',       'setPdfFile(file)'),
    ('/home/z/my-project/src/app/pdf-rotator/PdfRotatorClient.tsx',        '!pdfFile',       'setPdfFile(file)'),
    ('/home/z/my-project/src/app/pdf-page-remover/PdfPageRemoverClient.tsx', '!pdfFile',     'setPdfFile(file)'),
    ('/home/z/my-project/src/app/pdf-page-reorder/PdfPageReorderClient.tsx','!pdfFile',      'setPdfFile(file)'),
    ('/home/z/my-project/src/app/pdf-watermark/PdfWatermarkClient.tsx',    '!pdfFile',       'setPdfFile(file)'),
    ('/home/z/my-project/src/app/pdf-page-numbers/PdfPageNumbersClient.tsx','!originalFile', 'setOriginalFile(file)'),
    ('/home/z/my-project/src/app/pdf-protect/PdfProtectClient.tsx',        '!originalFile', 'setOriginalFile(file)'),
    ('/home/z/my-project/src/app/pdf-unlock/PdfUnlockClient.tsx',          '!originalFile', 'setOriginalFile(file)'),
    ('/home/z/my-project/src/app/pdf-to-html/PdfToHtmlClient.tsx',         '!pdfFile',       'setPdfFile(file)'),
    ('/home/z/my-project/src/app/pdf-crop/PdfCropClient.tsx',               '!pdfFile',      'setPdfFile(file)'),
    ('/home/z/my-project/src/app/pdf-metadata/PdfMetadataClient.tsx',      '!pdfFile',       'setPdfFile(file)'),
    ('/home/z/my-project/src/app/pdf-organizer/PdfOrganizerClient.tsx',    '!pdfFile',       'setPdfFile(file)'),
    ('/home/z/my-project/src/app/pdf-redact/PdfRedactClient.tsx',          '!pdfFile',       'setPdfFile(file)'),
    ('/home/z/my-project/src/app/pdf-to-markdown/PdfToMarkdownClient.tsx', '!pdfFile',      'setPdfFile(file)'),
    ('/home/z/my-project/src/app/pdf-extract-pages/PdfExtractPagesClient.tsx','!pdfFile',   'setPdfFile(file)'),
    ('/home/z/my-project/src/app/pdf-add-text/PdfAddTextClient.tsx',       '!pdfFile',       'setPdfFile(file)'),
    # array tools (merger uses `items`, jpg-to-pdf uses `imageItems`)
    ('/home/z/my-project/src/app/pdf-merger/PdfMergerClient.tsx',          'items.length === 0',     'setItems((prev)'),
    ('/home/z/my-project/src/app/jpg-to-pdf/JpgToPdfClient.tsx',           'imageItems.length === 0','setImageItems((prev)'),
    # two-file tool (compare): wrap when neither file is loaded
    #   handled specially below — set calls are `setFileA(file)` and `setFileB(file)`
    ('/home/z/my-project/src/app/pdf-compare/PdfCompareClient.tsx',       '!fileA && !fileB',       'setFileA(file);'),  # marker only; B handled below
]

SCROLL_LINE = "setTimeout(() => document.getElementById('tool')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);\n"


def find_section1_hero_close(lines):
    """Find the line index of `*/}` that closes the SECTION 1: HERO JSX comment."""
    hero_comment_idx = None
    for i, line in enumerate(lines):
        if 'SECTION 1: HERO' in line:
            hero_comment_idx = i
            break
    if hero_comment_idx is None:
        return None
    # walk forward to find `*/}`
    for i in range(hero_comment_idx, min(hero_comment_idx + 10, len(lines))):
        if '*/}' in lines[i]:
            return i
    return None


def find_section3_tool_open(lines):
    """Find the line index of `{/* ═══` that opens the SECTION 3: TOOL JSX comment."""
    tool_comment_idx = None
    for i, line in enumerate(lines):
        if 'SECTION 3: TOOL' in line:
            tool_comment_idx = i
            break
    if tool_comment_idx is None:
        return None
    # walk backward to find the `{/* ═══` opening of this comment block
    for i in range(tool_comment_idx, max(tool_comment_idx - 10, -1), -1):
        if '{/*' in lines[i]:
            return i
    return None


def find_hero_open(lines, hero_close_idx):
    """From the SECTION 1 hero comment close, walk forward past blank lines
    to find the line that opens the hero <section> (or <ScrollFadeSection>)."""
    for i in range(hero_close_idx + 1, min(hero_close_idx + 5, len(lines))):
        s = lines[i].strip()
        if s == '':
            continue
        if s.startswith('<section') or s.startswith('<ScrollFadeSection'):
            return i
        # unexpected
        return None
    return None


def find_stats_close(lines, tool_open_idx):
    """From the SECTION 3 tool comment open, walk backward past blank lines
    and comment-closing markers to find the line that closes the stats <section>."""
    for i in range(tool_open_idx - 1, max(tool_open_idx - 5, -1), -1):
        s = lines[i].strip()
        if s == '':
            continue
        if s == '</section>' or s == '</ScrollFadeSection>':
            return i
        # unexpected
        return None
    return None


def already_wrapped(lines, hero_open_idx, cond):
    """Check if hero is already wrapped in the conditional."""
    # look at the previous non-blank line
    for i in range(hero_open_idx - 1, max(hero_open_idx - 3, -1), -1):
        s = lines[i].strip()
        if s == '':
            continue
        return s.startswith('{' + cond[:1]) or (cond.split('.')[0] if '.' in cond else cond).lstrip('!') in s and '&&' in s and s.endswith('(')
    return False


def get_indent(line):
    return line[:len(line) - len(line.lstrip())]


def process_tool(path, cond, set_substring):
    with open(path, 'r') as f:
        lines = f.readlines()

    notes = []

    # ─── STEP 1: hero+stats wrap ───
    hero_close_idx = find_section1_hero_close(lines)
    if hero_close_idx is None:
        return f'{path}: NO SECTION 1 HERO comment close'
    hero_open_idx = find_hero_open(lines, hero_close_idx)
    if hero_open_idx is None:
        return f'{path}: NO hero <section> open after comment'
    tool_open_idx = find_section3_tool_open(lines)
    if tool_open_idx is None:
        return f'{path}: NO SECTION 3 TOOL comment open'
    stats_close_idx = find_stats_close(lines, tool_open_idx)
    if stats_close_idx is None:
        return f'{path}: NO stats </section> close before SECTION 3 comment'

    # check idempotency
    pre_idx = hero_open_idx - 1
    while pre_idx >= 0 and lines[pre_idx].strip() == '':
        pre_idx -= 1
    pre_line = lines[pre_idx].strip() if pre_idx >= 0 else ''
    if pre_line == '{' + cond + ' && (':
        notes.append('hero+stats already wrapped')
    else:
        indent = get_indent(lines[hero_open_idx])
        # insert wrap-open BEFORE hero_open_idx
        lines.insert(hero_open_idx, f'{indent}{{{cond} && (\n')
        # shift indices
        stats_close_idx += 1
        # insert wrap-close AFTER stats_close_idx
        lines.insert(stats_close_idx + 1, f'{indent})}}\n')
        notes.append(f'hero+stats wrapped: cond={cond}')

    # ─── STEP 2: auto-scroll on file load ───
    # find ALL lines containing the set_substring
    set_indices = [i for i, line in enumerate(lines) if set_substring in line]
    if not set_indices:
        # for compare, the second set call uses setFileB(file); — handle separately below
        notes.append(f'NO set call found for substring `{set_substring}`')
    else:
        scroll_added = 0
        for idx in set_indices:
            # check if scroll already present within next 5 lines
            already = False
            for j in range(idx, min(idx + 6, len(lines))):
                if 'scrollIntoView' in lines[j] and 'tool' in lines[j]:
                    already = True
                    break
            if already:
                notes.append(f'scroll already present after line {idx+1}')
                continue
            indent = get_indent(lines[idx])
            # insert AFTER the set call line
            lines.insert(idx + 1 + scroll_added, f'{indent}{SCROLL_LINE}')
            scroll_added += 1
            notes.append(f'scroll added after line {idx+1} (set call)')
        # adjust subsequent indices (already handled via scroll_added offset)

    # write back
    with open(path, 'w') as f:
        f.writelines(lines)

    return f'{path}: OK — ' + '; '.join(notes)


def process_compare(path, cond):
    """Special handling for pdf-compare which has two set calls
    (setFileA(file) and setFileB(file))."""
    with open(path, 'r') as f:
        lines = f.readlines()

    notes = []

    # ─── STEP 1: hero+stats wrap ───
    hero_close_idx = find_section1_hero_close(lines)
    hero_open_idx = find_hero_open(lines, hero_close_idx) if hero_close_idx is not None else None
    tool_open_idx = find_section3_tool_open(lines)
    stats_close_idx = find_stats_close(lines, tool_open_idx) if tool_open_idx is not None else None

    if hero_open_idx is None or stats_close_idx is None:
        return f'{path}: could not locate hero/stats sections'

    pre_idx = hero_open_idx - 1
    while pre_idx >= 0 and lines[pre_idx].strip() == '':
        pre_idx -= 1
    pre_line = lines[pre_idx].strip() if pre_idx >= 0 else ''
    if pre_line == '{' + cond + ' && (':
        notes.append('hero+stats already wrapped')
    else:
        indent = get_indent(lines[hero_open_idx])
        lines.insert(hero_open_idx, f'{indent}{{{cond} && (\n')
        stats_close_idx += 1
        lines.insert(stats_close_idx + 1, f'{indent})}}\n')
        notes.append(f'hero+stats wrapped: cond={cond}')

    # ─── STEP 2: scroll after EACH setFileX(file) call ───
    scroll_added = 0
    for set_call in ['setFileA(file);', 'setFileB(file);']:
        # find each occurrence
        indices = [i for i, line in enumerate(lines) if set_call in line]
        for idx in indices:
            already = False
            for j in range(idx, min(idx + 6, len(lines))):
                if 'scrollIntoView' in lines[j] and 'tool' in lines[j]:
                    already = True
                    break
            if already:
                notes.append(f'scroll already present after line {idx+1} ({set_call})')
                continue
            indent = get_indent(lines[idx])
            # insert AFTER set call
            lines.insert(idx + 1 + scroll_added, f'{indent}{SCROLL_LINE}')
            scroll_added += 1
            notes.append(f'scroll added after line {idx+1} ({set_call})')

    with open(path, 'w') as f:
        f.writelines(lines)
    return f'{path}: OK — ' + '; '.join(notes)


def main():
    for path, cond, set_substring in TOOLS:
        if not os.path.exists(path):
            print(f'MISSING: {path}', file=sys.stderr)
            continue
        if 'pdf-compare' in path:
            result = process_compare(path, cond)
        else:
            result = process_tool(path, cond, set_substring)
        print(result)


if __name__ == '__main__':
    main()
