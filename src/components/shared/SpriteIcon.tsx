import type { CSSProperties, SVGProps } from 'react';

/**
 * P3.1 sprite-backed icon — drop-in replacement for lucide-react icons.
 *
 * Renders a 2-element SVG (`<svg><use href="/icons.svg#li-…"/></svg>`) instead
 * of inlining full path data. Visual parity with lucide-react 0.525 defaults:
 *   viewBox 0 0 24 24 · stroke currentColor · stroke-width 2 · round caps/joins · fill none
 *
 * Defaults live in ONE global CSS rule (`.lucide` in globals.css) and inside
 * each symbol's <g> wrapper, so the emitted markup stays tiny.
 *
 * Override parity:
 *   strokeWidth={3}   → inline style (beats the class rule, same as lucide attr)
 *   fill / stroke etc → pass via style={{…}} (attributes would lose to the
 *                       .lucide class rule; lucide had no attribute-based
 *                       callers for these in this codebase — verified 2026-10-29)
 */
export type SpriteIconProps = Omit<SVGProps<SVGSVGElement>, 'viewBox' | 'fill' | 'stroke'> & {
  /** lucide symbol id inside /icons.svg, e.g. "li-circle-check" */
  name: string;
  /** kebab-case lucide class name, e.g. "circle-check" (CSS parity) */
  cls?: string;
  /** lucide-compatible size (px). Default 24 — same as lucide. */
  size?: number | string;
  /** lucide-compatible stroke width. Default 2 — same as lucide. */
  strokeWidth?: number | string;
};

/** Props exposed by the generated sprite-icons.tsx exports (name/cls are preset). */
export type SpriteIconOwnProps = Omit<SpriteIconProps, 'name' | 'cls'>;

export default function SpriteIcon({
  name,
  cls,
  size = 24,
  strokeWidth,
  className,
  style,
  ...rest
}: SpriteIconProps) {
  const mergedClass = cls ? `lucide lucide-${cls}` : 'lucide';
  const styleWithStroke: CSSProperties | undefined =
    strokeWidth === undefined
      ? style
      : { strokeWidth, ...(style as CSSProperties | undefined) };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      className={className ? `${mergedClass} ${className}` : mergedClass}
      style={styleWithStroke}
      {...rest}
    >
      <use href={`/icons.svg#${name}`} />
    </svg>
  );
}
