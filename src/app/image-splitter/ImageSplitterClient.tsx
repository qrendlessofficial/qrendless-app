'use client';
import { useState, useCallback, useRef, useEffect } from 'react';
import ImageToolShell from '@/components/shared/ImageToolShell';
import { Grid3x3, Zap, Shield, Star, Globe, Archive } from 'lucide-react';
import { Button } from '@/components/ui/button';
import JSZip from 'jszip';

/**
 * Image Splitter — split an image into a grid of pieces (popular for
 * Instagram 9-grid posts). 100% browser-based using Canvas + JSZip.
 *
 * For each cell (r, c) in the grid (rows × cols), create a canvas of size
 * (imgW/cols × imgH/rows), draw the source image at the correct offset
 * (source rect = (c*cellW, r*cellH, cellW, cellH)), export as PNG blob,
 * and bundle all blobs in a JSZip archive. Piece dimensions are capped to
 * 2048px on the longest side (mobile safety) — if any cell exceeds that,
 * the whole grid is scaled down proportionally.
 *
 * The left pane shows the original image with CSS grid lines overlaid so
 * the user can preview exactly how the image will be split before
 * downloading. The right pane shows the grid selector (2×2 / 3×3 / 4×4 /
 * 5×5) and a Download All (ZIP) button.
 *
 * All processing uses the HTML5 Canvas API + JSZip — no server upload,
 * no crash on large images (piece size capped to 2048px max side).
 * Canvas processing is wrapped in try/catch so any failure (tainted
 * canvas, OOM, etc.) is caught and surfaced as an inline error.
 */

const GRID_OPTIONS = [
  { n: 2 as const, pieces: 4, label: '2×2' },
  { n: 3 as const, pieces: 9, label: '3×3' },
  { n: 4 as const, pieces: 16, label: '4×4' },
  { n: 5 as const, pieces: 25, label: '5×5' },
];

const MAX_PIECE_SIDE = 2048;

export default function ImageSplitterClient() {
  const [originalUrl, setOriginalUrl] = useState<string | null>(null);
  const [originalFile, setOriginalFile] = useState<File | null>(null);
  const [originalDims, setOriginalDims] = useState<{ width: number; height: number } | null>(null);
  const [gridN, setGridN] = useState(3); // default 3×3
  const [pieceDims, setPieceDims] = useState<{ w: number; h: number } | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  const loadFile = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) return;
    if (file.size > 50 * 1024 * 1024) return; // 50 MB cap
    const url = URL.createObjectURL(file);
    setOriginalUrl(url);
    setOriginalFile(file);
    setPieceDims(null);
    setErrorMsg(null);
    const img = new Image();
    img.onload = () => {
      setOriginalDims({ width: img.naturalWidth, height: img.naturalHeight });
      imgRef.current = img;
    };
    img.onerror = () => {
      setOriginalUrl(null);
      setOriginalFile(null);
    };
    img.src = url;
  }, []);

  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) loadFile(e.target.files[0]);
  }, [loadFile]);
  const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (e.dataTransfer.files?.[0]) loadFile(e.dataTransfer.files[0]);
  }, [loadFile]);
  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => { e.preventDefault(); }, []);
  const handleDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => { e.preventDefault(); }, []);
  const handleReset = useCallback(() => {
    setOriginalUrl(null);
    setOriginalFile(null);
    setOriginalDims(null);
    setPieceDims(null);
    setErrorMsg(null);
    setGridN(3);
    if (fileInputRef.current) fileInputRef.current.value = '';
  }, []);

  // Compute piece dimensions (capped at 2048px max side) for display in rightPane
  useEffect(() => {
    if (!originalDims) { setPieceDims(null); return; }
    const timer = setTimeout(() => {
      try {
        const cellW = originalDims.width / gridN;
        const cellH = originalDims.height / gridN;
        const longest = Math.max(cellW, cellH);
        const scale = longest > MAX_PIECE_SIDE ? MAX_PIECE_SIDE / longest : 1;
        setPieceDims({
          w: Math.max(1, Math.floor(cellW * scale)),
          h: Math.max(1, Math.floor(cellH * scale)),
        });
      } catch {
        // Guard: any error → silently ignore
      }
    }, 100);
    return () => clearTimeout(timer);
  }, [originalDims, gridN]);

  const handleDownload = useCallback(async () => {
    if (!imgRef.current || !originalDims) return;
    setIsProcessing(true);
    setErrorMsg(null);
    try {
      const ow = originalDims.width;
      const oh = originalDims.height;
      const cellW = ow / gridN;
      const cellH = oh / gridN;
      // Cap piece size to 2048px max side
      const longest = Math.max(cellW, cellH);
      const scale = longest > MAX_PIECE_SIDE ? MAX_PIECE_SIDE / longest : 1;
      const outCellW = Math.max(1, Math.floor(cellW * scale));
      const outCellH = Math.max(1, Math.floor(cellH * scale));

      const zip = new JSZip();
      const baseName = originalFile?.name?.replace(/\.[^.]+$/, '') || 'image';
      const folder = zip.folder(baseName) ?? zip;

      for (let r = 0; r < gridN; r++) {
        for (let c = 0; c < gridN; c++) {
          const canvas = document.createElement('canvas');
          canvas.width = outCellW;
          canvas.height = outCellH;
          const ctx = canvas.getContext('2d');
          if (!ctx) continue;
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          // Source rect: (c*cellW, r*cellH, cellW, cellH) in image natural coords
          // Dest: full canvas (0,0,outCellW,outCellH)
          ctx.drawImage(
            imgRef.current,
            c * cellW, r * cellH, cellW, cellH,
            0, 0, outCellW, outCellH,
          );
          const blob = await new Promise<Blob | null>((res) =>
            canvas.toBlob(res, 'image/png'),
          );
          if (blob) {
            folder.file(`${baseName}-row${r}-col${c}.png`, blob);
          }
        }
      }

      const zipBlob = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(zipBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${baseName}-split-${gridN}x${gridN}.zip`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      // Guard: any error (tainted canvas, OOM, etc.) → show inline message
      setErrorMsg('Could not split image. Please try a different image or grid size.');
    } finally {
      setIsProcessing(false);
    }
  }, [originalDims, originalFile, gridN]);

  const hasImage = !!originalUrl;
  const pieces = gridN * gridN;
  const baseName = originalFile?.name?.replace(/\.[^.]+$/, '') || 'image';

  // Build grid overlay lines (CSS — vertical + horizontal dividers positioned by percentage)
  const gridLines: React.ReactNode[] = [];
  for (let i = 1; i < gridN; i++) {
    const pct = (i / gridN) * 100;
    gridLines.push(
      <div key={`v${i}`} aria-hidden="true" className="absolute top-0 bottom-0 w-px bg-white/80 shadow-[0_0_0_1px_rgba(0,0,0,0.4)]" style={{ left: `${pct}%` }} />,
    );
    gridLines.push(
      <div key={`h${i}`} aria-hidden="true" className="absolute left-0 right-0 h-px bg-white/80 shadow-[0_0_0_1px_rgba(0,0,0,0.4)]" style={{ top: `${pct}%` }} />,
    );
  }

  return (
    <ImageToolShell
      title="Image Splitter"
      hasImage={hasImage}
      onReset={handleReset}
      fileInputRef={fileInputRef}
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onFileInput={handleFileInput}
      accept="image/*"
      originalDims={originalDims}
      originalSize={originalFile?.size}
      fileName={originalFile?.name}
      seoTitle="Image Splitter"
      seoDescription="Split an image into grid pieces (2×2 to 5×5). Download all pieces as a ZIP for Instagram 9-grid posts. Live preview with grid lines. 100% browser-based, free."
      leftPane={
        originalUrl ? (
          <div className="relative inline-block max-w-full max-h-[45vh] md:max-h-[72vh]">
            <img
              src={originalUrl}
              alt="Original image with grid overlay preview"
              className="block max-w-full max-h-[45vh] md:max-h-[72vh] object-contain shadow-2xl ring-1 ring-black/10"
            />
            {/* Grid overlay (CSS — positioned by percentage so it scales with the rendered image) */}
            <div className="absolute inset-0 pointer-events-none">{gridLines}</div>
          </div>
        ) : (
          <Zap className="h-8 w-8 animate-spin text-white/80" />
        )
      }
      rightPane={<>
        <div>
          <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Grid Size</label>
          <div className="grid grid-cols-4 gap-2">
            {GRID_OPTIONS.map((o) => (
              <button
                key={o.n}
                type="button"
                onClick={() => setGridN(o.n)}
                className={`px-1 py-2 rounded-md transition-all border ${gridN === o.n ? 'bg-primary text-primary-foreground border-primary shadow-sm' : 'bg-muted/50 text-foreground hover:bg-muted border-border/40'}`}
              >
                <span className="text-xs font-bold block">{o.label}</span>
                <span className={`text-[9px] block mt-0.5 ${gridN === o.n ? 'text-primary-foreground/70' : 'text-muted-foreground/70'}`}>{o.pieces} pcs</span>
              </button>
            ))}
          </div>
        </div>

        {pieceDims && originalDims && (
          <div className="rounded-lg bg-muted/40 border border-border/40 p-3 space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-muted-foreground">Source image</span>
              <span className="font-bold tabular-nums text-foreground">{originalDims.width}×{originalDims.height}</span>
            </div>
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-muted-foreground">Grid</span>
              <span className="font-bold tabular-nums text-foreground">{gridN}×{gridN} = {pieces} pieces</span>
            </div>
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-muted-foreground">Each piece (PNG)</span>
              <span className="font-bold tabular-nums text-foreground">{pieceDims.w}×{pieceDims.h}</span>
            </div>
          </div>
        )}

        <div className="rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200/60 dark:border-amber-800/40 p-3">
          <p className="text-[11px] text-amber-800 dark:text-amber-300/90 leading-relaxed">
            <Star className="h-3 w-3 inline mr-1 -mt-0.5" />
            Tip: For an Instagram 9-grid, choose <strong>3×3</strong> and post the pieces bottom-right first, then leftwards and upwards — that keeps the feed order correct.
          </p>
        </div>

        <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
          <Globe className="h-3.5 w-3.5 shrink-0 text-muted-foreground/80" />
          <span>Works on any device — Mac, Windows, Linux, iOS, Android. No app to install.</span>
        </div>

        {errorMsg && (
          <div className="rounded-lg bg-destructive/10 border border-destructive/30 p-3">
            <p className="text-[11px] text-destructive leading-relaxed">{errorMsg}</p>
          </div>
        )}

        <div className="border-t border-border/40 pt-4">
          <Button
            onClick={handleDownload}
            disabled={isProcessing || !originalDims}
            className="w-full h-11 font-semibold"
          >
            {isProcessing ? (
              <><Zap className="h-4 w-4 mr-2 animate-spin" /> Splitting…</>
            ) : (
              <><Archive className="h-4 w-4 mr-2" /> Download All ({pieces}) — ZIP</>
            )}
          </Button>
          <p className="text-[10px] text-muted-foreground/70 text-center mt-2">
            ZIP contains {pieces} PNG files named{' '}
            <code className="text-foreground/80">{`${baseName}-row{r}-col{c}.png`}</code>
          </p>
        </div>
      </>}
      features={[
        { icon: Grid3x3, title: '4 Grid Sizes', desc: 'Split your image into a 2×2 (4 pieces), 3×3 (9 pieces — the classic Instagram grid), 4×4 (16 pieces), or 5×5 (25 pieces) layout. Pick the one that matches your social platform.' },
        { icon: Archive, title: 'One-Click ZIP', desc: 'Hit Download All and every piece is bundled into a single .zip archive — named {filename}-split-{N}x{N}.zip. Each piece is a separate PNG named {filename}-row{r}-col{c}.png. No manual saving.' },
        { icon: Zap, title: 'Live Grid Preview', desc: 'See exactly how your image will be split before downloading. White grid lines overlay the original image so you can verify composition and adjust the grid size in real time.' },
        { icon: Shield, title: '100% Private', desc: 'Splitting happens entirely in your browser using the Canvas API and JSZip. Your image is never uploaded to any server. No signup, no watermark, free forever.' },
      ]}
      faqs={[
        { q: 'Is the image splitter free?', a: 'Yes. 100% free, no signup, no watermark, no daily limit. Split as many images as you want.' },
        { q: 'What grid sizes are available?', a: 'Four: 2×2 (4 pieces), 3×3 (9 pieces — the classic Instagram grid), 4×4 (16 pieces), and 5×5 (25 pieces). The default is 3×3 because it is the most popular choice for Instagram 9-grid posts.' },
        { q: 'How does the splitting work?', a: 'For each cell (r, c) in the grid, the tool creates a new canvas of size (imgW/cols × imgH/rows), then uses Canvas 2D drawImage to copy the corresponding region of the source image (the source rect is at offset (c*cellW, r*cellH) with size cellW×cellH). The canvas is exported as a PNG blob, and all blobs are bundled into a ZIP using JSZip. Piece sizes are capped at 2048px on the longest side (mobile safety) — if any cell exceeds that, the whole grid is scaled down proportionally.' },
        { q: 'How should I post the pieces to Instagram?', a: 'For a 3×3 Instagram grid, post the pieces in reverse order: bottom-right first, then bottom-center, bottom-left, middle-right, and so on, ending with top-left. This way the feed appears in the correct reading order (top-left to bottom-right).' },
        { q: 'Does my image leave my device?', a: 'No. All splitting happens in your browser using the HTML5 Canvas API and JSZip. Your image is never uploaded to any server. The whole pipeline — image decode, canvas draw, PNG export, ZIP packaging — runs locally on your device.' },
      ]}
    />
  );
}
