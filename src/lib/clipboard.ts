/**
 * Safe Clipboard Helper (audit H-7)
 * ─────────────────────────────────────────────────────────────────────────────
 * `navigator.clipboard.writeText()` FAILS on iOS Safari (non-HTTPS, certain
 * permission states) and on HTTP origins — and across the codebase many copy
 * buttons ignored the promise (or the execCommand fallback result) and still
 * showed "Copied!" — a false success on a dead button.
 *
 * `safeCopyToClipboard` NEVER throws and returns whether the copy actually
 * succeeded, so callers can show honest feedback:
 *
 *   const ok = await safeCopyToClipboard(text);
 *   if (ok) setCopied(true);
 *   else toast.error('Copy failed — please copy manually.');
 */

'use client';

export async function safeCopyToClipboard(text: string): Promise<boolean> {
  // 1) Modern async clipboard API (requires secure context + permission).
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fall through to the legacy path
  }

  // 2) Legacy fallback: hidden textarea + execCommand. NOTE: execCommand
  //    returns a BOOLEAN — ignoring it was the source of the false "Copied!".
  try {
    if (typeof document === 'undefined') return false;
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    ta.style.top = '0';
    ta.style.opacity = '0';
    document.body.appendChild(ta);

    let ok = false;
    try {
      ta.focus();
      ta.select();
      ta.setSelectionRange(0, text.length);
      ok = document.execCommand('copy');
    } finally {
      document.body.removeChild(ta);
    }
    return ok === true;
  } catch {
    return false;
  }
}
