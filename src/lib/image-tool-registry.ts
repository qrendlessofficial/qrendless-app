/**
 * Image Tool Registry — the switchable tool list for the persistent image
 * dashboard (ImageDashboardHost).
 *
 * Owner rule: switching tools via the dashboard sidebar must NOT close the
 * dashboard — the frame (rail + carried image preview) stays mounted and only
 * the settings section swaps. The host mounts the selected tool's client IN
 * PLACE (dynamic import — no route change, no page remount, no landing flash).
 *
 * Every entry here maps 1:1 to the ImageToolNavRail list (same hrefs) and to
 * a real route page — the pages stay the SEO/SSR source of truth; the registry
 * only powers the in-session, client-side swap. Chunk prefetching warms every
 * client after the dashboard mounts so each first switch is instant; visited
 * clients stay mounted (hidden) so hopping back restores their settings state
 * with zero loading of any kind.
 *
 * Tools NOT listed here (the AI Image Upscaler — its TensorFlow graph is far
 * too heavy to bundle into every dashboard page) stay fully reachable: the
 * rail's click handler falls back to normal navigation for them, and the
 * session markers + handoff adoption open their dashboard exactly as before.
 */

import type { ComponentType } from 'react';

export type ImageToolModule = { default: ComponentType };

export type ImageToolDef = {
  /** Route slug, e.g. 'image-rotator' */
  slug: string;
  /** Canonical href (trailing slash — routes are defined with slashes) */
  href: string;
  /** Short rail label */
  label: string;
  /** Full tool title (carry-over skeleton + error card) */
  title: string;
  /** Dynamic import of the tool's client component (default export) */
  load: () => Promise<ImageToolModule>;
};

export const IMAGE_TOOLS: ImageToolDef[] = [
  { slug: 'image-resizer', href: '/image-resizer/', label: 'Resize', title: 'Image Resizer', load: () => import('@/app/image-resizer/ImageResizerClient') },
  { slug: 'bulk-image-resizer', href: '/bulk-image-resizer/', label: 'Bulk', title: 'Bulk Image Resizer', load: () => import('@/app/bulk-image-resizer/BulkImageResizerClient') },
  { slug: 'image-cropper', href: '/image-cropper/', label: 'Crop', title: 'Image Cropper', load: () => import('@/app/image-cropper/ImageCropperClient') },
  { slug: 'image-rotator', href: '/image-rotator/', label: 'Rotate', title: 'Image Rotator', load: () => import('@/app/image-rotator/ImageRotatorClient') },
  { slug: 'image-flipper', href: '/image-flipper/', label: 'Flip', title: 'Image Flipper', load: () => import('@/app/image-flipper/ImageFlipperClient') },
  { slug: 'image-border', href: '/image-border/', label: 'Border', title: 'Image Border', load: () => import('@/app/image-border/ImageBorderClient') },
  { slug: 'image-splitter', href: '/image-splitter/', label: 'Split', title: 'Image Splitter', load: () => import('@/app/image-splitter/ImageSplitterClient') },
  { slug: 'image-combiner', href: '/image-combiner/', label: 'Combine', title: 'Image Combiner', load: () => import('@/app/image-combiner/ImageCombinerClient') },
  { slug: 'image-collage', href: '/image-collage/', label: 'Collage', title: 'Image Collage', load: () => import('@/app/image-collage/ImageCollageClient') },
  { slug: 'image-watermark', href: '/image-watermark/', label: 'Mark', title: 'Image Watermark', load: () => import('@/app/image-watermark/ImageWatermarkClient') },
  { slug: 'image-to-blur', href: '/image-to-blur/', label: 'Blur', title: 'Image Blur', load: () => import('@/app/image-to-blur/ImageToBlurClient') },
  { slug: 'image-to-pixel', href: '/image-to-pixel/', label: 'Pixel', title: 'Pixel Art', load: () => import('@/app/image-to-pixel/ImageToPixelClient') },
  { slug: 'image-to-bw', href: '/image-to-bw/', label: 'B&W', title: 'B&W Converter', load: () => import('@/app/image-to-bw/ImageToBwClient') },
  { slug: 'image-to-oil-painting', href: '/image-to-oil-painting/', label: 'Oil', title: 'Oil Painting', load: () => import('@/app/image-to-oil-painting/ImageToOilPaintingClient') },
  { slug: 'image-to-pdf', href: '/image-to-pdf/', label: 'IMG→PDF', title: 'Image to PDF', load: () => import('@/app/image-to-pdf/ImageToPdfClient') },
  { slug: 'image-color-picker', href: '/image-color-picker/', label: 'Picker', title: 'Color Picker', load: () => import('@/app/image-color-picker/ImageColorPickerClient') },
  { slug: 'image-exif-viewer', href: '/image-exif-viewer/', label: 'EXIF', title: 'EXIF Viewer', load: () => import('@/app/image-exif-viewer/ExifViewerClient') },
  { slug: 'image-exif-remover', href: '/image-exif-remover/', label: 'Strip', title: 'EXIF Remover', load: () => import('@/app/image-exif-remover/ImageExifRemoverClient') },
  { slug: 'image-compressor', href: '/image-compressor/', label: 'Squeeze', title: 'Image Compressor', load: () => import('@/app/image-compressor/ImageCompressorClient') },
  { slug: 'image-converter', href: '/image-converter/', label: 'Convert', title: 'Image Converter', load: () => import('@/app/image-converter/ImageConverterClient') },
];

/** Registry lookup by canonical href (trailing slash tolerated). */
export function findImageToolByHref(href: string): ImageToolDef | null {
  if (!href) return null;
  const normalized = href.endsWith('/') ? href : `${href}/`;
  return IMAGE_TOOLS.find((t) => t.href === normalized) ?? null;
}

let prefetched = false;

/**
 * Warm every tool chunk once, off the critical path. Called by the dashboard
 * host after mount so the FIRST switch to any tool is instant (no network
 * wait). Import failures are swallowed — a failed prefetch only means the
 * first switch fetches on demand instead.
 */
export function prefetchAllImageTools(): void {
  if (typeof window === 'undefined' || prefetched) return;
  prefetched = true;
  const warm = () => {
    for (const tool of IMAGE_TOOLS) {
      try {
        void tool.load().catch(() => { /* on-demand fetch later */ });
      } catch {
        /* ignore */
      }
    }
  };
  const ric = (window as Window & { requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => void }).requestIdleCallback;
  if (typeof ric === 'function') ric(warm, { timeout: 2500 });
  else window.setTimeout(warm, 1200);
}
