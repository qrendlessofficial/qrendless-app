/**
 * designer-fonts — curated font catalog for the Book Cover & Label Designer.
 * Fonts load from Google Fonts entirely in the browser (no server round-trip,
 * no data leaves the device). Each family is available at 400/700 with a few
 * display faces at single weights; canvas rendering falls back to the nearest
 * installed face when a weight is missing.
 */

export interface FontOption {
  name: string;
  category: 'Serif' | 'Sans' | 'Display' | 'Script' | 'Mono';
}

export const FONTS: FontOption[] = [
  // Serif — book covers, editorial labels
  { name: 'Playfair Display', category: 'Serif' },
  { name: 'Merriweather', category: 'Serif' },
  { name: 'Lora', category: 'Serif' },
  { name: 'Libre Baskerville', category: 'Serif' },
  { name: 'Roboto Slab', category: 'Serif' },
  { name: 'Bitter', category: 'Serif' },
  { name: 'Cinzel', category: 'Serif' },
  { name: 'Abril Fatface', category: 'Display' },
  // Sans — modern, packaging, labels
  { name: 'Inter', category: 'Sans' },
  { name: 'Poppins', category: 'Sans' },
  { name: 'Montserrat', category: 'Sans' },
  { name: 'Raleway', category: 'Sans' },
  { name: 'Nunito', category: 'Sans' },
  { name: 'Fira Sans', category: 'Sans' },
  { name: 'Josefin Sans', category: 'Sans' },
  { name: 'Quicksand', category: 'Sans' },
  { name: 'Space Grotesk', category: 'Sans' },
  // Display — punchy titles
  { name: 'Anton', category: 'Display' },
  { name: 'Bebas Neue', category: 'Display' },
  { name: 'Oswald', category: 'Display' },
  { name: 'Archivo Black', category: 'Display' },
  // Script — signatures, accents
  { name: 'Lobster', category: 'Script' },
  { name: 'Pacifico', category: 'Script' },
  { name: 'Dancing Script', category: 'Script' },
  // System fallbacks (always render, even offline)
  { name: 'Arial', category: 'Sans' },
  { name: 'Helvetica', category: 'Sans' },
  { name: 'Verdana', category: 'Sans' },
  { name: 'Trebuchet MS', category: 'Sans' },
  { name: 'Georgia', category: 'Serif' },
  { name: 'Times New Roman', category: 'Serif' },
  { name: 'Courier New', category: 'Mono' },
  { name: 'Impact', category: 'Display' },
];

/** One stylesheet request for every web font in the catalog (display=swap). */
export const GOOGLE_FONTS_HREF =
  'https://fonts.googleapis.com/css2?' +
  [
    'family=Abril+Fatface',
    'family=Anton',
    'family=Archivo+Black',
    'family=Bebas+Neue',
    'family=Bitter:wght@400;700',
    'family=Cinzel:wght@400;700',
    'family=Dancing+Script:wght@400;700',
    'family=Fira+Sans:wght@400;700',
    'family=Inter:wght@400;700',
    'family=Josefin+Sans:wght@400;700',
    'family=Libre+Baskerville',
    'family=Lobster',
    'family=Lora:wght@400;700',
    'family=Merriweather:wght@400;700',
    'family=Montserrat:wght@400;700',
    'family=Nunito:wght@400;700',
    'family=Oswald:wght@400;700',
    'family=Pacifico',
    'family=Playfair+Display:wght@400;700',
    'family=Poppins:wght@400;700',
    'family=Quicksand:wght@400;700',
    'family=Raleway:wght@400;700',
    'family=Roboto+Slab:wght@400;700',
    'family=Space+Grotesk:wght@400;700',
  ].join('&') +
  '&display=swap';

const loadedSpecs = new Set<string>();

/**
 * Force-load the browser fonts a design uses so canvas rendering (and hi-res
 * export) never falls back silently. Safe to call repeatedly — loaded specs
 * are cached and duplicate loads are skipped. Returns true when at least one
 * new font load was kicked off (callers can re-render once it resolves).
 */
export async function ensureFontsNow(specs: { font: string; weight: number }[]): Promise<boolean> {
  if (typeof document === 'undefined' || !('fonts' in document)) return false;
  const jobs: Promise<unknown>[] = [];
  for (const s of specs) {
    const spec = `${s.weight} 48px "${s.font}"`;
    if (loadedSpecs.has(spec)) continue;
    loadedSpecs.add(spec);
    try {
      jobs.push(document.fonts.load(spec));
    } catch {
      // Font API rejection is non-fatal — canvas falls back to system fonts.
    }
  }
  if (jobs.length > 0) {
    await Promise.allSettled(jobs);
    return true;
  }
  return false;
}
