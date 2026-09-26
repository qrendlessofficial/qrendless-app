'use client';

/**
 * PdfToolNavRail — shared left navigation rail for ALL PDF tools.
 * Lists all 22 PDF tools for easy 1-click access.
 * The active tool (current page) is highlighted.
 *
 * Uses Next.js <Link> for proper client-side routing — ensures smooth,
 * instant navigation between PDF tools WITHOUT a full page reload. This
 * properly tears down the old tool's React tree (including any scoped
 * workspace CSS) before mounting the new tool, avoiding lingering styles
 * that could break the new tool's layout.
 *
 * Usage: <PdfToolNavRail activeHref="/pdf-compressor/" />
 */

import Link from 'next/link';
import {
  Minimize2, Combine, Scissors, Image as ImageIcon, FileText, RotateCw,
  Code2, Crop, Trash2, ArrowUpDown, Stamp, Hash, Lock, Unlock, Info,
  Grid3x3, EyeOff, GitCompare, Type,
} from 'lucide-react';

const ALL_TOOLS = [
  { href: '/pdf-compressor/', label: 'Compress', icon: Minimize2 },
  { href: '/pdf-merger/', label: 'Merger', icon: Combine },
  { href: '/pdf-splitter/', label: 'Splitter', icon: Scissors },
  { href: '/pdf-to-jpg/', label: 'PDF→JPG', icon: ImageIcon },
  { href: '/jpg-to-pdf/', label: 'JPG→PDF', icon: FileText },
  { href: '/pdf-rotator/', label: 'Rotate', icon: RotateCw },
  { href: '/pdf-to-html/', label: 'PDF→HTML', icon: Code2 },
  { href: '/html-to-pdf/', label: 'HTML→PDF', icon: Code2 },
  { href: '/pdf-crop/', label: 'Crop', icon: Crop },
  { href: '/pdf-page-remover/', label: 'Remove', icon: Trash2 },
  { href: '/pdf-page-reorder/', label: 'Reorder', icon: ArrowUpDown },
  { href: '/pdf-watermark/', label: 'Watermark', icon: Stamp },
  { href: '/pdf-page-numbers/', label: 'Numbers', icon: Hash },
  { href: '/pdf-protect/', label: 'Protect', icon: Lock },
  { href: '/pdf-unlock/', label: 'Unlock', icon: Unlock },
  { href: '/pdf-metadata/', label: 'Metadata', icon: Info },
  { href: '/pdf-organizer/', label: 'Organize', icon: Grid3x3 },
  { href: '/pdf-redact/', label: 'Redact', icon: EyeOff },
  { href: '/pdf-compare/', label: 'Compare', icon: GitCompare },
  { href: '/pdf-to-markdown/', label: 'Markdown', icon: FileText },
  { href: '/pdf-extract-pages/', label: 'Extract', icon: Scissors },
  { href: '/pdf-add-text/', label: 'Add Text', icon: Type },
];

export default function PdfToolNavRail({ activeHref }: { activeHref: string }) {
  return (
    <nav
      className="w-16 sm:w-20 bg-indigo-950 dark:bg-indigo-950 flex flex-col items-center py-2 shrink-0 overflow-y-auto"
      style={{ scrollbarWidth: 'none' }}
    >
      {ALL_TOOLS.map((tool) => {
        const Icon = tool.icon;
        const isActive = tool.href === activeHref;
        return (
          <Link
            key={tool.href}
            href={tool.href}
            // prefetch = true (default) — Next.js prefetches the tool page on hover/focus for instant navigation
            // replace = false (default) — keep the back button working
            className={`flex flex-col items-center gap-1 w-full py-2 px-1 border-l-2 transition-colors no-underline ${
              isActive
                ? 'bg-primary/30 border-primary text-white'
                : 'border-transparent text-white/60 hover:text-white hover:bg-white/10'
            }`}
            title={tool.label}
            aria-current={isActive ? 'page' : undefined}
          >
            <Icon className="h-4 w-4" />
            <span className="text-[8px] sm:text-[9px] font-semibold text-center leading-tight">
              {tool.label}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
