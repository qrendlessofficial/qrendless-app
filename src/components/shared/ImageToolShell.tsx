'use client';

import { useState, useRef, useEffect } from 'react';

/**
 * ImageToolShell — shared split-view workspace layout for ALL image tools.
 *
 * Pattern: same as Image Resizer (gold standard):
 *   - Outer div: h-full overflow-hidden when image loaded (no page scroll)
 *   - Pre-upload: hero + stats + dropzone + marketing sections + footer
 *   - Post-upload: split-view (gradient left + white right) — section IS the container
 *   - PremiumFooter: inside {!hasImage} block (NOT rendered when image loaded)
 *
 * Usage:
 *   <ImageToolShell
 *     title="Image to Pixel Art"
 *     hasImage={!!originalUrl}
 *     onReset={handleReset}
 *     fileInputRef={fileInputRef}
 *     onDrop={handleDrop}
 *     onDragOver={handleDragOver}
 *     onDragLeave={handleDragLeave}
 *     onFileInput={handleFileInput}
 *     accept="image/*"
 *     originalDims={originalDims}
 *     originalSize={originalSize}
 *     fileName={originalFile?.name}
 *     leftPane={<...preview...>}
 *     rightPane={<...settings...>}
 *     seoTitle="..."
 *     seoDescription="..."
 *     canonical="https://qrendless.pro/image-to-pixel/"
 *     features={[...]}
 *     faqs={[...]}
 *   />
 */

import type { ReactNode, RefObject, ComponentType } from 'react';
import dynamic from 'next/dynamic';
import {
  FileImage, Settings2, Globe,
  ArrowLeft, ChevronDown, Download,
  Crop, RotateCw, FlipHorizontal, Boxes, Aperture, Grid3x3,
  Contrast, ZoomIn, Brush, FileText, Layers, Eye, Lock, Shield, Camera,
} from '@/components/shared/sprite-icons';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { Card, CardContent } from '@/components/ui/card';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

type ImageToolShellProps = {
  title: string;
  hasImage: boolean;
  onReset: () => void;
  fileInputRef: RefObject<HTMLInputElement>;
  onDrop: (e: React.DragEvent<HTMLDivElement>) => void;
  onDragOver: (e: React.DragEvent<HTMLDivElement>) => void;
  onDragLeave: (e: React.DragEvent<HTMLDivElement>) => void;
  onFileInput: (e: React.ChangeEvent<HTMLInputElement>) => void;
  accept?: string;
  multiple?: boolean;
  dropzoneLabel?: string;
  originalDims?: { width: number; height: number } | null;
  originalSize?: number;
  fileName?: string;
  leftPane: ReactNode;
  rightPane: ReactNode;
  seoTitle: string;
  seoDescription: string;
  features: { icon: ComponentType<{ className?: string }>; title: string; desc: string }[];
  howItWorks?: { icon: ComponentType<{ className?: string }>; title: string; desc: string }[];
  useCases?: { icon: ComponentType<{ className?: string }>; name: string; desc: string }[];
  faqs: { q: string; a: string }[];
  guideContent?: ReactNode;
  relatedTools?: ReactNode;
  /** Optional demo image section (ToolDemoImage) — rendered right after the
      upload/tool section, before Features (same canonical position as
      GeneratorToolShell). */
  demoImage?: ReactNode;
  /** Mobile-only quick action rendered at the bottom of the main image
      (preview) pane — mirrors the sidebar's primary download button so
      phones can save without opening the Settings drawer. Desktop (md+)
      never renders it. */
  quickDownload?: { label: string; onDownload: () => void; disabled?: boolean };
};

// Default 3-step "How It Works" — used when tool doesn't provide custom steps
const DEFAULT_HOW_IT_WORKS = [
  { icon: FileImage, title: '1. Upload Your Image', desc: 'Click the drop zone, drag and drop a file, or paste from your clipboard. JPG, PNG, WebP, GIF, and BMP all work. Your image stays on your device.' },
  { icon: Settings2, title: '2. Adjust Settings', desc: 'Use the controls to apply your desired effect. Live preview updates in real time. Every change is visible instantly — no waiting, no page reload.' },
  { icon: Download, title: '3. Download Result', desc: 'Click the download button to save the result. Choose PNG, JPG, WebP, or keep the original format. 100% free, no watermark, no signup.' },
];

// Default use cases — shown when tool doesn't provide custom use cases
const DEFAULT_USE_CASES = [
  { icon: Globe, name: 'Web & Social Media', desc: 'Prepare images for websites, blogs, and social media posts. Get the exact dimensions each platform requires.' },
  { icon: FileImage, name: 'Email & Messaging', desc: 'Shrink large photos to a friendly size before sending via email or chat. No more oversized attachments.' },
  { icon: Settings2, name: 'Batch Preparation', desc: 'Prepare multiple images at once for consistent sizing across your project or presentation.' },
  { icon: Download, name: 'Quick Downloads', desc: 'Process and download instantly. No waiting in a queue, no server round-trip, no upload time.' },
];

// All image tools — shown in the "More Free Image Tools" section by default
const DEFAULT_RELATED_TOOLS = [
  { icon: FileImage, name: 'Image Resizer', desc: 'Resize by pixels', href: '/image-resizer/' },
  { icon: Crop, name: 'Image Cropper', desc: 'Cut and trim photos', href: '/image-cropper/' },
  { icon: RotateCw, name: 'Image Rotator', desc: 'Rotate 90°, 180°, 270°', href: '/image-rotator/' },
  { icon: FlipHorizontal, name: 'Image Flipper', desc: 'Flip H or V', href: '/image-flipper/' },
  { icon: Boxes, name: 'Bulk Image Resizer', desc: 'Resize many at once', href: '/bulk-image-resizer/' },
  { icon: Aperture, name: 'Image Blur', desc: 'Soft or heavy blur', href: '/image-to-blur/' },
  { icon: Grid3x3, name: 'Pixel Art', desc: 'Retro pixelate effect', href: '/image-to-pixel/' },
  { icon: Contrast, name: 'B&W Converter', desc: 'Grayscale or threshold', href: '/image-to-bw/' },
  { icon: ZoomIn, name: 'Image Upscaler', desc: 'Enlarge 2x / 3x / 4x', href: '/image-upscaler/' },
  { icon: Brush, name: 'Oil Painting', desc: 'Artistic paint effect', href: '/image-to-oil-painting/' },
  { icon: FileText, name: 'Image to PDF', desc: 'Combine into PDF', href: '/image-to-pdf/' },
  { icon: Layers, name: 'Image Combiner', desc: 'Side by side or stacked', href: '/image-combiner/' },
  { icon: Eye, name: 'Color Picker', desc: 'Pick HEX, RGB, HSL', href: '/image-color-picker/' },
  { icon: Grid3x3, name: 'Image Collage', desc: 'Grid layout maker', href: '/image-collage/' },
  { icon: Lock, name: 'Image Watermark', desc: 'Add text watermark', href: '/image-watermark/' },
  { icon: Boxes, name: 'Image Border', desc: 'Add frame or border', href: '/image-border/' },
  { icon: Grid3x3, name: 'Image Splitter', desc: 'Split into grid pieces', href: '/image-splitter/' },
  { icon: Camera, name: 'EXIF Viewer', desc: 'View photo metadata', href: '/image-exif-viewer/' },
  { icon: Shield, name: 'EXIF Remover', desc: 'Strip GPS & metadata', href: '/image-exif-remover/' },
];

export default function ImageToolShell({
  title, hasImage, onReset, fileInputRef,
  onDrop, onDragOver, onDragLeave, onFileInput,
  accept = 'image/*', multiple = false,
  dropzoneLabel = 'Click, drop, or paste an image',
  originalDims, originalSize, fileName,
  leftPane, rightPane,
  seoTitle: _seoTitle, seoDescription: _seoDesc,
  features, howItWorks, useCases, faqs, guideContent, relatedTools, quickDownload,
  demoImage,
}: ImageToolShellProps) {
  // ── Mobile-only settings drawer (same tap-to-open / tap-to-close pattern
  // as PDF Watermark) ──
  // Below md: the preview owns the screen and a "Settings" pill (bottom
  // right) slides the settings pane in as a right-side drawer; the ✕ button
  // or the backdrop tap closes it. Desktop (md+) keeps the inline split view
  // and is completely untouched by the drawer CSS.
  const [settingsOpen, setSettingsOpen] = useState(false);
  // Instant drawer response: flip the drawer DOM synchronously in the tap
  // frame. React's async commit (measured ~40ms desktop dev; 100–300ms on
  // phones) must never delay the first animation frame. State stays the
  // source of truth — the re-render that follows writes the exact same
  // values, so DOM and state agree.
  const rootRef = useRef<HTMLElement | null>(null);
  const backdropRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const openSettingsNow = () => {
    if (rootRef.current) rootRef.current.classList.add('drawer-open');
    if (backdropRef.current) backdropRef.current.style.display = 'block';
    if (closeBtnRef.current) closeBtnRef.current.style.display = 'inline-flex';
    setSettingsOpen(true);
  };
  const closeSettingsNow = () => {
    if (rootRef.current) rootRef.current.classList.remove('drawer-open');
    if (backdropRef.current) backdropRef.current.style.display = 'none';
    if (closeBtnRef.current) closeBtnRef.current.style.display = 'none';
    setSettingsOpen(false);
  };
  // Auto-close whenever the workspace goes away (Back / reset / new upload flow)
  useEffect(() => {
    if (hasImage) return;
    if (rootRef.current) rootRef.current.classList.remove('drawer-open');
    if (backdropRef.current) backdropRef.current.style.display = 'none';
    if (closeBtnRef.current) closeBtnRef.current.style.display = 'none';
    setSettingsOpen(false);
  }, [hasImage]);
  return (
    <ContentPageShell>
      <div className={hasImage ? 'flex h-full flex-col overflow-hidden' : 'flex min-h-dvh flex-col'}>
        {!hasImage && (<>
        {/* ═══════════════════════════════════════════════════════════════════
            PREMIUM UPLOAD SECTION (hero + stats bar removed — same as Image Resizer)
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-background scroll-mt-14" id="tool">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-4 sm:py-5">
            <nav aria-label="Breadcrumb" className="mb-2.5 flex flex-wrap items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-muted-foreground sm:text-[11.5px]">
              <a href="/" className="no-underline transition-colors hover:text-foreground">Free Tools</a>
              <span aria-hidden="true">/</span>
              <span className="normal-case tracking-normal text-foreground">Image Tools</span>
              <span aria-hidden="true">/</span>
              <span className="normal-case tracking-normal text-foreground">{title}</span>
            </nav>
            <div className="mb-3 flex flex-wrap items-end justify-between gap-3 sm:mb-4">
              <div className="max-w-2xl">
                <h1 className="text-2xl font-bold leading-[1.15] tracking-[-0.025em] text-foreground sm:text-3xl">
                  {title}
                </h1>
                <p className="mt-1.5 text-[13px] leading-relaxed text-muted-foreground sm:text-sm">
                  Drop your image, apply the effect, download. 100% in your browser.
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-[10.5px] font-semibold text-muted-foreground">
                <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-primary" />
                Free · No upload · 100% browser-based
              </span>
            </div>

            <div className="max-w-3xl mx-auto">
              {/* UI REDESIGN 2026 — same handlers/ref/contract; dashed workshop
                  dropzone with dot-grid texture, hard-shadow icon tile & button,
                  mono format chips and a kbd paste hint. */}
              <div
                onDrop={onDrop}
                onDragOver={onDragOver}
                onDragLeave={onDragLeave}
                onClick={() => fileInputRef.current?.click()}
                className="group relative cursor-pointer overflow-hidden rounded-xl border-2 border-dashed border-border bg-card p-10 text-center transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/60 hover:shadow-[0_10px_30px_-12px_color-mix(in_oklab,var(--primary)_35%,transparent)] sm:p-14"
                style={{
                  backgroundImage: 'radial-gradient(color-mix(in oklab, var(--primary) 7%, transparent) 1px, transparent 1px)',
                  backgroundSize: '18px 18px',
                }}
                role="button"
                tabIndex={0}
                aria-label="Upload image: click, drag and drop, or paste from clipboard"
              >
                <input ref={fileInputRef} type="file" accept={accept} multiple={multiple} onChange={onFileInput} className="hidden" />

                {/* Icon tile — brand image mark mounted on a hard-shadow tile */}
                <div className="inline-flex items-center justify-center rounded-xl border-2 border-foreground/80 bg-background p-3 shadow-[3px_3px_0_0_color-mix(in_oklab,var(--foreground)_80%,transparent)] transition-transform duration-200 group-hover:scale-105 group-hover:rotate-2">
                  <svg viewBox="0 0 64 64" className="h-12 w-12 sm:h-14 sm:w-14" xmlns="http://www.w3.org/2000/svg">
                    <style>{`.s0{fill:#2c37c9}.s1{opacity:0.2}.s2{fill:#bb3053}.s3{fill:#1faaf4}.s4{fill:#FFFFFF}.s5{fill:#4F5D73}.s6{fill:#F5CF87}`}</style>
                    <g><circle className="s0" cx="32" cy="32" r="32"/></g>
                    <g className="s1">
                      <g><polygon className="s2" points="48,26 48,18 16,18 16,26 16,50 48,50"/></g>
                      <g><path className="s2" d="M48,14H16c-2.2,0-4,1.8-4,4v8v24c0,2.2,1.8,4,4,4h32c2.2,0,4-1.8,4-4V26v-8C52,15.8,50.2,14,48,14z"/></g>
                    </g>
                    <g>
                      <g><path className="s3" d="M16,50c-1.1,0-2-0.9-2-2V16c0-1.1,0.9-2,2-2h32c1.1,0,2,0.9,2,2v32c0,1.1-0.9,2-2,2H16z"/></g>
                      <g><path className="s4" d="M48,16v8v24H16V24v-8H48 M48,12H16c-2.2,0-4,1.8-4,4v8v24c0,2.2,1.8,4,4,4h32c2.2,0,4-1.8,4-4V24v-8C52,13.8,50.2,12,48,12L48,12z"/></g>
                    </g>
                    <g><rect x="16" y="44" className="s4" width="32" height="4"/></g>
                    <g><g><path className="s5" d="M14,44h34.9v-2.9c0,0-1.7-3-3.3-4.8c-1.2-1.4-2.9-1.8-4.5-0.1l-2.8,2.6l-6-7.6c-2.2-2.8-5.9-2.8-8.1,0L14,44z"/></g></g>
                    <g><circle className="s6" cx="40" cy="24" r="3"/></g>
                    <g><path className="s4" d="M48,16v8v24H16V24v-8H48 M48,12H16c-2.2,0-4,1.8-4,4v8v24c0,2.2,1.8,4,4,4h32c2.2,0,4-1.8,4-4V24v-8C52,13.8,50.2,12,48,12L48,12z"/></g>
                  </svg>
                </div>

                <h3 className="mt-4 mb-2 text-base font-bold leading-snug text-foreground sm:text-lg">
                  {dropzoneLabel}
                </h3>
                <p className="mx-auto mb-4 max-w-md text-xs leading-relaxed text-muted-foreground sm:text-sm">
                  Your image never leaves your device. You can also paste from clipboard with Ctrl+V (Cmd+V on Mac).
                </p>

                {/* Format chips — mono, uppercase, workshop-label style */}
                <div className="mb-4 flex flex-wrap items-center justify-center gap-1.5">
                  {['JPG', 'PNG', 'WebP', 'GIF', 'BMP'].map((fmt) => (
                    <span
                      key={fmt}
                      className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground transition-colors group-hover:border-primary/40 group-hover:text-foreground"
                    >
                      <span className="h-1 w-1 rounded-full bg-primary" />
                      {fmt}
                    </span>
                  ))}
                  <span className="ml-1 hidden items-center gap-1 text-[10px] font-semibold text-muted-foreground sm:inline-flex">
                    or paste
                    <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 text-[9.5px] font-semibold text-foreground">
                      Ctrl V
                    </kbd>
                  </span>
                </div>

                {/* Browse button — signature hard shadow + lift (visual only, whole box clickable) */}
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-5 py-2.5 text-xs font-bold text-primary-foreground shadow-[3px_3px_0_0_color-mix(in_oklab,var(--foreground)_80%,transparent)] transition-all duration-200 group-hover:-translate-y-0.5 group-hover:shadow-[4px_4px_0_0_color-mix(in_oklab,var(--foreground)_80%,transparent)] sm:text-sm">
                  <FileImage className="h-4 w-4" />
                  Browse Image
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Demo image section (optional — same canonical position as
            GeneratorToolShell: right after the upload/tool section) */}
        {demoImage}

        {/* FEATURES — "Why Choose Us" with SEO heading */}
        <section className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Why Choose Us</div>
              <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                The Best Free {title}
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                100% browser-based, no signup, no watermark. Your images never leave your device. Free forever — resize, edit, and download unlimited images.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 max-w-5xl mx-auto">
              {features.map((f) => { const Icon = f.icon; return (
                <Card key={f.title} className="border-border/40 hover:border-border/80 transition-all h-full">
                  <CardContent className="p-4 sm:p-5">
                    <div className="inline-flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl bg-primary/10 text-primary mb-3">
                      <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
                    </div>
                    <h3 className="text-sm sm:text-base font-bold text-foreground mb-1.5">{f.title}</h3>
                    <p className="text-[11px] sm:text-xs text-muted-foreground leading-relaxed">{f.desc}</p>
                  </CardContent>
                </Card>
              ); })}
            </div>
          </div>
        </section>

        {/* HOW IT WORKS — 3-step guide */}
        <section className="bg-muted/20 scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">How It Works</div>
              <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                {title} in 3 Easy Steps
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                Upload, adjust, download. No software to install — works on any device, any browser.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 max-w-5xl mx-auto">
              {(howItWorks ?? DEFAULT_HOW_IT_WORKS).map((step, i) => {
                const Icon = step.icon;
                return (
                  <Card key={i} className="border-border/40">
                    <CardContent className="p-4 sm:p-5">
                      <div className="inline-flex h-9 w-9 sm:h-11 sm:w-11 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm mb-2 sm:mb-3">
                        <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
                      </div>
                      <h3 className="text-xs sm:text-sm font-bold text-foreground mb-1">{step.title}</h3>
                      <p className="text-[10px] sm:text-[11px] text-muted-foreground leading-relaxed">{step.desc}</p>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        {/* USE CASES — "{title} for Every Job" */}
        <section className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Use Cases</div>
              <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                {title} for Every Job
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                From social media to email, web to print — {title.toLowerCase()} handles every scenario.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 max-w-5xl mx-auto">
              {(useCases ?? DEFAULT_USE_CASES).map((uc) => {
                const Icon = uc.icon;
                return (
                  <Card key={uc.name} className="border-border/40 hover:border-border/80 transition-all h-full">
                    <CardContent className="p-4 sm:p-5">
                      <div className="inline-flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl bg-primary/10 text-primary mb-3">
                        <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
                      </div>
                      <h3 className="text-sm sm:text-base font-bold text-foreground mb-1.5">{uc.name}</h3>
                      <p className="text-[11px] sm:text-xs text-muted-foreground leading-relaxed">{uc.desc}</p>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        {/* COMPLETE GUIDE — long-form SEO article (optional, per-tool) */}
        {guideContent && (
          <section className="bg-muted/20 scroll-mt-14" aria-label={`Complete guide to ${title.toLowerCase()}`}>
            <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
              <div className="max-w-4xl mx-auto">
                <div className="text-center mb-5 sm:mb-8">
                  <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Complete Guide</div>
                  <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                    {title}: The Complete A-to-Z Guide
                  </h2>
                </div>
                <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-bold prose-headings:tracking-[-0.03em] prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-li:text-muted-foreground prose-li:leading-relaxed prose-strong:text-foreground">
                  {guideContent}
                </article>
              </div>
            </div>
          </section>
        )}

        {/* MORE FREE IMAGE TOOLS — default grid (or custom relatedTools prop) */}
        {relatedTools ?? (
          <section className="bg-muted/20 scroll-mt-14">
            <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
              <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Related Image Tools</div>
                <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                  More Free Image Tools
                </h2>
                <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                  All free, all browser-based. Pick the right tool for the job.
                </p>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 max-w-5xl mx-auto">
                {DEFAULT_RELATED_TOOLS.map((t) => {
                  const Icon = t.icon;
                  return (
                    <a key={t.href} href={t.href} className="group no-underline">
                      <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                        <CardContent className="p-4 text-center">
                          <Icon className="h-6 w-6 mx-auto text-primary mb-2" />
                          <h3 className="text-xs sm:text-sm font-bold text-foreground">{t.name}</h3>
                          <p className="text-[10px] text-muted-foreground mt-1">{t.desc}</p>
                        </CardContent>
                      </Card>
                    </a>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* FAQ */}
        <section className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">FAQ</div>
              <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                Frequently Asked Questions
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                Everything you need to know about {title.toLowerCase()}.
              </p>
            </div>
            <div className="max-w-3xl mx-auto">
              <div className="space-y-2">
                {faqs.map((item, i) => (
                  <details key={i} className="group rounded-lg border border-border/40 bg-card p-3 sm:p-4 hover:border-border/80 transition-colors">
                    <summary className="cursor-pointer list-none flex items-start justify-between gap-3">
                      <span className="text-sm sm:text-base font-semibold text-foreground flex-1">{item.q}</span>
                      <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5 group-open:rotate-180 transition-transform" />
                    </summary>
                    <p className="mt-2 text-[13px] sm:text-sm text-muted-foreground leading-relaxed">{item.a}</p>
                  </details>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* FINAL CTA — LAST SECTION (before footer) */}
        <section className="relative scroll-clip bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12 text-center">
            <h2 className="text-lg sm:text-2xl font-bold text-white mb-2">Ready to try {title}?</h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-md mx-auto">Free, no signup, no watermark. 100% in your browser.</p>
            <a href="#tool" className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg no-underline">
              <FileImage className="h-4 w-4" /> Start Now
            </a>
          </div>
        </section>

        <PremiumFooter />
        </>)}

        {/* POST-UPLOAD: SPLIT-VIEW (section IS the split-view directly — no extra wrappers!) */}
        {hasImage && (
          <section ref={rootRef} className={'img-settings-root flex-1 min-h-0 flex flex-col md:flex-row bg-background' + (settingsOpen ? ' drawer-open' : '')} id="tool">
            {/* Scoped style: mobile-only right-side settings drawer — identical
                pattern to the PDF Watermark tool. Desktop (md+) ignores every
                rule below (all scoped inside the max-width media query). */}
            <style>{`
              @media (max-width: 767px) {
                .img-settings-root .img-settings-pane {
                  position: fixed !important;
                  top: 57px !important;
                  right: 0 !important;
                  left: auto !important;
                  bottom: auto !important;
                  width: min(85vw, 360px) !important;
                  height: calc(100dvh - 57px) !important;
                  max-height: calc(100dvh - 57px) !important;
                  border-top: 0 !important;
                  border-left: 1px solid rgba(0, 0, 0, 0.12) !important;
                  z-index: 190 !important;
                  transform: translateX(105%) !important;
                  transition: transform 0.2s cubic-bezier(0.22, 1, 0.36, 1) !important;
                  will-change: transform !important;
                  box-shadow: -10px 0 34px rgba(0, 0, 0, 0.28) !important;
                }
                .img-settings-root.drawer-open .img-settings-pane { transform: translateX(0) !important; }
                .img-settings-root .img-settings-scroll { -webkit-overflow-scrolling: touch !important; overscroll-behavior: contain !important; }
                .img-drawer-backdrop { animation: imgBackdropIn 0.15s ease both; will-change: opacity; }
              }
              @keyframes imgBackdropIn { from { opacity: 0; } to { opacity: 1; } }
            `}</style>
            {/* NOTE: no title/Back header above the preview (removed by design) —
                the preview section is clean like Image Resizer. Title + Back live
                only in the settings sidebar (desktop) / settings drawer (mobile). */}
            {/* LEFT PANE: preview on gradient bg */}
            <div className="flex-1 min-h-0 flex flex-col relative overflow-hidden bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
              <div className="pointer-events-none absolute -top-10 -left-10 w-40 h-40 rounded-full bg-white/10 blur-3xl hidden md:block" aria-hidden="true" />
              <div className="pointer-events-none absolute bottom-0 right-0 w-48 h-48 rounded-full bg-white/5 blur-3xl hidden md:block" aria-hidden="true" />
              <div className="flex-1 min-h-0 flex items-center justify-center p-1.5 sm:p-5 lg:p-7 relative z-10">
                {leftPane}
              </div>
              {/* Info bar — hidden on mobile for cleaner canvas (Picsart-style) */}
              <div className="shrink-0 relative z-10 px-3 sm:px-5 lg:px-7 pb-3 sm:pb-5 hidden md:block">
                <div className="flex flex-wrap items-center justify-center gap-2 text-[10px] sm:text-xs">
                  {originalDims && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-white/10 border border-white/15 px-2.5 py-1 text-white/85">
                      <span className="opacity-70">Original:</span>
                      <span className="font-bold tabular-nums">{originalDims.width}×{originalDims.height}</span>
                      {originalSize != null && <><span className="opacity-60">·</span><span className="tabular-nums">{formatBytes(originalSize)}</span></>}
                    </span>
                  )}
                  {fileName && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-white/10 border border-white/15 px-2.5 py-1 text-white/85 truncate max-w-[200px]">
                      <FileImage className="h-3 w-3 shrink-0" />
                      <span className="truncate">{fileName}</span>
                    </span>
                  )}
                </div>
              </div>

              {/* Mobile-only quick download — bottom of the main image.
                  Desktop (md+) is untouched: Download lives in the settings
                  sidebar sticky bar. */}
              {quickDownload && (
                <div
                  className="shrink-0 relative z-10 px-4 pt-1 md:hidden"
                  style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
                >
                  <button
                    type="button"
                    onClick={quickDownload.onDownload}
                    disabled={quickDownload.disabled}
                    className="w-full h-11 inline-flex items-center justify-center gap-2 rounded-xl bg-white text-slate-900 text-sm font-bold shadow-lg active:scale-[0.98] transition-transform disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100"
                    aria-label={quickDownload.label}
                  >
                    <Download className="h-4 w-4" aria-hidden="true" />
                    {quickDownload.label}
                  </button>
                </div>
              )}
            </div>
            {/* RIGHT PANE: settings on white bg — becomes a tap-to-open /
                tap-to-close right drawer on mobile (see scoped style above) */}
            <div className="img-settings-pane md:w-[40%] xl:w-[40%] min-h-0 flex flex-col bg-background border-t-0 md:border-t-0 md:border-l border-border/40 rounded-none md:rounded-none shadow-2xl md:shadow-none relative z-10 md:z-auto">
              {/* Sticky header — compact on mobile for thumb-zone reachability */}
              <div className="shrink-0 border-b border-border/40 px-3 py-2 sm:px-5 sm:py-3 flex items-center justify-between bg-background/95 backdrop-blur-sm md:rounded-none">
                <div className="flex items-center gap-1.5 min-w-0">
                  <FileImage className="h-4 w-4 text-primary shrink-0" />
                  <span className="text-xs sm:text-sm font-bold text-foreground truncate">{title}</span>
                </div>
                <button type="button" onClick={onReset} className="inline-flex items-center gap-1 px-2.5 py-1.5 sm:px-2.5 sm:py-1.5 rounded-lg text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors no-underline shrink-0"><ArrowLeft className="h-3.5 w-3.5" /> Back</button>
              </div>
              {/* File info badge — hidden on mobile (info is in header, cleaner panel) */}
              {fileName && (
                <div className="shrink-0 px-4 sm:px-5 py-2 border-b border-border/40 bg-muted/30 hidden md:block">
                  <div className="flex items-center gap-2 text-[10px] sm:text-xs text-muted-foreground min-w-0">
                    <FileImage className="h-3.5 w-3.5 shrink-0 text-primary/80" />
                    <span className="font-semibold text-foreground truncate">{fileName}</span>
                    {originalDims && <><span className="opacity-60 shrink-0">·</span><span className="tabular-nums shrink-0">{originalDims.width}×{originalDims.height}</span></>}
                    {originalSize != null && <><span className="opacity-60 shrink-0">·</span><span className="tabular-nums shrink-0">{formatBytes(originalSize)}</span></>}
                  </div>
                </div>
              )}
              {/* Scrollable settings — Picsart-style bottom sheet: compact, thumb-friendly, scrollable */}
              <div ref={(el) => { (window as { __settingsScrollRef?: HTMLDivElement }).__settingsScrollRef = el ?? undefined; }} className="img-settings-scroll flex-1 min-h-0 overflow-y-auto overscroll-contain p-3 sm:p-5 space-y-3 sm:space-y-5 text-sm" style={{ WebkitOverflowScrolling: 'touch' }}>
                {rightPane}
              </div>
            </div>

            {/* ── Mobile-only settings drawer controls (same pattern as PDF
                Watermark — desktop md+ untouched; all fixed, md:hidden) ── */}
            <div
              ref={backdropRef}
              className="img-drawer-backdrop md:hidden fixed inset-0 top-[57px] z-[180] bg-black/45"
              style={{ display: settingsOpen ? 'block' : 'none' }}
              onClick={closeSettingsNow}
              aria-hidden="true"
            />
            <button
              ref={closeBtnRef}
              type="button"
              onClick={closeSettingsNow}
              className="md:hidden fixed top-[68px] right-3 z-[200] inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/95 dark:bg-slate-800/95 text-slate-700 dark:text-slate-200 shadow-lg border border-slate-200 dark:border-slate-700"
              style={{ display: settingsOpen ? 'inline-flex' : 'none' }}
              aria-label="Close settings panel"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18M6 6l12 12" /></svg>
            </button>
            <button
              type="button"
              onClick={openSettingsNow}
              aria-expanded={settingsOpen}
              aria-label="Open settings panel"
              className="md:hidden fixed bottom-24 right-4 z-[80] inline-flex h-11 items-center gap-2 rounded-full bg-primary pl-4 pr-5 text-sm font-bold text-primary-foreground shadow-xl active:scale-95 transition-transform"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><line x1="4" y1="6" x2="20" y2="6" /><circle cx="9" cy="6" r="2.2" /><line x1="4" y1="12" x2="20" y2="12" /><circle cx="15" cy="12" r="2.2" /><line x1="4" y1="18" x2="20" y2="18" /><circle cx="7" cy="18" r="2.2" /></svg>
              Settings
            </button>
          </section>
        )}
      </div>
    </ContentPageShell>
  );
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
