'use client';
import { useState, useCallback, useRef, useEffect } from 'react';
import ImageToolShell from '@/components/shared/ImageToolShell';
import { setImageHandoff, useAdoptImageHandoff } from '@/lib/image-handoff';
import { ToolDemoImage } from '@/components/shared/ToolDemoImage';
import { Grid3x3, Zap, Shield, Globe, Archive, AlertTriangle } from '@/components/shared/sprite-icons';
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
  // True when a load attempt failed (unsupported type, too large, or decode
  // error) — keeps the workspace visible so the inline error card is shown
  // instead of silently returning to the dropzone.
  const [loadFailed, setLoadFailed] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  // Track the current object URL so it can be revoked on replace / reset / unmount
  const objectUrlRef = useRef<string | null>(null);
  useEffect(() => { objectUrlRef.current = originalUrl; }, [originalUrl]);

  const loadFile = useCallback((file: File) => {
    setErrorMsg(null);
    setLoadFailed(false);
    if (!file.type.startsWith('image/')) {
      setErrorMsg(`${file.name} is not a supported image file. Try JPG, PNG, or WebP.`);
      setLoadFailed(true);
      return;
    }
    if (file.size > 50 * 1024 * 1024) { // 50 MB cap
      setErrorMsg(`${file.name} is larger than 50 MB. Please choose a smaller file.`);
      setLoadFailed(true);
      return;
    }
    // Revoke the previous image's object URL (replace flow)
    if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    const url = URL.createObjectURL(file);
    objectUrlRef.current = url;
    setOriginalUrl(url);
    setOriginalFile(file);
    setImageHandoff(file);
    setPieceDims(null);
    const img = new Image();
    img.onload = () => {
      setOriginalDims({ width: img.naturalWidth, height: img.naturalHeight });
      imgRef.current = img;
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      if (objectUrlRef.current === url) objectUrlRef.current = null;
      imgRef.current = null;
      setOriginalUrl(null);
      setOriginalFile(null);
      setOriginalDims(null);
      setPieceDims(null);
      setErrorMsg('Could not read this image file. It may be corrupt or in an unsupported format. Try JPG or PNG.');
      setLoadFailed(true);
    };
    img.src = url;
  }, []);
  // Dashboard carry-over: adopt the image the user brought from another
  // image tool (arrived via the sidebar rail — imgDash flag set).
  useAdoptImageHandoff(loadFile);

  // Revoke the object URL on unmount
  useEffect(() => {
    return () => {
      if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    };
  }, []);

  // Paste-from-clipboard support (the shared dropzone copy advertises
  // "paste from your clipboard") — mirrors image-rotator / image-resizer.
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      if (!e.clipboardData) return;
      const items = e.clipboardData.items;
      for (let i = 0; i < items.length; i++) {
        if (items[i].type.startsWith('image/')) {
          const file = items[i].getAsFile();
          if (file) {
            loadFile(file);
            break;
          }
        }
      }
    };
    document.addEventListener('paste', onPaste);
    return () => document.removeEventListener('paste', onPaste);
  }, [loadFile]);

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
    if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    objectUrlRef.current = null;
    imgRef.current = null;
    setOriginalUrl(null);
    setOriginalFile(null);
    setOriginalDims(null);
    setPieceDims(null);
    setErrorMsg(null);
    setLoadFailed(false);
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
      // Yield to the event loop so the "Splitting…" loading UI paints
      // before the heavy canvas loop starts.
      await new Promise((r) => setTimeout(r, 0));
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
          if (!ctx) throw new Error('Canvas 2D context unavailable');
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
          // Never ship a silently incomplete ZIP — a failed tile export must
          // surface as an error (caught below) instead of a missing file.
          if (!blob) throw new Error(`Tile export failed (row ${r}, col ${c})`);
          folder.file(`${baseName}-row${r}-col${c}.png`, blob);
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

  const hasImage = !!originalUrl || loadFailed;
  const pieces = gridN * gridN;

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
      icon={Grid3x3}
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
        loadFailed && errorMsg && !originalUrl ? (
          <div role="alert" className="max-w-sm rounded-2xl bg-black/30 border border-white/20 px-6 py-8 text-center">
            <AlertTriangle className="h-8 w-8 mx-auto mb-3 text-white/80" aria-hidden="true" />
            <p className="text-sm font-bold text-white leading-snug">{errorMsg}</p>
          </div>
        ) : originalUrl ? (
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
          <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Grid Size</label>
          <div className="grid grid-cols-4 gap-2">
            {GRID_OPTIONS.map((o) => (
              <button
                key={o.n}
                type="button"
                onClick={() => setGridN(o.n)}
                className={`px-1 py-2 rounded-md transition-all border ${gridN === o.n ? 'bg-primary text-primary-foreground border-primary shadow-sm' : 'bg-muted/50 text-foreground hover:bg-muted border-border/40'}`}
              >
                <span className="text-xs font-bold block">{o.label}</span>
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
      guideContent={
        <>
          <h3>What Is an Image Splitter?</h3>
          <p>
            An <strong>image splitter</strong> takes one photo and cuts it
            into a grid of smaller pieces. You pick a grid size — 2×2 (4
            pieces), 3×3 (9 pieces, the classic Instagram grid), 4×4 (16
            pieces), or 5×5 (25 pieces) — and the tool slices the source
            image into that many equal tiles, each saved as a separate PNG
            file, all bundled into a single ZIP archive.
          </p>
          <p>
            Splitting is popular for Instagram 9-grid posts, where one image
            is posted as 9 tiles that the feed reassembles into one big
            picture. It is also used for printing large posters in tiles, for
            breaking a long panorama into a feed-friendly grid, or for
            creating puzzle pieces from a single photo. With a live grid
            preview and one-click ZIP download, you can split any image in
            seconds.
          </p>

          <h3>Why Use Our Free Image Splitter?</h3>
          <p>Here are five reasons people pick our tool:</p>
          <ul>
            <li>
              <strong>Four grid sizes.</strong> Split into a 2×2 (4 pieces),
              3×3 (9 pieces — the classic Instagram grid), 4×4 (16 pieces),
              or 5×5 (25 pieces) layout. Pick the one that matches your
              social platform or print size. Default is 3×3 for Instagram.
            </li>
            <li>
              <strong>One-click ZIP download.</strong> Hit Download All and
              every piece is bundled into a single .zip archive. The ZIP file
              is named with your original filename followed by -split-3x3 (or
              whichever grid you picked). Each piece inside is a separate
              PNG, named by row and column position — no manual saving.
            </li>
            <li>
              <strong>Live grid preview.</strong> White grid lines overlay
              your original image so you can see exactly how it will be split
              before you download. Adjust the grid size and the preview
              updates instantly.
            </li>
            <li>
              <strong>100% private.</strong> Splitting happens entirely in
              your browser using the Canvas API and JSZip. Your image is
              never uploaded to any server. No signup, no watermark, free
              forever.
            </li>
            <li>
              <strong>Mobile-safe.</strong> Piece dimensions are capped at
              2048px on the longest side. If any cell would exceed that, the
              whole grid is scaled down proportionally — so even large source
              images split cleanly without crashing your phone.
            </li>
          </ul>

          <h3>How Image Splitting Works: A Simple Explanation</h3>
          <p>
            Behind the screen, the tool uses two built-in browser features:
            the <strong>HTML5 Canvas API</strong> and the <strong>JSZip</strong>
            JavaScript library. When you pick a grid size and click Download
            All, the tool does four things per piece:
          </p>
          <p>
            First, it computes the piece dimensions: image width divided by
            the number of columns, image height divided by the number of rows.
            So a 1200×1200 image split into a 3×3 grid gives pieces that are
            400×400 each. Second, for every cell in the grid (row r, column
            c), it creates a new canvas of the piece size. Third, it draws
            the source image onto that canvas at the correct offset — the
            source rectangle starts at (column times piece-width, row times
            piece-height). Fourth, it exports the canvas as a PNG blob.
          </p>
          <p>
            After every piece is generated, JSZip bundles them into a single
            .zip archive and triggers a download. The whole pipeline — image
            decode, canvas draw, PNG export, ZIP packaging — runs locally on
            your device. Your image never leaves your browser.
          </p>

          <h3>Step-by-Step: Using the Image Splitter</h3>
          <p>Follow these four steps to split an image into a grid:</p>
          <ol>
            <li>
              <strong>Add your image.</strong> Click the drop zone and pick a
              file, drag a photo onto the zone, or paste a screenshot from
              your clipboard with Ctrl/Cmd + V. The image preview appears in
              the left pane with grid lines overlaid.
            </li>
            <li>
              <strong>Pick a grid size.</strong> Choose 2×2 (4 pieces),
              3×3 (9 pieces — the classic Instagram grid), 4×4 (16 pieces),
              or 5×5 (25 pieces). The grid lines on the preview update
              instantly so you can see the split.
            </li>
            <li>
              <strong>Check the piece info.</strong> The right pane shows the
              source image dimensions, the grid (rows × columns and total
              pieces), and the per-piece dimensions. Use this to confirm
              each piece will be the right size for your platform.
            </li>
            <li>
              <strong>Download the ZIP.</strong> Click Download All. The
              tool slices the image into pieces, bundles them into a single
              .zip, and saves it to your device. Unzip the archive and you
              have every piece as a separate PNG, ready to post or print.
            </li>
          </ol>

          <h3>Real-World Examples of Image Splitting</h3>
          <p>Here are four real jobs where an image splitter saves hours of work:</p>
          <ul>
            <li>
              <strong>Instagram 9-grid post.</strong> A creator wants to post
              one big image that spans 9 squares of their Instagram feed. They
              pick a square source image, choose 3×3, click Download All, and
              get 9 PNG pieces. They post the pieces in reverse order
              (bottom-right first, top-left last) so the feed reads top-left
              to bottom-right.
            </li>
            <li>
              <strong>Tiled poster print.</strong> A teacher wants to print a
              large classroom poster from a single image, but their printer
              only does letter-size paper. They split the image into a 4×4
              grid (16 pieces), print each piece on a sheet, and tape them
              together on the wall.
            </li>
            <li>
              <strong>Custom jigsaw puzzle.</strong> A parent makes a custom
              puzzle for their kid from a family photo. They split the image
              into a 5×5 grid (25 pieces), print each piece on card stock,
              cut them out, and the kid has a 25-piece puzzle of the family
              photo.
            </li>
            <li>
              <strong>Brand profile mosaic.</strong> A brand wants their
              entire Instagram feed to look like one big mosaic. They split a
              brand image into a 3×3 grid and post the 9 pieces as the top
              9 squares of the profile. Visitors landing on the profile see
              one big brand image across the grid.
            </li>
          </ul>

          <h3>Who Uses an Image Splitter? Roles and Reasons</h3>
          <p>Many people need to slice an image into pieces. Here are five common groups:</p>
          <ul>
            <li>
              <strong>Social media creators.</strong> Influencers and content
              creators split one big image into a 3×3 grid for Instagram to
              create scroll-stopping, mosaic-style posts that fill the feed.
            </li>
            <li>
              <strong>Brands and marketers.</strong> Brand accounts use a 3×3
              grid to make their profile look like one big brand image — a
              visual identity trick that works on every social platform with
              a grid feed.
            </li>
            <li>
              <strong>Teachers and educators.</strong> Teachers split large
              diagrams, maps, or posters into a 4×4 or 5×5 grid so they can
              print them on standard letter paper and assemble them on a
              classroom wall.
            </li>
            <li>
              <strong>Parents and craft makers.</strong> Parents and crafters
              split family photos or artwork into a 5×5 grid to make custom
              jigsaw puzzles, scrapbook tiles, or printable crafts.
            </li>
            <li>
              <strong>Web and UI designers.</strong> Designers split a
              high-res hero image into a grid to use as background tiles, or
              to prepare an image sprite sheet for a website.
            </li>
          </ul>

          <h3>Image Splitter Glossary: Key Terms Explained</h3>
          <p>These six words show up a lot when people talk about image splitting. Here is what each one means:</p>
          <dl>
            <div>
              <dt><strong>Grid Size</strong></dt>
              <dd>The number of rows and columns the image is split into. Our
              tool supports 2×2 (4 pieces), 3×3 (9 pieces), 4×4 (16 pieces),
              and 5×5 (25 pieces). A larger grid gives more, smaller pieces;
              a smaller grid gives fewer, larger pieces.</dd>
            </div>
            <div>
              <dt><strong>Piece (Tile)</strong></dt>
              <dd>One cell of the grid. Each piece is a separate PNG image
              that, when placed in the correct row and column position, forms
              part of the original image. Pieces are named by their row and
              column position.</dd>
            </div>
            <div>
              <dt><strong>ZIP Archive</strong></dt>
              <dd>A single file that holds many files inside. Our tool
              bundles one PNG piece per file into a single ZIP so you only
              download one file, then unzip to get all the pieces.</dd>
            </div>
            <div>
              <dt><strong>JSZip</strong></dt>
              <dd>A JavaScript library that builds ZIP archives in the
              browser. Our tool uses JSZip to bundle every piece PNG into a
              single .zip file without ever uploading anything to a server.</dd>
            </div>
            <div>
              <dt><strong>Instagram 9-Grid</strong></dt>
              <dd>A popular Instagram posting style where one big image is
              split into a 3×3 grid and posted as 9 separate posts. The feed
              reassembles them into one big picture. Pieces are posted in
              reverse order so the feed reads top-left to bottom-right.</dd>
            </div>
            <div>
              <dt><strong>Piece Cap (2048px)</strong></dt>
              <dd>The maximum length of the longest side of any single piece,
              set to 2048px for mobile safety. If any piece would exceed this
              cap, the whole grid is scaled down proportionally so every
              piece stays under the limit.</dd>
            </div>
          </dl>

          <h3>Tips for Getting the Best Results</h3>
          <p>Follow these five tips and your split images will look sharp and assemble cleanly:</p>
          <ul>
            <li>
              <strong>Use a square source image for Instagram.</strong> The
              classic Instagram 9-grid works best with a square source image
              (1:1 aspect ratio). That way every piece is also square and
              fills its post tile perfectly with no cropping or letterboxing.
            </li>
            <li>
              <strong>Match the grid to your goal.</strong> Use 3×3 for an
              Instagram 9-grid post, 4×4 for a tiled poster print, 5×5 for a
              custom puzzle. Pick the grid that gives pieces at the right
              size for your platform or print medium.
            </li>
            <li>
              <strong>Check the per-piece dimensions.</strong> The right pane
              shows the size of each piece. For Instagram, aim for 1080×1080
              per piece (so a 3×3 grid needs a 3240×3240 source image). For
              printing, match the piece size to your paper size.
            </li>
            <li>
              <strong>Post pieces in reverse order for Instagram.</strong>
              For a 3×3 grid, post bottom-right first, then bottom-center,
              bottom-left, middle-right, and so on, ending with top-left.
              This way the feed appears in the correct reading order
              (top-left to bottom-right) when visitors scroll.
            </li>
            <li>
              <strong>Use high-resolution source images.</strong> The
              splitter does not add detail — it just slices. A small source
              image gives small, soft pieces. Aim for at least 3240×3240 for
              a 3×3 Instagram grid (so each piece is 1080×1080).
            </li>
          </ul>

          <h3>Common Mistakes to Avoid</h3>
          <p>These four mistakes cause most grid-split problems:</p>
          <ul>
            <li>
              <strong>Picking the wrong grid for Instagram.</strong> Instagram
              tiles are square. A 2×2 grid of a 16:9 photo will not match
              the square tiles — the pieces will be wide rectangles. Use a
              1:1 source image for Instagram 9-grid posts.
            </li>
            <li>
              <strong>Posting pieces in the wrong order.</strong> For a 3×3
              Instagram grid, the bottom-right piece must be posted first so
              it lands in the bottom-right of the feed. If you post
              top-left first, the entire mosaic reads in reverse and looks
              wrong.
            </li>
            <li>
              <strong>Using a low-resolution source.</strong> A 600×600
              source image split into 3×3 gives pieces that are only 200×200
              each — way below the 1080×1080 that Instagram displays.
              Pieces will look soft and pixelated in the feed.
            </li>
            <li>
              <strong>Forgetting the piece cap.</strong> Very large source
              images are scaled down to keep pieces under 2048px. If you
              start with a 10,000×10,000 image split into 5×5, each piece
              would be 2000×2000 (fine). But a 20,000×20,000 image would be
              scaled down before splitting — plan for that.
            </li>
          </ul>

          <h3>Image Splitter vs Other Tools</h3>
          <p>
            A <strong>desktop photo editor</strong> like Photoshop can split
            an image using the Slice tool, but you have to install the
            software, open the file, draw slice guides by hand, and export
            each slice individually. For most people who just want a 3×3 grid
            for Instagram, that is overkill. Our tool does the same job in
            one click, in any browser, on any device, with no install.
          </p>
          <p>
            An <strong>online image splitter</strong> runs in a browser tab
            but usually uploads your photo to a server. That is fine for
            public images, but not for client work, family photos, or
            anything sensitive. Our tool splits the image entirely in your
            browser using Canvas and JSZip — no upload, no server copy, no
            risk.
          </p>

          <h3>Ready to Split Your Image?</h3>
          <p>
            You now know what an image splitter is, how it works, who uses
            it, and what mistakes to avoid. The next step is to try it
            yourself. Open the tool above, drop your image onto the upload
            zone, pick a grid size, and click Download All. In a second you
            will have a single ZIP archive with every piece inside, ready to
            post on Instagram, print as a poster, or assemble into a puzzle.
            It is free, private, and runs fully inside your browser.
          </p>
          <p>
            <a href="#tool">Jump back to the image splitter above ↑</a>
          </p>
        </>
      }
      demoImage={
        <ToolDemoImage
          src="/images/image-tools/image-splitter.webp"
          alt="Free online image splitter illustration showing a photo cut into a grid of tiles with dashed cut lines"
          ariaLabel="image-splitter illustration"
          eager={false}
        />
      }
    />
  );
}
