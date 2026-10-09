'use client';

import { useState } from 'react';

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
  Upload, Star, Shield, Zap, Globe, FileImage,
  ArrowLeft, ChevronDown, ChevronUp, Download,
} from 'lucide-react';
import { ScrollFadeSection } from '@/components/ui/scroll-fade-section';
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
  faqs: { q: string; a: string }[];
  relatedTools?: ReactNode;
};

export default function ImageToolShell({
  title, hasImage, onReset, fileInputRef,
  onDrop, onDragOver, onDragLeave, onFileInput,
  accept = 'image/*', multiple = false,
  dropzoneLabel = 'Click, drop, or paste an image',
  originalDims, originalSize, fileName,
  leftPane, rightPane,
  seoTitle: _seoTitle, seoDescription: _seoDesc,
  features, faqs, relatedTools,
}: ImageToolShellProps) {
  // Picsart-style expandable bottom sheet (mobile only)
  const [settingsExpanded, setSettingsExpanded] = useState(false);
  return (
    <ContentPageShell>
      <div className={hasImage ? 'flex h-full flex-col overflow-hidden' : 'flex min-h-dvh flex-col'}>
        {!hasImage && (<>
        {/* HERO */}
        <ScrollFadeSection className="relative scroll-clip bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
          <div className="relative z-10 px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-6 sm:py-10 lg:py-14">
            <div className="text-center max-w-3xl mx-auto">
              <div className="flex justify-center mb-2 sm:mb-3">
                <div className="flex items-center gap-1.5 sm:gap-2 rounded-full px-2.5 sm:px-4 py-1 sm:py-1.5 border border-white/[0.08]" style={{ backgroundColor: 'rgba(255,255,255,0.08)' }}>
                  <span className="flex items-center gap-1 text-[10px] sm:text-xs text-white/80 font-semibold"><Star className="h-2.5 w-2.5 sm:h-3 sm:w-3 text-amber-400" /> JPG · PNG · WebP · GIF</span>
                  <span className="w-px h-2.5 sm:h-3 bg-white/20" />
                  <span className="flex items-center gap-1 text-[10px] sm:text-xs text-emerald-300/90 font-semibold"><Zap className="h-2.5 w-2.5 sm:h-3 sm:w-3" /> No Watermark</span>
                </div>
              </div>
              <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-extrabold tracking-tight text-white leading-[1.1] mb-2 sm:mb-3">{title}</h1>
              <p className="text-xs sm:text-sm text-white/70 max-w-xl mx-auto leading-snug mb-3 sm:mb-4">{_seoDesc}</p>
              <div className="flex flex-wrap justify-center gap-2 sm:gap-2.5">
                <a href="#tool" className="inline-flex items-center gap-1.5 px-4 py-2 sm:px-6 sm:py-2.5 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline"><Upload className="h-4 w-4" /> Start Now</a>
              </div>
            </div>
          </div>
        </ScrollFadeSection>

        {/* STATS BAR */}
        <section className="bg-background">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-4 sm:py-6">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-4">
              {[
                { icon: Zap, label: 'Instant', detail: 'Real-time preview' },
                { icon: Shield, label: '100% Private', detail: 'No server upload' },
                { icon: Star, label: 'No Watermark', detail: 'Free forever' },
                { icon: Globe, label: 'Any Device', detail: 'Mac · Win · Mobile' },
              ].map((s) => { const Icon = s.icon; return (
                <div key={s.label} className="flex items-center gap-2 sm:gap-2.5 p-2 sm:p-3 rounded-lg bg-muted/30 border border-border/20">
                  <div className="inline-flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-md bg-muted/60 shrink-0"><Icon className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-muted-foreground" /></div>
                  <div className="min-w-0"><span className="text-[10px] sm:text-xs font-semibold text-foreground block leading-tight">{s.label}</span><span className="text-[8px] sm:text-[10px] text-muted-foreground/70 block leading-tight hidden sm:block">{s.detail}</span></div>
                </div>
              ); })}
            </div>
          </div>
        </section>

        {/* TOOL SECTION (pre-upload dropzone) */}
        <section className="bg-muted/20 scroll-mt-14" id="tool">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="max-w-3xl mx-auto">
              <Card className="border-border/40 shadow-sm">
                <CardContent className="p-4 sm:p-6">
                  <div onDrop={onDrop} onDragOver={onDragOver} onDragLeave={onDragLeave} onClick={() => fileInputRef.current?.click()} className="relative flex flex-col items-center justify-center min-h-[160px] rounded-lg border-2 border-dashed cursor-pointer transition-colors p-4 text-center border-primary/30 hover:border-primary hover:bg-primary/5 bg-gradient-to-br from-card to-muted/20">
                    <input ref={fileInputRef} type="file" accept={accept} multiple={multiple} onChange={onFileInput} className="hidden" />
                    <Upload className="h-10 w-10 text-primary mb-2" />
                    <p className="text-sm font-bold text-foreground mb-1">{dropzoneLabel}</p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        {/* FEATURES */}
        <section className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 max-w-5xl mx-auto">
              {features.map((f) => { const Icon = f.icon; return (
                <Card key={f.title} className="border-border/40 hover:border-border/80 transition-all h-full"><CardContent className="p-4 sm:p-5"><div className="inline-flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl bg-primary/10 text-primary mb-3"><Icon className="h-4 w-4 sm:h-5 sm:w-5" /></div><h3 className="text-sm sm:text-base font-bold text-foreground mb-1.5">{f.title}</h3><p className="text-[11px] sm:text-xs text-muted-foreground leading-relaxed">{f.desc}</p></CardContent></Card>
              ); })}
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="bg-muted/20 scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="max-w-3xl mx-auto">
              <div className="space-y-2">
                {faqs.map((item, i) => (
                  <details key={i} className="group rounded-lg border border-border/40 bg-card p-3 sm:p-4 hover:border-border/80 transition-colors">
                    <summary className="cursor-pointer list-none flex items-start justify-between gap-3"><span className="text-xs sm:text-sm font-semibold text-foreground flex-1">{item.q}</span></summary>
                    <p className="mt-2 text-[11px] sm:text-xs text-muted-foreground leading-relaxed">{item.a}</p>
                  </details>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* FINAL CTA */}
        <section className="relative scroll-clip bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12 text-center">
            <h2 className="text-lg sm:text-2xl font-extrabold text-white mb-4">Ready to try {title}?</h2>
            <a href="#tool" className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg no-underline"><FileImage className="h-4 w-4" /> Start Now</a>
          </div>
        </section>

        {relatedTools}

        <PremiumFooter />
        </>)}

        {/* POST-UPLOAD: SPLIT-VIEW (section IS the split-view directly — no extra wrappers!) */}
        {hasImage && (
          <section className="flex-1 min-h-0 flex flex-col md:flex-row bg-background" id="tool">
            {/* LEFT PANE: preview on gradient bg */}
            <div className="md:flex-1 md:min-h-0 flex flex-col relative overflow-hidden bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to" style={{ minHeight: settingsExpanded ? '35vh' : '55vh', transition: 'min-height 0.3s ease' }}>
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
            </div>
            {/* RIGHT PANE: settings on white bg */}
            <div className="md:w-[40%] xl:w-[40%] min-h-0 flex flex-col bg-background border-t-0 md:border-t-0 md:border-l border-border/40 rounded-t-2xl md:rounded-none shadow-2xl md:shadow-none relative z-10 md:z-auto">
              {/* Drag handle — Picsart-style: tap to expand/collapse settings (mobile only) */}
              <button type="button" onClick={() => setSettingsExpanded(!settingsExpanded)} className="md:hidden shrink-0 flex items-center justify-center py-1.5 bg-background/95 backdrop-blur-sm rounded-t-2xl w-full" aria-label={settingsExpanded ? 'Collapse settings' : 'Expand settings'}>
                <div className='w-10 h-1 rounded-full bg-muted-foreground/30' />
              </button>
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
              <div ref={(el) => { (window as { __settingsScrollRef?: HTMLDivElement }).__settingsScrollRef = el ?? undefined; }} className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3 sm:p-5 space-y-3 sm:space-y-5 text-sm" style={{ WebkitOverflowScrolling: 'touch' }}>
                {rightPane}
              </div>
              {/* Bottom dock — iOS/Picsart-style fixed bottom bar (mobile only, thumb zone) */}
              <div className="md:hidden shrink-0 flex items-center justify-around gap-2 py-2 px-3 border-t border-border/20 bg-background/95 backdrop-blur-sm safe-bottom">
                <button type="button" onClick={onReset} className="flex flex-col items-center gap-0.5 px-3 py-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors" aria-label="Back">
                  <ArrowLeft className="h-4 w-4" />
                  <span className="text-[9px] font-medium">Back</span>
                </button>
                <button type="button" onClick={() => setSettingsExpanded(!settingsExpanded)} className="flex flex-col items-center gap-0.5 px-3 py-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors" aria-label={settingsExpanded ? 'Collapse' : 'Expand'}>
                  {settingsExpanded ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
                  <span className="text-[9px] font-medium">{settingsExpanded ? 'Less' : 'More'}</span>
                </button>
                <button type="button" onClick={() => { const ref = (window as { __settingsScrollRef?: HTMLDivElement }).__settingsScrollRef; if (ref) ref.scrollTo({ top: ref.scrollHeight, behavior: 'smooth' }); }} className="flex flex-col items-center gap-0.5 px-3 py-1 rounded-lg text-primary hover:bg-primary/10 transition-colors" aria-label="Go to download">
                  <Download className="h-4 w-4" />
                  <span className="text-[9px] font-medium">Export</span>
                </button>
              </div>
            </div>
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
