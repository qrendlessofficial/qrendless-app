'use client';

/**
 * SplitEmptyVisual — unique "graph type" empty-state for the right-hand
 * panel of the QR tool split layouts (Scanner / Decoder / Enhancer / Expiry).
 *
 * Covers the blank opposite-side split with a friendly analytics-style
 * mini chart (ascending bars + travelling scan dot + QR finder corner) so
 * users instantly understand what will appear in this panel.
 *
 * Pure SVG + SMIL animation — zero JS overhead, no images, no network.
 */

export type SplitEmptyVariant = 'scanner' | 'decoder' | 'enhancer' | 'expiry';

const CONTENT: Record<SplitEmptyVariant, { title: string; sub: string }> = {
  scanner: {
    title: 'Scan results appear here',
    sub: 'Upload an image, use the camera, or bulk scan — decoded text lands in this panel.',
  },
  decoder: {
    title: 'Code output appears here',
    sub: 'Decode any QR or barcode — JSON, SVG, HTML and 6 more formats render in this panel.',
  },
  enhancer: {
    title: 'Your enhanced QR appears here',
    sub: 'Upload a blurry or low-res QR code — the crisp high-resolution version shows up here.',
  },
  expiry: {
    title: 'Check results appear here',
    sub: 'Upload a QR code image — see instantly whether it is static or dynamic in this panel.',
  },
};

export default function SplitEmptyVisual({
  variant = 'scanner',
  className = '',
}: {
  variant?: SplitEmptyVariant;
  className?: string;
}) {
  const c = CONTENT[variant];

  return (
    <div
      className={`h-full flex flex-col items-center justify-center text-center gap-3 p-4 ${className}`}
      data-empty-visual={variant}
    >
      <svg
        viewBox="0 0 264 150"
        className="w-full max-w-[260px]"
        role="img"
        aria-label="Preview chart: results will appear in this panel"
      >
        {/* dotted backdrop grid */}
        <defs>
          <pattern id={`sv-dot-${variant}`} width="16" height="16" patternUnits="userSpaceOnUse">
            <circle cx="2" cy="2" r="1.2" className="fill-muted-foreground/15" />
          </pattern>
          <linearGradient id={`sv-bar-${variant}`} x1="0" y1="1" x2="0" y2="0">
            <stop offset="0%" style={{ stopColor: 'var(--primary)' }} stopOpacity="0.35" />
            <stop offset="100%" style={{ stopColor: 'var(--primary)' }} stopOpacity="0.95" />
          </linearGradient>
        </defs>
        <rect x="0" y="0" width="264" height="150" rx="12" fill={`url(#sv-dot-${variant})`} />

        {/* ascending bars — the "graph" */}
        <rect x="34" y="106" width="26" height="26" rx="5" fill={`url(#sv-bar-${variant})`} opacity="0.45" />
        <rect x="72" y="88" width="26" height="44" rx="5" fill={`url(#sv-bar-${variant})`} opacity="0.6" />
        <rect x="110" y="66" width="26" height="66" rx="5" fill={`url(#sv-bar-${variant})`} opacity="0.75" />
        <rect x="148" y="44" width="26" height="88" rx="5" fill={`url(#sv-bar-${variant})`} opacity="0.9" />
        <rect x="186" y="24" width="26" height="108" rx="5" fill={`url(#sv-bar-${variant})`} />

        {/* trend line over bar tops */}
        <polyline
          points="47,100 85,82 123,60 161,38 199,18"
          fill="none"
          className="stroke-primary"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray="4 5"
          opacity="0.7"
        />

        {/* travelling scan dot */}
        <circle r="4.5" className="fill-primary">
          <animateMotion
            dur="3.2s"
            repeatCount="indefinite"
            path="M47,100 L85,82 L123,60 L161,38 L199,18"
            rotate="auto"
          />
        </circle>
        <circle r="9" className="fill-primary" opacity="0.18">
          <animateMotion
            dur="3.2s"
            repeatCount="indefinite"
            path="M47,100 L85,82 L123,60 L161,38 L199,18"
            rotate="auto"
          />
        </circle>

        {/* QR finder-pattern corner accent (bottom-right) */}
        <g transform="translate(222 116)" opacity="0.9">
          <rect x="0" y="0" width="22" height="22" rx="4" className="fill-primary/15" />
          <rect x="3" y="3" width="16" height="16" rx="2.5" fill="none" className="stroke-primary" strokeWidth="2" />
          <rect x="7.5" y="7.5" width="7" height="7" rx="1.5" className="fill-primary" />
        </g>

        {/* baseline */}
        <line x1="26" y1="133" x2="238" y2="133" className="stroke-border" strokeWidth="2" strokeLinecap="round" />
      </svg>

      <div className="max-w-[240px]">
        <p className="text-sm font-semibold text-foreground leading-snug">{c.title}</p>
        <p className="mt-1 text-[11px] text-muted-foreground leading-relaxed">{c.sub}</p>
      </div>
    </div>
  );
}
