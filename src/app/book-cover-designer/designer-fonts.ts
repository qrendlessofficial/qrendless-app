/**
 * designer-fonts — curated premium font catalog for the Book Cover & Label
 * Designer.
 * ─────────────────────────────────────────────────────────────────────────────
 * Fonts load from Google Fonts entirely in the browser (no server round-trip,
 * no data leaves the device). Multi-weight families are available at 400/700
 * (plus real italics for the workhorse families); display faces are single
 * weight — canvas rendering falls back to the nearest installed face when a
 * weight is missing.
 */

export interface FontOption {
  name: string;
  category: 'Serif' | 'Sans' | 'Display' | 'Script' | 'Mono';
}

export const FONTS: FontOption[] = [
  // Serif — book covers, editorial labels
  { name: 'Playfair Display', category: 'Serif' },
  { name: 'Cormorant Garamond', category: 'Serif' },
  { name: 'EB Garamond', category: 'Serif' },
  { name: 'Fraunces', category: 'Serif' },
  { name: 'Bodoni Moda', category: 'Serif' },
  { name: 'Spectral', category: 'Serif' },
  { name: 'Crimson Pro', category: 'Serif' },
  { name: 'Domine', category: 'Serif' },
  { name: 'Marcellus', category: 'Serif' },
  { name: 'Prata', category: 'Serif' },
  { name: 'Merriweather', category: 'Serif' },
  { name: 'Lora', category: 'Serif' },
  { name: 'Libre Baskerville', category: 'Serif' },
  { name: 'Roboto Slab', category: 'Serif' },
  { name: 'Bitter', category: 'Serif' },
  { name: 'Cinzel', category: 'Serif' },
  // Sans — modern, packaging, labels
  { name: 'Inter', category: 'Sans' },
  { name: 'Poppins', category: 'Sans' },
  { name: 'Montserrat', category: 'Sans' },
  { name: 'DM Sans', category: 'Sans' },
  { name: 'Figtree', category: 'Sans' },
  { name: 'Outfit', category: 'Sans' },
  { name: 'Urbanist', category: 'Sans' },
  { name: 'Plus Jakarta Sans', category: 'Sans' },
  { name: 'Sora', category: 'Sans' },
  { name: 'Manrope', category: 'Sans' },
  { name: 'Rubik', category: 'Sans' },
  { name: 'Work Sans', category: 'Sans' },
  { name: 'Barlow', category: 'Sans' },
  { name: 'Karla', category: 'Sans' },
  { name: 'Lexend', category: 'Sans' },
  { name: 'Public Sans', category: 'Sans' },
  { name: 'Syne', category: 'Sans' },
  { name: 'Unbounded', category: 'Sans' },
  { name: 'Raleway', category: 'Sans' },
  { name: 'Nunito', category: 'Sans' },
  { name: 'Fira Sans', category: 'Sans' },
  { name: 'Josefin Sans', category: 'Sans' },
  { name: 'Quicksand', category: 'Sans' },
  { name: 'Space Grotesk', category: 'Sans' },
  // Display — punchy titles
  { name: 'Abril Fatface', category: 'Display' },
  { name: 'Anton', category: 'Display' },
  { name: 'Bebas Neue', category: 'Display' },
  { name: 'Oswald', category: 'Display' },
  { name: 'Archivo Black', category: 'Display' },
  { name: 'Alfa Slab One', category: 'Display' },
  { name: 'Bungee', category: 'Display' },
  { name: 'Righteous', category: 'Display' },
  { name: 'Titan One', category: 'Display' },
  { name: 'Shrikhand', category: 'Display' },
  { name: 'Staatliches', category: 'Display' },
  { name: 'Passion One', category: 'Display' },
  { name: 'Fugaz One', category: 'Display' },
  { name: 'Ultra', category: 'Display' },
  // Script — signatures, accents
  { name: 'Great Vibes', category: 'Script' },
  { name: 'Allura', category: 'Script' },
  { name: 'Sacramento', category: 'Script' },
  { name: 'Parisienne', category: 'Script' },
  { name: 'Satisfy', category: 'Script' },
  { name: 'Lobster', category: 'Script' },
  { name: 'Pacifico', category: 'Script' },
  { name: 'Dancing Script', category: 'Script' },
  { name: 'Caveat', category: 'Script' },
  { name: 'Kalam', category: 'Script' },
  { name: 'Permanent Marker', category: 'Script' },
  { name: 'Amatic SC', category: 'Script' },
  // Mono — codes, tech labels
  { name: 'JetBrains Mono', category: 'Mono' },
  { name: 'IBM Plex Mono', category: 'Mono' },
  { name: 'Source Code Pro', category: 'Mono' },
  { name: 'Space Mono', category: 'Mono' },
  { name: 'Courier Prime', category: 'Mono' },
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

/** Families that ship real italic faces (others synthesize faux-italic on device). */
const ITALIC_FAMILIES = new Set([
  'Playfair Display', 'Cormorant Garamond', 'EB Garamond', 'Fraunces', 'Bodoni Moda',
  'Spectral', 'Crimson Pro', 'Domine', 'Merriweather', 'Lora', 'Bitter',
  'Inter', 'Poppins', 'Montserrat', 'DM Sans', 'Figtree', 'Work Sans', 'Rubik',
  'Raleway', 'Karla', 'Public Sans',
]);

/** One stylesheet request for every web font in the catalog (display=swap). */
export const GOOGLE_FONTS_HREF =
  'https://fonts.googleapis.com/css2?' +
  [
    'family=Abril+Fatface',
    'family=Alfa+Slab+One',
    'family=Allura',
    'family=Amatic+SC:wght@400;700',
    'family=Anton',
    'family=Archivo+Black',
    'family=Barlow:ital,wght@0,400;0,700;1,400;1,700',
    'family=Bebas+Neue',
    'family=Bitter:ital,wght@0,400;0,700;1,400;1,700',
    'family=Bodoni+Moda:ital,wght@0,400;0,700;1,400;1,700',
    'family=Bungee',
    'family=Caveat:wght@400;700',
    'family=Cinzel:wght@400;700',
    'family=Cormorant+Garamond:ital,wght@0,400;0,700;1,400;1,700',
    'family=Courier+Prime:wght@400;700',
    'family=Crimson+Pro:ital,wght@0,400;0,700;1,400;1,700',
    'family=Dancing+Script:wght@400;700',
    'family=DM+Sans:ital,wght@0,400;0,700;1,400;1,700',
    'family=Domine:ital,wght@0,400;0,700;1,400;1,700',
    'family=EB+Garamond:ital,wght@0,400;0,700;1,400;1,700',
    'family=Figtree:ital,wght@0,400;0,700;1,400;1,700',
    'family=Fira+Sans:wght@400;700',
    'family=Fraunces:ital,wght@0,400;0,700;1,400;1,700',
    'family=Fugaz+One',
    'family=Great+Vibes',
    'family=IBM+Plex+Mono:wght@400;700',
    'family=Inter:ital,wght@0,400;0,700;1,400;1,700',
    'family=Josefin+Sans:wght@400;700',
    'family=JetBrains+Mono:wght@400;700',
    'family=Kalam:wght@400;700',
    'family=Karla:ital,wght@0,400;0,700;1,400;1,700',
    'family=Lexend:wght@400;700',
    'family=Libre+Baskerville',
    'family=Lobster',
    'family=Lora:ital,wght@0,400;0,700;1,400;1,700',
    'family=Manrope:wght@400;700',
    'family=Marcellus',
    'family=Merriweather:ital,wght@0,400;0,700;1,400;1,700',
    'family=Montserrat:ital,wght@0,400;0,700;1,400;1,700',
    'family=Outfit:wght@400;700',
    'family=Pacifico',
    'family=Parisienne',
    'family=Passion+One:wght@400;700',
    'family=Permanent+Marker',
    'family=Playfair+Display:ital,wght@0,400;0,700;1,400;1,700',
    'family=Poppins:ital,wght@0,400;0,700;1,400;1,700',
    'family=Prata',
    'family=Public+Sans:ital,wght@0,400;0,700;1,400;1,700',
    'family=Quicksand:wght@400;700',
    'family=Righteous',
    'family=Raleway:ital,wght@0,400;0,700;1,400;1,700',
    'family=Roboto+Slab:wght@400;700',
    'family=Rubik:ital,wght@0,400;0,700;1,400;1,700',
    'family=Sacramento',
    'family=Satisfy',
    'family=Shrikhand',
    'family=Sora:wght@400;700',
    'family=Space+Grotesk:wght@400;700',
    'family=Space+Mono:wght@400;700',
    'family=Spectral:ital,wght@0,400;0,700;1,400;1,700',
    'family=Staatliches',
    'family=Syne:wght@400;700',
    'family=Titan+One',
    'family=Ultra',
    'family=Unbounded:wght@400;700',
    'family=Urbanist:wght@400;700',
    'family=Work+Sans:ital,wght@0,400;0,700;1,400;1,700',
  ]
    .filter((v, i, arr) => arr.indexOf(v) === i) // dedupe (safety net)
    .join('&') +
  '&display=swap';

const loadedSpecs = new Set<string>();

/**
 * Force-load the browser fonts a design uses so canvas rendering (and hi-res
 * export) never falls back silently. Safe to call repeatedly — loaded specs
 * are cached and duplicate loads are skipped. Returns true when at least one
 * new font load was kicked off (callers can re-render once it resolves).
 */
export async function ensureFontsNow(
  specs: { font: string; weight: number; italic?: boolean }[],
): Promise<boolean> {
  if (typeof document === 'undefined' || !('fonts' in document)) return false;
  const jobs: Promise<unknown>[] = [];
  for (const s of specs) {
    // Real italic faces exist only for a subset — for the rest, request the
    // upright face and let the browser synthesize the slant on-device.
    const wantsItalic = Boolean(s.italic) && ITALIC_FAMILIES.has(s.font);
    const spec = `${wantsItalic ? 'italic ' : ''}${s.weight} 48px "${s.font}"`;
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
