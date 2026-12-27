/**
 * DESIGN TOKENS — SINGLE SOURCE OF TRUTH (LOCKED SYSTEM)
 * ---------------------------------------------------------------------------
 * Every color, font stack, typography role, and surface style in QREndless
 * lives here. Update a token once to cascade consistently across all pages,
 * headers, footers, legal pages, sitemap, and the Quick QR Studio.
 */

export interface QrColorPreset {
  id: string;
  name: string;
  fg: string;
  bg: string;
}

/** Locked QREndless System-UI Font Stack & Role Classes */
export const FONT_LOCK = Object.freeze({
  familyStack:
    'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Oxygen, Ubuntu, Cantarell, "Open Sans", "Helvetica Neue", sans-serif',

  role: Object.freeze({
    displayH1:
      'text-3xl min-[360px]:text-4xl min-[430px]:text-5xl sm:text-6xl md:text-8xl font-black text-slate-900 dark:text-white tracking-tighter uppercase leading-[0.98] break-words',
    heroH1:
      'text-3xl min-[380px]:text-4xl md:text-6xl font-black text-slate-900 dark:text-white tracking-tighter uppercase leading-none break-words',
    hubH1:
      'text-2xl sm:text-3xl md:text-4xl font-black text-slate-900 dark:text-white tracking-tight leading-tight break-words text-balance',
    toolH1:
      'text-xl sm:text-2xl md:text-[28px] font-black text-slate-900 dark:text-white tracking-tight leading-tight break-words text-balance',
    sectionH2:
      'text-2xl sm:text-3xl font-black uppercase tracking-tighter text-slate-900 dark:text-white leading-tight break-words',
    cardH3:
      'font-black uppercase tracking-tight text-slate-900 dark:text-white break-words',
    eyebrow:
      'text-[10px] font-black uppercase tracking-widest',
    microLabel:
      'text-[10px] font-black uppercase tracking-[0.2em]',
    leadCopy:
      'text-sm min-[380px]:text-base md:text-lg font-medium leading-relaxed text-slate-600 dark:text-slate-400',
    bodyCopy:
      'text-sm sm:text-base font-medium leading-relaxed text-slate-600 dark:text-slate-300 break-words',
    cardDesc:
      'text-xs font-medium text-slate-500 dark:text-slate-400 leading-relaxed',
    navLink:
      'text-xs font-bold uppercase tracking-widest',
  }),
});

/** Locked QREndless Primary Palette + Neutral Surfaces + Quick QR Studio Presets */
export const COLOR_LOCK = Object.freeze({
  primaryScale: Object.freeze({
    50: '#f0f9ff',
    100: '#e0f2fe',
    200: '#bae6fd',
    300: '#7dd3fc',
    400: '#38bdf8',
    500: '#0ea5e9',
    600: '#0284c7',
    700: '#0369a1',
    800: '#075985',
    900: '#0c4a6e',
  }),

  surface: Object.freeze({
    pageBg: 'bg-slate-50 text-slate-900 dark:bg-slate-900 dark:text-slate-100',
    card: 'bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700',
    cardCompact: 'bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700',
    cardHover: 'hover:border-primary-500 hover:shadow-xl transition-all',
    subCard: 'bg-slate-50 dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700',
    pill:
      'inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary-50 dark:bg-primary-900/30 text-primary-600 dark:text-primary-400 text-[10px] font-black uppercase tracking-widest border border-primary-100 dark:border-primary-800',
    badgeSolid:
      'inline-flex items-center gap-2 bg-primary-600 text-white text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full',
    primaryBtn:
      'bg-primary-600 hover:bg-primary-700 text-white rounded-2xl text-xs font-black uppercase tracking-widest shadow-lg shadow-primary-500/20 transition-colors cursor-pointer',
    secondaryBtn:
      'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-primary-500 hover:text-primary-600 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-colors cursor-pointer',
    inputShell:
      'bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary-500 transition-colors',
    backLink:
      'inline-flex items-center gap-2 text-slate-500 hover:text-primary-600 text-xs font-black uppercase tracking-widest group transition-colors',
    ctaLink:
      'group inline-flex items-center gap-2 text-primary-600 font-black uppercase text-[10px] tracking-widest shrink-0',
  }),

  hubAccents: Object.freeze({
    qr: 'bg-primary-600',
    barcode: 'bg-indigo-600',
    calculator: 'bg-emerald-600',
    image: 'bg-amber-600',
    generator: 'bg-violet-600',
    pdf: 'bg-rose-600',
  }),
});

export const QR_COLOR_PRESETS: readonly QrColorPreset[] = Object.freeze([
  { id: 'classic', name: 'Classic', fg: '#0f172a', bg: '#ffffff' },
  { id: 'ocean', name: 'Ocean', fg: '#0369a1', bg: '#ffffff' },
  { id: 'ruby', name: 'Ruby', fg: '#b91c1c', bg: '#ffffff' },
  { id: 'cinnabar', name: 'Cinnabar', fg: '#c2410c', bg: '#ffffff' },
  { id: 'amber', name: 'Amber', fg: '#b45309', bg: '#ffffff' },
  { id: 'emerald', name: 'Emerald', fg: '#047857', bg: '#ffffff' },
  { id: 'teal', name: 'Teal', fg: '#0f766e', bg: '#ffffff' },
  { id: 'slate', name: 'Slate', fg: '#334155', bg: '#ffffff' },
  { id: 'magenta', name: 'Magenta', fg: '#be185d', bg: '#ffffff' },
  { id: 'plum', name: 'Plum', fg: '#5b21b6', bg: '#ffffff' },
  { id: 'cocoa', name: 'Cocoa', fg: '#78350f', bg: '#ffffff' },
  { id: 'cobalt', name: 'Cobalt', fg: '#1d4ed8', bg: '#ffffff' },
]);

/** Locked QREndless Smooth Scroll Parameters (Lenis Single Source of Truth) */
export const SCROLL_LOCK = Object.freeze({
  engine: 'lenis' as const,
  duration: 1.5,
  lerp: 0.08,
  mouseMultiplier: 1,
  smoothTouch: false,
  touchMultiplier: 2,
  routeTopDuration: 1.2,
  anchorDuration: 0.8,
  stickyHeaderOffset: -96,
  preventAttr: 'data-lenis-prevent',
  preventContainerClass: 'overscroll-contain custom-scrollbar',
});

/** Locked Theme Switch Transition Parameters (GPU View Transition + smooth fallback) */
export const THEME_TRANSITION_LOCK = Object.freeze({
  activeClass: 'theme-switching',
  vtClass: 'theme-vt',
  durationMs: 320,
  easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
});

/** Locked Fully Responsive & Mobile-Friendly UI Contract (320px -> Tablet -> Desktop) */
export const RESPONSIVE_LOCK = Object.freeze({
  /** Viewport & root shell (prevents horizontal overflow while keeping sticky headers intact) */
  rootShell: 'flex flex-col min-h-screen w-full overflow-x-clip',

  /** Standard page wrapper (consistent fluid gutters across all pages) */
  pageContainer: 'max-w-7xl mx-auto w-full px-3.5 sm:px-4 md:px-6 py-10 sm:py-12 md:py-16',

  /** Standard home/band section wrapper */
  sectionContainer:
    'max-w-7xl mx-auto w-full px-3.5 sm:px-4 md:px-6 py-12 sm:py-16 border-t border-slate-100 dark:border-slate-800',

  /** Section title + CTA row (stacks cleanly on phones, aligns horizontally on sm+) */
  sectionHeader:
    'flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-4 mb-7 sm:mb-10 px-0.5 sm:px-1',

  /** Card padding scales (comfortable on 320px, roomy on desktop) */
  cardPad: 'p-4 sm:p-6 md:p-8',
  cardPadCompact: 'p-4 sm:p-5',
  cardPadLg: 'p-6 sm:p-10 md:p-16 lg:p-20',

  /** Touch-safe input sizing (16px on mobile prevents iOS Safari auto-zoom) */
  inputText: 'text-base sm:text-sm',
  inputHeight: 'min-h-[44px] h-12',
  touchTarget: 'min-h-[44px] min-w-[44px]',
  touchTargetCompact: 'min-h-[40px]',

  /** Safe-area padding helper for bottom overlays & drawers on notched phones */
  safeBottom: 'pb-[max(1.5rem,env(safe-area-inset-bottom))]',

  /** Locked fluid grid layouts */
  grid: Object.freeze({
    hubs6: 'grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4',
    cards4: 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6',
    cards3: 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6 lg:gap-8',
    cards2: 'grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6 lg:gap-8',
    stats4: 'grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4',
    statsStack4: 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4',
  }),

  /** Horizontal scroller that never leaks sideways into the document */
  horizontalRail: 'overflow-x-auto overscroll-x-contain no-scrollbar',
});


