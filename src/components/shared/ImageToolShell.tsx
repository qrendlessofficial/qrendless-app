'use client';

import { useState, useRef, useEffect, useLayoutEffect } from 'react';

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
import { usePathname } from 'next/navigation';
import { clearImageHandoff, getImageHandoffSync, type HandoffPreview } from '@/lib/image-handoff';
import {
  FileImage, Image as ImageIcon, Settings2, Globe,
  ArrowLeft, Download, ArrowRightLeft, Gauge,
  Crop, RotateCw, FlipHorizontal, Boxes, Aperture, Grid3x3,
  Contrast, ZoomIn, Brush, FileText, Layers, Eye, Lock, Shield, Camera,
} from '@/components/shared/sprite-icons';
import ContentPageShell from '@/components/shared/ContentPageShell';
import ImageToolNavRail from '@/components/shared/ImageToolNavRail';
import ImageCarryOverWorkspace from '@/components/shared/ImageCarryOverWorkspace';
import {
  exitDashboardMode,
  getImageDashboard,
  IMAGE_DASH_EVENT,
  markDashboardEntry,
  peekRailArrival,
  resolveDashboardArrival,
  setImageDashboard,
} from '@/lib/image-dashboard';
import {
  FeatureList,
  HowItWorksSteps,
  RelatedToolGrid,
  ToolFaq,
  UseCaseList,
} from '@/components/shared/ToolLanding';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

type ImageToolShellProps = {
  title: string;
  /** Tool glyph rendered inside the brand tile beside the H1 (Blueprint Bench title bar). Defaults to the image mark. */
  icon?: ComponentType<{ className?: string }>;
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
  /** Format list shown under the dropzone label (mono line). Defaults to the
      shared site-wide string — existing tools never pass it, so their pages
      render byte-identical markup. */
  dropzoneFormats?: string;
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
export const DEFAULT_RELATED_TOOLS = [
  { icon: Gauge, name: 'Image Compressor', desc: 'Shrink to an exact KB', href: '/image-compressor/' },
  { icon: ArrowRightLeft, name: 'Image Converter', desc: 'JPG, PNG, WebP, TIFF…', href: '/image-converter/' },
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
  icon: TitleIcon,
  onDrop, onDragOver, onDragLeave, onFileInput,
  accept = 'image/*', multiple = false,
  dropzoneLabel = 'Drop an image, click to browse, or paste',
  dropzoneFormats = 'PNG · JPEG · WebP · GIF · BMP · processed locally, never uploaded',
  originalDims, originalSize, fileName,
  leftPane, rightPane,
  seoTitle: _seoTitle, seoDescription: _seoDesc,
  features, howItWorks, useCases, faqs, guideContent, relatedTools, quickDownload,
  demoImage,
}: ImageToolShellProps) {
  // Current path — used to exclude this tool from the unified "More Free
  // Image Tools" grid, to derive prev/next neighbours, and to highlight the
  // active tool in the image tools sidebar rail (PDF-workspace parity).
  const pathname = usePathname();
  // Trailing-slash href for the nav rail (routes are defined with slashes).
  const activeHref = pathname.endsWith('/') ? pathname : `${pathname}/`;
  // ── Dashboard mode ('imgDash' sessionStorage flag — session-gated). The
  // sidebar belongs to a dashboard SESSION that only starts when the user
  // loads an image. resolveDashboardArrival() decides per mount:
  //   • Rail tool-link hop (one-shot 'imgDashNav' marker) → session continues:
  //     the rail stays open and the main area shows a SMALL "add image" upload
  //     box (or re-adopts the carried image) instead of the landing.
  //   • Reload / browser back-forward on a session history entry → session
  //     continues the same way.
  //   • Direct URL access, hub / SiteNav / related-tool links, crawlers →
  //     landing always (stale flags are cleared — SSR markup untouched).
  //   • Closing the rail without a carried image exits the session (Back =
  //     handleShellReset does the same).
  const [dashMode, setDashMode] = useState(false);
  // Layout effect: sync before first paint (no landing flash when arriving
  // via the rail) — isomorphic wrapper keeps SSR happy.
  const useDashSyncEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;
  useDashSyncEffect(() => {
    // Mount-time session resolution (consumes the one-shot rail marker,
    // marks/clears session state). Event re-syncs below read the flag only —
    // they never re-consume the marker.
    const arrived = resolveDashboardArrival();
    const sync = () => {
      if (!hasImage) setDashMode(getImageDashboard());
    };
    if (!hasImage) setDashMode(arrived);
    window.addEventListener(IMAGE_DASH_EVENT, sync);
    return () => window.removeEventListener(IMAGE_DASH_EVENT, sync);
  }, [hasImage]);
  // A workspace with a loaded image IS the dashboard: publish that state so
  // EVERY tool-switch affordance (rail links, SiteNav "Image Tools" dropdown,
  // related-tool links, back/forward) lands the target tool in its workspace
  // with the carried image — never the marketing landing + fresh upload box.
  // The history-entry marker keeps reload / back-forward inside the session.
  // Cleared again by handleShellReset (Back = leaving the dashboard flow).
  useEffect(() => {
    if (hasImage) {
      setImageDashboard(true);
      markDashboardEntry();
    }
  }, [hasImage]);

  // ── Carry-over frame (dashboard rail hop — ImageCarryOverWorkspace) ──
  // While the target tool re-adopts the carried image after a sidebar switch,
  // this frame keeps the workspace visually OPEN (rail + carried image +
  // settings skeleton) instead of flashing the upload box — the page reads as
  // "only the settings section changed to the new tool". Rail hops only:
  // peekRailArrival() is an in-memory stamp the nav rail sets at click time;
  // reloads and direct visits get a fresh module, so they can never take the
  // instant path (and dashMode below double-checks the session anyway).
  const [carryOver, setCarryOver] = useState<HandoffPreview | null>(null);
  useDashSyncEffect(() => {
    if (!hasImage && peekRailArrival()) {
      const p = getImageHandoffSync();
      if (p) setCarryOver(p);
    }
    // (deps intentionally empty: one-shot mount-time read)
  }, []);
  // Failsafes — never a stuck skeleton: adoption completes (hasImage flips and
  // the real workspace branch takes over), the blob fails to render (img
  // onError), or adoption stalls (timeout → normal dashboard upload box).
  useEffect(() => {
    if (!carryOver) return;
    const t = window.setTimeout(() => setCarryOver(null), 3000);
    return () => window.clearTimeout(t);
  }, [carryOver]);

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
  // Back/reset = the user is DONE with the carried image: drop the handoff
  // AND the whole dashboard session (flag + history-entry marker) so no other
  // image tool adopts it afterwards and the next visit shows the normal full
  // landing (fresh upload flow).
  const handleShellReset = () => {
    clearImageHandoff();
    exitDashboardMode();
    onReset();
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
        {!hasImage && !dashMode && (<>
        {/* ═══════════════════════════════════════════════════════════════════
            PREMIUM UPLOAD SECTION (hero + stats bar removed — same as Image Resizer)
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-background scroll-mt-14" id="tool">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-4 sm:py-5">
            {/* Title bar — Blueprint Bench parity: brand icon tile beside the H1 */}
            <div className="mb-3 flex items-center gap-3.5 sm:mb-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground sm:h-11 sm:w-11">
                {TitleIcon ? <TitleIcon className="h-5 w-5" /> : <FileImage className="h-5 w-5" />}
              </div>
              <h1 className="max-w-4xl text-left text-2xl font-bold leading-[1.15] tracking-[-0.025em] text-foreground sm:text-3xl">
                {title}
              </h1>
            </div>

            <div className="w-full">
              {/* Upload box — reference design: flat dashed surface, soft icon
                  tile with signal-orange line glyph, bold label, mono format
                  line, mono tip below. Same handlers/ref/contract as before. */}
              <div
                onDrop={onDrop}
                onDragOver={onDragOver}
                onDragLeave={onDragLeave}
                onClick={() => fileInputRef.current?.click()}
                className="group relative cursor-pointer overflow-hidden rounded-xl border-2 border-dashed border-border bg-white dark:bg-card shadow-sm px-6 py-14 text-center transition-colors duration-200 hover:border-primary/60 sm:px-10 sm:py-16"
                role="button"
                tabIndex={0}
                aria-label="Upload image: click, drag and drop, or paste from clipboard"
              >
                <input ref={fileInputRef} type="file" accept={accept} multiple={multiple} onChange={onFileInput} className="hidden" />

                {/* Icon tile — soft surface, signal-orange line glyph */}
                <div className="inline-flex items-center justify-center rounded-xl border border-border bg-background p-4 transition-transform duration-200 group-hover:scale-105">
                  <ImageIcon className="h-9 w-9 text-signal" />
                </div>

                <h3 className="mt-4 mb-2.5 text-xl font-bold leading-snug tracking-[-0.01em] text-foreground sm:text-2xl">
                  {dropzoneLabel}
                </h3>

                <p className="font-mono text-xs text-muted-foreground sm:text-sm">
                  {dropzoneFormats}
                </p>
              </div>

            </div>
          </div>
        </section>

        {/* Demo image section (optional — same canonical position as
            GeneratorToolShell: right after the upload/tool section) */}
        {demoImage}

        {/* FEATURES — "Why Choose Us" with SEO heading (unified rows, no boxes) */}
        <FeatureList
          title={`The Best Free ${title}`}
          sub="100% browser-based, no signup, no watermark. Your images never leave your device. Free forever — resize, edit, and download unlimited images."
          features={features}
          band="light"
        />

        {/* HOW IT WORKS — unified numbered user-guide steps */}
        <HowItWorksSteps
          title={`${title} in 3 Easy Steps`}
          sub="Upload, adjust, download. No software to install — works on any device, any browser."
          steps={(howItWorks ?? DEFAULT_HOW_IT_WORKS).map((s) => ({
            // Strip legacy inline numbering ("1. Upload …") — the unified
            // steps component renders its own mono numerals.
            title: s.title.replace(/^\d+\.\s*/, ''),
            desc: s.desc,
          }))}
          band="muted"
        />

        {/* USE CASES — unified rows */}
        <UseCaseList
          title={`${title} for Every Job`}
          sub={`From social media to email, web to print — ${title.toLowerCase()} handles every scenario.`}
          useCases={(useCases ?? DEFAULT_USE_CASES).map((u) => ({ icon: u.icon, title: u.name, desc: u.desc }))}
          band="light"
        />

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

        {/* MORE FREE IMAGE TOOLS — unified family grid (current tool excluded
            automatically via pathname; prev/next + chips included) */}
        {relatedTools ?? (
          <RelatedToolGrid
            title="More Free Image Tools"
            tools={DEFAULT_RELATED_TOOLS.map((t) => ({
              href: t.href,
              label: t.name,
              icon: t.icon,
              subtitle: t.desc,
            }))}
            currentHref={pathname}
            family="Image tools"
          />
        )}

        {/* FAQ — unified "Frequently Asked Questions" */}
        <ToolFaq
          title="Frequently Asked Questions"
          sub={`Everything you need to know about ${title.toLowerCase()}.`}
          faqs={faqs}
          band="light"
        />

        {/* FINAL CTA — LAST SECTION (before footer) */}
        <section className="relative scroll-clip bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12 text-center">
            <h2 className="text-lg sm:text-2xl font-bold text-white mb-2">Ready to try {title}?</h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-md mx-auto">Free, no signup, no watermark. 100% in your browser.</p>
            <a href="#tool" className="inline-flex items-center gap-1.5 px-5 py-2.5 min-h-[44px] sm:min-h-0 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg no-underline">
              <FileImage className="h-4 w-4" /> Start Now
            </a>
          </div>
        </section>

        <PremiumFooter />
        </>)}

        {/* ═══════════════════════════════════════════════════════════════════
            DASHBOARD MODE (arrived via the image nav rail — 'imgDash' flag):
            the rail STAYS OPEN and the main area shows a SMALL "add image"
            upload box — same-to-same as the PDF family's add-more box. No
            marketing sections, no footer: the user switches between image
            tools without the dashboard ever closing. Closing the rail (toggle
            / backdrop / ✕) clears the flag and returns the normal landing.
            Direct visits never reach this branch — SSR/SEO markup untouched. */}
        {!hasImage && dashMode && !carryOver && (
          <div className="flex w-full flex-1 min-h-0" style={{ height: 'calc(100dvh - 57px)' }}>
            <ImageToolNavRail activeHref={activeHref} />
            <section className="min-w-0 flex-1 overflow-y-auto bg-background" id="tool">
              <div className="px-4 py-6 sm:px-6 sm:py-8">
                {/* Compact title bar — same brand tile as the landing */}
                <div className="mb-4 flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                    {TitleIcon ? <TitleIcon className="h-5 w-5" /> : <FileImage className="h-5 w-5" />}
                  </div>
                  <h1 className="text-xl font-bold tracking-[-0.025em] text-foreground sm:text-2xl">{title}</h1>
                </div>
                {/* SMALL upload box — same visual language as the big landing
                    dropzone (dashed surface + signal glyph), compact, centered.
                    Same handlers/ref/accept/multiple contract — zero engine
                    changes, upload flow is byte-identical once a file lands. */}
                <div className="mx-auto w-full max-w-xl">
                  <div
                    onDrop={onDrop}
                    onDragOver={onDragOver}
                    onDragLeave={onDragLeave}
                    onClick={() => fileInputRef.current?.click()}
                    className="group relative cursor-pointer overflow-hidden rounded-xl border-2 border-dashed border-border bg-white shadow-sm px-6 py-10 text-center transition-colors duration-200 hover:border-primary/60 dark:bg-card"
                    role="button"
                    tabIndex={0}
                    aria-label="Upload image: click, drag and drop, or paste from clipboard"
                  >
                    <input ref={fileInputRef} type="file" accept={accept} multiple={multiple} onChange={onFileInput} className="hidden" />
                    <div className="inline-flex items-center justify-center rounded-xl border border-border bg-background p-3.5 transition-transform duration-200 group-hover:scale-105">
                      <ImageIcon className="h-7 w-7 text-signal" />
                    </div>
                    <h3 className="mt-3 mb-2 text-base font-bold leading-snug tracking-[-0.01em] text-foreground sm:text-lg">
                      {dropzoneLabel}
                    </h3>
                    <p className="font-mono text-[11px] text-muted-foreground sm:text-xs">
                      {dropzoneFormats}
                    </p>
                  </div>
                  <p className="mt-3 text-center text-[11px] text-muted-foreground">
                    Pick any tool from the sidebar — the dashboard stays open while you switch.
                  </p>
                </div>
              </div>
            </section>
          </div>
        )}

        {/* ═════════════════════════════════════════════════════════════════
            CARRY-OVER (dashboard rail hop): the workspace frame renders
            INSTANTLY with the carried image — nothing closes while switching
            tools, only the settings section swaps once this tool's own
            validated adoption lands (hasImage flips → real workspace below).
            Rail hops only; every other arrival path is untouched. */}
        {!hasImage && carryOver && dashMode && (
          <ImageCarryOverWorkspace
            activeHref={activeHref}
            title={title}
            handoff={carryOver}
            onImageError={() => setCarryOver(null)}
            onBack={handleShellReset}
          />
        )}

        {/* POST-UPLOAD: SPLIT-VIEW (section IS the split-view directly — no extra wrappers!
            Wrapped in a flex row with the image tools nav rail — same-to-same
            "all tools access sidebar + main preview + main settings" workspace
            layout as the PDF tools. Desktop: the rail pushes the workspace;
            mobile: the rail becomes a drawer. */}
        {hasImage && (
          <div className="flex w-full flex-1 min-h-0">
            <ImageToolNavRail activeHref={activeHref} />
            <section ref={rootRef} className={'img-settings-root relative flex-1 min-w-0 min-h-0 flex flex-col md:flex-row bg-background' + (settingsOpen ? ' drawer-open' : '')} id="tool">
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
            {/* LEFT PANE: preview on gradient bg — drop handlers live here so
                a new image can be swapped in by dropping it anywhere on the
                preview pane (replaces the removed add/replace bar). */}
            <div
              className="flex-1 min-h-0 flex flex-col relative overflow-hidden bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to"
              onDrop={onDrop}
              onDragOver={onDragOver}
              onDragLeave={onDragLeave}
            >
              <div className="pointer-events-none absolute -top-10 -left-10 w-40 h-40 rounded-full bg-white/10 blur-3xl hidden md:block" aria-hidden="true" />
              <div className="pointer-events-none absolute bottom-0 right-0 w-48 h-48 rounded-full bg-white/5 blur-3xl hidden md:block" aria-hidden="true" />
              <div className="flex-1 min-h-0 flex items-center justify-center p-1.5 sm:p-5 lg:p-7 relative z-10">
                {leftPane}
              </div>
              {/* SWAP-IN FILE INPUT — the visible "Add / replace image" bar was
                  removed by owner request (extra upload bar). The hidden input
                  keeps the upload contract (only mounted input while an image
                  is loaded) and drag & drop on the preview pane still swaps in
                  a new image via the shell's drop handlers. */}
              <input
                ref={fileInputRef}
                type="file"
                accept={accept}
                multiple={multiple}
                onChange={onFileInput}
                className="hidden"
                aria-hidden="true"
                tabIndex={-1}
              />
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
                <button type="button" onClick={handleShellReset} className="inline-flex items-center gap-1 px-2.5 py-1.5 sm:px-2.5 sm:py-1.5 rounded-lg text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors no-underline shrink-0"><ArrowLeft className="h-3.5 w-3.5" /> Back</button>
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
          </div>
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
