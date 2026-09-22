#!/usr/bin/env python3
"""
Fix-up: add Fragment wrapper (<> ... </>) around the hero+stats wrap so that
multiple JSX children (hero <section>, the SECTION 2 JSX comment, and the
stats <section>) parse correctly inside `{cond && (...)}`.

A bare `{cond && (<Foo /><Bar />)}` is a JSX parse error (Adjacent JSX
elements must be wrapped). Adding `<>` after `(` and `</>` before `)` turns
it into `{cond && (<><Foo /><Bar /></>)}` which is valid.
"""
import os
import re

# (path, cond)
TOOLS = [
    ('/home/z/my-project/src/app/pdf-compressor/PdfCompressorClient.tsx', '!originalFile'),
    ('/home/z/my-project/src/app/pdf-splitter/PdfSplitterClient.tsx',     '!originalFile'),
    ('/home/z/my-project/src/app/pdf-to-jpg/PdfToJpgClient.tsx',           '!pdfFile'),
    ('/home/z/my-project/src/app/pdf-rotator/PdfRotatorClient.tsx',        '!pdfFile'),
    ('/home/z/my-project/src/app/pdf-page-remover/PdfPageRemoverClient.tsx', '!pdfFile'),
    ('/home/z/my-project/src/app/pdf-page-reorder/PdfPageReorderClient.tsx','!pdfFile'),
    ('/home/z/my-project/src/app/pdf-watermark/PdfWatermarkClient.tsx',    '!pdfFile'),
    ('/home/z/my-project/src/app/pdf-page-numbers/PdfPageNumbersClient.tsx','!originalFile'),
    ('/home/z/my-project/src/app/pdf-protect/PdfProtectClient.tsx',        '!originalFile'),
    ('/home/z/my-project/src/app/pdf-unlock/PdfUnlockClient.tsx',          '!originalFile'),
    ('/home/z/my-project/src/app/pdf-to-html/PdfToHtmlClient.tsx',         '!pdfFile'),
    ('/home/z/my-project/src/app/pdf-crop/PdfCropClient.tsx',               '!pdfFile'),
    ('/home/z/my-project/src/app/pdf-metadata/PdfMetadataClient.tsx',      '!pdfFile'),
    ('/home/z/my-project/src/app/pdf-organizer/PdfOrganizerClient.tsx',    '!pdfFile'),
    ('/home/z/my-project/src/app/pdf-redact/PdfRedactClient.tsx',          '!pdfFile'),
    ('/home/z/my-project/src/app/pdf-to-markdown/PdfToMarkdownClient.tsx', '!pdfFile'),
    ('/home/z/my-project/src/app/pdf-extract-pages/PdfExtractPagesClient.tsx','!pdfFile'),
    ('/home/z/my-project/src/app/pdf-add-text/PdfAddTextClient.tsx',       '!pdfFile'),
    ('/home/z/my-project/src/app/pdf-merger/PdfMergerClient.tsx',          'items.length === 0'),
    ('/home/z/my-project/src/app/jpg-to-pdf/JpgToPdfClient.tsx',           'imageItems.length === 0'),
    ('/home/z/my-project/src/app/pdf-compare/PdfCompareClient.tsx',       '!fileA && !fileB'),
]


def fix_file(path, cond):
    with open(path) as f:
        lines = f.readlines()

    open_marker = '{' + cond + ' && ('
    close_marker = ')}'

    # find wrap-open line
    open_idx = None
    for i, line in enumerate(lines):
        if line.rstrip('\n') == line.rstrip() and open_marker in line and line.strip() == open_marker:
            open_idx = i
            break
        if open_marker in line and line.strip() == open_marker:
            open_idx = i
            break
    if open_idx is None:
        return f'{path}: NO wrap-open marker found'

    # extract indent
    indent = lines[open_idx][:len(lines[open_idx]) - len(lines[open_idx].lstrip())]

    # check if already fixed (has <> suffix)
    if lines[open_idx].rstrip().endswith('(<>'):
        already_open = True
    else:
        already_open = False

    # find the wrap-close: a line whose content is exactly `<indent>)}`
    close_idx = None
    for i, line in enumerate(lines):
        if line.rstrip('\n') == indent + close_marker:
            close_idx = i
            break
    if close_idx is None:
        return f'{path}: NO wrap-close marker found at indent {len(indent)}'

    if lines[close_idx].rstrip().endswith('</>)'):
        already_close = True
    else:
        already_close = False

    notes = []
    if not already_open:
        lines[open_idx] = lines[open_idx].rstrip('\n').rstrip()
        # ensure it ends with `(<>` instead of `(`
        if lines[open_idx].endswith('('):
            lines[open_idx] = lines[open_idx][:-1] + '(<>'
        else:
            # the line is `{cond && (` — append `<>` after `(`
            lines[open_idx] = lines[open_idx] + '<>'  # safety; should not happen
        lines[open_idx] += '\n'
        notes.append('open fixed')
    else:
        notes.append('open already fixed')

    if not already_close:
        # replace `<indent>)}` with `<indent></>)}`
        lines[close_idx] = indent + '</>' + close_marker + '\n'
        notes.append('close fixed')
    else:
        notes.append('close already fixed')

    with open(path, 'w') as f:
        f.writelines(lines)
    return f'{os.path.basename(path)}: OK — ' + ', '.join(notes)


def main():
    for path, cond in TOOLS:
        if not os.path.exists(path):
            print(f'MISSING: {path}')
            continue
        print(fix_file(path, cond))


if __name__ == '__main__':
    main()
