/**
 * RelatedBarcodeTools — shared grid of ALL 13 barcode tools.
 *
 * Renders the canonical "Related Barcode Tools" section that appears at the bottom
 * of every barcode tool page. Each tool is shown as a Card with icon + title +
 * one-line subtitle, matching the layout used by RelatedPdfTools.
 *
 * Usage:
 *   <RelatedBarcodeTools currentHref="/barcode-generator/" />
 *
 * The current page is excluded so the grid never links back to itself.
 * The list is alphabetised by tool label for a stable, predictable order.
 */

import {
  Barcode,
  Code2,
  StickyNote,
  Search,
  ScanLine,
  ShieldCheck,
  Gauge,
  Boxes,
  Hash,
  Link2,
  Database,
  Package,
  Printer,
  Sparkles,
} from '@/components/shared/sprite-icons';
import { RelatedToolGrid } from '@/components/shared/ToolLanding';
import type { LucideIcon } from 'lucide-react';

export type BarcodeTool = {
  href: string;
  /** Short label shown on the card title (e.g. "Barcode Generator"). */
  label: string;
  /** Lucide icon component. */
  icon: LucideIcon;
  /** One-line subtitle shown under the title (e.g. "Create 100+ barcode types"). */
  subtitle: string;
};

/**
 * Canonical, alphabetised list of ALL 13 barcode tools.
 * Order: alphabetised by `label` (Barcode Embed first, ZPL Generator last).
 */
export const ALL_BARCODE_TOOLS: BarcodeTool[] = [
  { href: '/barcode-generator/',     label: 'Barcode Generator',      icon: Barcode,      subtitle: 'Create 100+ barcode types' },
  { href: '/barcode-embed/',         label: 'Barcode Embed',         icon: Code2,        subtitle: 'Embed barcodes in HTML' },
  { href: '/barcode-labels/',        label: 'Barcode Labels',         icon: StickyNote,   subtitle: 'Print Avery label sheets' },
  { href: '/barcode-lookup/',        label: 'Barcode Lookup',         icon: Search,      subtitle: 'Identify any product barcode' },
  { href: '/barcode-scanner/',      label: 'Barcode Scanner',        icon: ScanLine,    subtitle: 'Scan with camera or upload' },
  { href: '/barcode-validator/',    label: 'Barcode Validator',      icon: ShieldCheck, subtitle: 'Validate check digit & format' },
  { href: '/barcode-verifier/',     label: 'Barcode Verifier',       icon: Gauge,       subtitle: 'Soft-verify barcode quality' },
  { href: '/barcode-enhancer/',     label: 'Barcode Enhancer',      icon: Sparkles,    subtitle: 'Fix blurry barcodes to 4K' },
  { href: '/bulk-barcode/',          label: 'Bulk Barcode',          icon: Boxes,       subtitle: 'Generate 100+ barcodes at once' },
  { href: '/check-digit-calculator/', label: 'Check Digit Calculator', icon: Hash,      subtitle: 'Compute GS1 mod-10/mod-11' },
  { href: '/gs1-digital-link/',     label: 'GS1 Digital Link',      icon: Link2,       subtitle: 'Build Sunrise 2027 URLs' },
  { href: '/gs1-prefix-lookup/',    label: 'GS1 Prefix Lookup',     icon: Database,    subtitle: 'Identify barcode country' },
  { href: '/sscc-generator/',       label: 'SSCC-18 Generator',     icon: Package,     subtitle: 'Serial shipping container codes' },
  { href: '/zpl-generator/',        label: 'ZPL Generator',         icon: Printer,     subtitle: 'Zebra ZPL II label code' },
];

type RelatedBarcodeToolsProps = {
  /** The href of the current barcode tool page (excluded from the grid). */
  currentHref: string;
};

export default function RelatedBarcodeTools({ currentHref }: RelatedBarcodeToolsProps) {
  return (
    <RelatedToolGrid
      title="More Barcode Tools"
      tools={ALL_BARCODE_TOOLS}
      currentHref={currentHref}
      family="Barcode tools"
      sub="Pick the right tool for the job."
    />
  );
}
