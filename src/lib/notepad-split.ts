// Block splitter — turns one over-tall notepad block into head + tail HTML
// at a visual-line boundary (pure, no DOM, no React).
//
// Used by the export reflow pass: a pasted 5,000-character paragraph is ONE
// <div>; it cannot split at block boundaries, so before the fix it either
// overflowed the page or shrank into unreadability. The splitter wraps the
// block's styled segments with the caller's measure function — the SAME
// measure the PDF export draws with — and rebuilds head/tail HTML that
// preserves every inline run (<b>, <i>, <u>, <del>, <sub>, <sup>, <mark>,
// <span style="color">). Head + tail text is always EXACTLY the original
// text (no character is ever dropped — the no-silent-loss invariant).
//
// Both outputs are valid block HTML in the engine's own dialect (one <div>
// per line, "\n" hard breaks inside a line), so the notepad layer, the
// derived-layout solver and the pdf-lib export all consume them unchanged.

import {
  escapeHtml,
  wrapSegmentsToVisualLines,
  type BlockSeg, type MeasureFn, type SegStyleKey, type WrappedRun,
} from './notepad-blocks';

/** Rebuild ONE styled run as engine-dialect HTML (mirror of the ribbon's
 *  inline wrappers: <b>, <i>, <u>, <del>, <sub>, <sup>, <mark>, colored <span>). */
function wrapRunHtml(style: SegStyleKey & { underline?: boolean }, text: string): string {
  const esc = escapeHtml(text);
  let out = esc;
  if (style.mark) {
    out = `<mark style="background-color:${style.mark};color:inherit">${out}</mark>`;
  }
  if (style.color) {
    out = `<span style="color:${style.color}">${out}</span>`;
  }
  if (style.strike) out = `<del>${out}</del>`;
  if (style.sub) out = `<sub>${out}</sub>`;
  if (style.sup) out = `<sup>${out}</sup>`;
  if (style.underline) out = `<u>${out}</u>`;
  if (style.italic) out = `<i>${out}</i>`;
  if (style.bold) out = `<b>${out}</b>`;
  return out;
}

/** Rebuild one visual line (its runs, in order) as a single HTML string. */
function lineToHtml(runs: WrappedRun[]): string {
  if (runs.length === 0) return '<div><br></div>';
  return `<div>${runs.map((r) => wrapRunHtml(r.style, r.text)).join('')}</div>`;
}

export interface SplitBlockResult {
  headHtml: string;
  tailHtml: string;
  /** Visual lines kept in the head (diagnostics/tests). */
  headLines: number;
  /** Visual lines moved to the tail (diagnostics/tests). */
  tailLines: number;
}

/**
 * Split a block's segments at the visual-line boundary where the head
 * reaches `maxHeightPt / (fontSize * lineFactor)` lines. The caller
 * supplies the segments (engine: collectBlockSegments on a detached host —
 * tests: hand-built) and the measure fn (export parity: pdf-lib
 * `widthOfTextAtSize` on the embedded font).
 *
 * Returns null when the block already fits, is unmeasurable, or holds no
 * text at all.
 */
export function splitBlockSegmentsAtLines(
  segs: BlockSeg[],
  fontSize: number,
  lineFactor: number,
  maxHeightPt: number,
  measure: MeasureFn,
  maxWidth: number,
): SplitBlockResult | null {
  if (segs.length === 0 || !(maxHeightPt > 0) || !(fontSize > 0)) return null;
  if (!segs.some((s) => s.text.trim())) return null;
  const lineH = fontSize * Math.max(1, lineFactor);
  const maxLines = Math.max(1, Math.floor(maxHeightPt / lineH));
  const lines = wrapSegmentsToVisualLines(segs, Math.max(8, maxWidth), measure);
  if (lines.length <= maxLines) return null; // already fits
  // TEST_07 — Word-style widow prevention. If the cut would leave ONE
  // isolated line at the top of page N+1 (widow tail) and the head holds
  // enough lines to give one back, shift the cut one line down so both
  // sides hold >= 2 lines. Pure line arithmetic — head + tail text stays
  // EXACTLY the original (the no-silent-loss invariant holds).
  // (The mirrored orphan case — a 1-line HEAD — is unreachable here: a raw
  // cut of 1 only happens when maxHeightPt cannot hold 2 lines, and bumping
  // past the caller's head cap would make the engine's fit-probe loop fight
  // the bump. The engine's push-victim branch relocates that block whole.)
  let cut = maxLines;
  if (lines.length - cut === 1 && cut >= 3) cut -= 1; // widow tail → push another line down
  const headRuns = lines.slice(0, cut);
  const tailRuns = lines.slice(cut);
  const headHtml = headRuns.map((ln) => lineToHtml(ln.runs)).join('');
  const tailHtml = tailRuns.map((ln) => lineToHtml(ln.runs)).join('');
  if (!headHtml || !tailHtml) return null;
  return { headHtml, tailHtml, headLines: cut, tailLines: tailRuns.length };
}
