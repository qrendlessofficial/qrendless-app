// Page size presets + custom size parsing (FINAL PHASE 6).
// Pure data + math — no DOM, no React. Shared by the blank-page picker,
// the resize panel and the orientation toggle in the PDF editing engine.

export interface PageSizePreset {
  id: string;
  label: string;
  widthPt: number;
  heightPt: number;
  mmW: number;
  mmH: number;
}

export const PAGE_SIZE_PRESETS: PageSizePreset[] = [
  { id: 'a3', label: 'A3 (297 × 420 mm)', widthPt: 842, heightPt: 1191, mmW: 297, mmH: 420 },
  { id: 'a4', label: 'A4 (210 × 297 mm)', widthPt: 595, heightPt: 842, mmW: 210, mmH: 297 },
  { id: 'a5', label: 'A5 (148 × 210 mm)', widthPt: 420, heightPt: 595, mmW: 148, mmH: 210 },
  { id: 'letter', label: 'Letter (8.5 × 11 in)', widthPt: 612, heightPt: 792, mmW: 216, mmH: 279 },
  { id: 'legal', label: 'Legal (8.5 × 14 in)', widthPt: 612, heightPt: 1008, mmW: 216, mmH: 356 },
  { id: 'tabloid', label: 'Tabloid (11 × 17 in)', widthPt: 792, heightPt: 1224, mmW: 279, mmH: 432 },
  { id: 'executive', label: 'Executive (7.25 × 10.5 in)', widthPt: 522, heightPt: 756, mmW: 184, mmH: 267 },
  { id: 'b4', label: 'B4 (250 × 353 mm)', widthPt: 709, heightPt: 1001, mmW: 250, mmH: 353 },
  { id: 'b5', label: 'B5 (176 × 250 mm)', widthPt: 499, heightPt: 709, mmW: 176, mmH: 250 },
];

export const MM_TO_PT = 2.834645669;

export function getPageSizePreset(id: string): PageSizePreset | null {
  return PAGE_SIZE_PRESETS.find((p) => p.id === id) ?? null;
}

/**
 * Parse a custom "200x300" (mm) size — width × height, 50..2000 mm each.
 * Returns pt dimensions, or null when the input is not a valid size.
 */
export function parseCustomSizeMM(input: string): { widthPt: number; heightPt: number } | null {
  const m = input.trim().match(/^(\d+(?:\.\d+)?)\s*[x×X]\s*(\d+(?:\.\d+)?)$/);
  if (!m) return null;
  const wMm = parseFloat(m[1]);
  const hMm = parseFloat(m[2]);
  if (!Number.isFinite(wMm) || !Number.isFinite(hMm)) return null;
  if (wMm < 50 || wMm > 2000 || hMm < 50 || hMm > 2000) return null;
  return { widthPt: wMm * MM_TO_PT, heightPt: hMm * MM_TO_PT };
}

/** Page dimensions in a human "210 × 297 mm" label (rounded). */
export function formatSizeMm(wPt: number, hPt: number): string {
  return `${Math.round((wPt / MM_TO_PT) * 10) / 10} × ${Math.round((hPt / MM_TO_PT) * 10) / 10} mm`;
}
