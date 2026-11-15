/**
 * RelatedGeneratorTools — shared grid of ALL generator/text tools.
 *
 * Renders the canonical "Related Generator Tools" section for the generator
 * category landing pages (same card layout as RelatedCalculatorTools).
 * Each tool is shown as a Card with icon + title + one-line subtitle.
 * The current page is excluded so the grid never links back to itself.
 * Alphabetised by tool label for a stable, predictable order.
 *
 * Usage:
 *   <RelatedGeneratorTools currentHref="/password-generator/" />
 */

import {
  Binary,
  Braces,
  ClipboardType,
  Code2,
  Database,
  Fingerprint,
  KeyRound,
  Link2,
  Palette,
  RefreshCcw,
  Ruler,
  Shapes,
  ShieldCheck,
  Sparkles,
  Type,
  Wand2,
} from '@/components/shared/sprite-icons';
import { Card, CardContent } from '@/components/ui/card';
import ToolMoreNav from '@/components/shared/ToolMoreNav';
import type { LucideIcon } from 'lucide-react';

export type GeneratorTool = {
  href: string;
  /** Short label shown on the card title (e.g. "Password Generator"). */
  label: string;
  /** Lucide icon component. */
  icon: LucideIcon;
  /** One-line subtitle shown under the title. */
  subtitle: string;
};

/**
 * Canonical, alphabetised list of ALL 16 generator/utility tools.
 */
export const ALL_GENERATOR_TOOLS: GeneratorTool[] = [
  { href: '/base64-encoder-decoder/',   label: 'Base64 Encoder/Decoder',   icon: Binary,           subtitle: 'Encode and decode Base64 text' },
  { href: '/box-shadow-generator/',     label: 'Box Shadow Generator',     icon: Shapes,           subtitle: 'CSS box shadows with live preview' },
  { href: '/color-palette-generator/',  label: 'Color Palette Generator',  icon: Palette,          subtitle: 'Build color palettes from a base color' },
  { href: '/css-gradient-generator/',   label: 'CSS Gradient Generator',   icon: Wand2,            subtitle: 'Linear and radial CSS gradients' },
  { href: '/dummy-data-generator/',     label: 'Dummy Data Generator',     icon: Database,         subtitle: 'Fake names, emails, addresses, JSON' },
  { href: '/hash-generator/',           label: 'Hash Generator',           icon: Fingerprint,      subtitle: 'MD5, SHA-1, SHA-256, SHA-512 hashes' },
  { href: '/lorem-ipsum-generator/',    label: 'Lorem Ipsum Generator',    icon: Type,             subtitle: 'Placeholder text by paragraphs or words' },
  { href: '/meta-tag-generator/',       label: 'Meta Tag Generator',       icon: Code2,            subtitle: 'SEO meta tags for any page' },
  { href: '/passphrase-generator/',     label: 'Passphrase Generator',     icon: ShieldCheck,      subtitle: 'Strong memorable passphrases' },
  { href: '/password-generator/',       label: 'Password Generator',       icon: KeyRound,         subtitle: 'Secure random passwords' },
  { href: '/robots-txt-generator/',     label: 'Robots.txt Generator',     icon: Braces,           subtitle: 'Crawler rules for your site' },
  { href: '/slug-generator/',           label: 'Slug Generator',           icon: Link2,            subtitle: 'URL-safe slugs from any title' },
  { href: '/text-case-converter/',      label: 'Text Case Converter',      icon: ClipboardType,    subtitle: 'UPPER, lower, Title, camelCase' },
  { href: '/unit-converter/',           label: 'Unit Converter',           icon: Ruler,            subtitle: 'Length, weight, temperature and more' },
  { href: '/url-encoder-decoder/',      label: 'URL Encoder/Decoder',      icon: RefreshCcw,       subtitle: 'Percent-encode and decode URLs' },
  { href: '/uuid-generator/',           label: 'UUID Generator',           icon: Sparkles,         subtitle: 'UUID v4 identifiers in bulk' },
];

type RelatedGeneratorToolsProps = {
  /** The href of the current generator tool page (excluded from the grid). */
  currentHref: string;
};

export default function RelatedGeneratorTools({ currentHref }: RelatedGeneratorToolsProps) {
  const others = ALL_GENERATOR_TOOLS.filter((t) => t.href !== currentHref);

  return (
    <section className="bg-muted/20 scroll-mt-14">
      <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
        <div className="mb-5 flex flex-wrap items-baseline gap-x-3 gap-y-1 border-b-2 border-foreground/80 pb-3 sm:mb-6">
          <h2 className="text-lg font-bold tracking-[-0.03em] text-foreground sm:text-2xl">More Free Generator Tools</h2>
          <span className="rounded-full border border-border bg-card px-2 py-0.5 text-[10px] font-bold text-muted-foreground">{ALL_GENERATOR_TOOLS.length - 1}</span>
          <span className="text-[11px] text-muted-foreground sm:ml-auto sm:text-xs">Pick the right tool for the job.</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4 max-w-5xl mx-auto">
          {others.map((tool) => {
            const Icon = tool.icon;
            return (
              <a key={tool.href} href={tool.href} className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <Icon className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">{tool.label}</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">{tool.subtitle}</p>
                  </CardContent>
                </Card>
              </a>
            );
          })}
        </div>

        <ToolMoreNav tools={ALL_GENERATOR_TOOLS} currentHref={currentHref} family="Generator tools" />
      </div>
    </section>
  );
}
