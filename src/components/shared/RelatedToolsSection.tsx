'use client';

import { motion } from 'framer-motion';
import { useInViewViewport } from '@/lib/scroll-root-context';
import { useModeStore, type AppMode } from '@/lib/mode-store';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import {
  ScanLine,
  Sparkles,
  QrCode,
  Palette,
  Layers,
  Code2,
  ShieldCheck,
  ArrowRight,
} from 'lucide-react';
import { staggerContainer, staggerChild } from '@/lib/animation-variants';
import { SectionWrapper } from '@/components/shared/SectionWrapper';

// ─── Tool Registry (add new tools here — every landing page auto-updates) ────

interface ToolEntry {
  icon: React.ComponentType<{ className?: string; ariaHidden?: boolean }>;
  name: string;
  description: string;
  mode: AppMode;
}

const TOOL_HREF: Record<string, string> = {
  single: '/qr-generator/',
  bulk: '/bulk-qr/',
  customize: '/qr-customize/',
  scanner: '/qr-scanner/',
  converter: '/qr-enhancer/',
  decoder: '/qr-decoder/',
  expiry: '/qr-expiry-checker/',
};

const ALL_TOOLS: ToolEntry[] = [
  {
    icon: QrCode,
    name: 'QR Code Generator',
    description:
      'Make QR codes for 1,421+ types: web links, WiFi, contacts, payments, email, phone, and more. Free.',
    mode: 'single',
  },
  {
    icon: Layers,
    name: 'Bulk QR Generator',
    description:
      'Make up to 5,000 QR codes at once. Print-ready PDFs and labels. Import from CSV. Free.',
    mode: 'bulk',
  },
  {
    icon: Palette,
    name: 'QR Code Customizer',
    description:
      'Add your brand colors, logo, gradients, and frames to QR codes. 35+ fonts. Free.',
    mode: 'customize',
  },
  {
    icon: ScanLine,
    name: 'QR Code Scanner',
    description:
      'Scan QR codes from images or camera. Reads 13+ barcode types. Free, with privacy masking and CSV export.',
    mode: 'scanner',
  },
  {
    icon: Code2,
    name: 'QR Code Decoder',
    description:
      'Decode any QR or barcode to text, URLs, WiFi, contacts. Export to JSON, Python, 9 code formats. Free.',
    mode: 'decoder',
  },
  {
    icon: Sparkles,
    name: 'QR Code Enhancer',
    description:
      'Fix blurry QR codes and make them sharp again. Upscale to 4K size. Free and easy.',
    mode: 'converter',
  },
  {
    icon: ShieldCheck,
    name: 'QR Code Expiry Checker',
    description:
      'Check if a QR code is static (never expires) or dynamic (may expire). Upload an image and get instant results. Free.',
    mode: 'expiry',
  },
];

// ─── Section Header ──────────────────────────────────────────────────────────

function SectionHeader({
  badge,
  title,
  description,
  badgeColor = 'bg-primary/10 text-primary dark:bg-primary/20 dark:text-foreground',
}: {
  badge: string;
  title: string;
  description: string;
  badgeColor?: string;
}) {
  return (
    <div className="text-center mb-12 sm:mb-16">
      <Badge
        variant="outline"
        className={`mb-4 px-3 py-1 text-xs font-medium border-0 ${badgeColor}`}
      >
        {badge}
      </Badge>
      <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-foreground mb-3">
        {title}
      </h2>
      <p className="text-muted-foreground max-w-2xl mx-auto text-sm sm:text-base leading-relaxed">
        {description}
      </p>
    </div>
  );
}

// ─── Public Component ────────────────────────────────────────────────────────

interface RelatedToolsSectionProps {
  /** The AppMode of the current landing page — this tool is excluded from suggestions */
  currentMode: AppMode;
}

export function RelatedToolsSection({ currentMode }: RelatedToolsSectionProps) {
  const vp = useInViewViewport({ once: true, margin: '-40px' });
  const setMode = useModeStore((s) => s.setMode);

  // Auto-exclude current tool so every page only shows *other* tools
  const tools = ALL_TOOLS.filter((t) => t.mode !== currentMode);

  return (
    <SectionWrapper className="bg-muted/30" id="related-tools">
      <SectionHeader
        badge="Related Tools"
        title="More Free QR Code Tools"
        description="Every tool is 100% free, browser-based, and requires no sign-up. Your data never leaves your device."
        badgeColor="bg-primary/10 text-primary dark:bg-primary/20 dark:text-foreground"
      />
      <motion.div
        variants={staggerContainer}
        initial="visible"
        whileInView="visible"
        viewport={vp}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
      >
        {tools.map((tool) => {
          const Icon = tool.icon;
          return (
            <motion.div key={tool.mode} variants={staggerChild}>
              <Card
                className="h-full border-0 shadow-md hover:shadow-lg transition-shadow bg-card group"
              >
                <a
                  href={TOOL_HREF[tool.mode]}
                  onClick={(e) => {
                    e.preventDefault();
                    setMode(tool.mode);
                  }}
                  className="block h-full cursor-pointer"
                  aria-label={`Open ${tool.name}`}
                >
                <CardContent className="p-6 space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-primary/10 to-primary/5 dark:from-primary/15 dark:to-primary/10 shrink-0 group-hover:from-primary/15 group-hover:to-primary/10 transition-colors">
                      <Icon className="h-5 w-5 text-primary" aria-hidden="true" />
                    </div>
                    <h3 className="text-base font-semibold text-foreground group-hover:text-primary transition-colors">
                      {tool.name}
                    </h3>
                  </div>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {tool.description}
                  </p>
                  <div className="flex items-center gap-1 text-xs font-medium text-primary">
                    Try it free{' '}
                    <ArrowRight
                      className="h-3 w-3 group-hover:translate-x-0.5 transition-transform"
                      aria-hidden="true"
                    />
                  </div>
                </CardContent>
                </a>
              </Card>
            </motion.div>
          );
        })}
      </motion.div>
    </SectionWrapper>
  );
}

export default RelatedToolsSection;
