'use client';
import { useState, useCallback, useRef, useEffect } from 'react';
import ImageToolShell from '@/components/shared/ImageToolShell';
import { setImageHandoff, useAdoptImageHandoff } from '@/lib/image-handoff';
import { ToolDemoImage } from '@/components/shared/ToolDemoImage';
import { Download, Zap, Shield, Star, Contrast, AlertTriangle } from '@/components/shared/sprite-icons';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { type OutputFormat, FORMAT_LABELS, ALL_FORMATS, downloadCanvasAsFormat, formatNeedsBg } from '@/lib/image-formats';

type BwMode = 'grayscale' | 'threshold' | 'high-contrast' | 'sepia';

// Cap output canvas to 4096px on the longer side so very large images don't crash the browser.
const MAX_OUTPUT_SIDE = 4096;

const MODES: { id: BwMode; label: string; short: string }[] = [
  { id: 'grayscale', label: 'Grayscale', short: 'LUMINOSITY' },
  { id: 'threshold', label: 'Threshold', short: '1-BIT B&W' },
  { id: 'high-contrast', label: 'High-Contrast', short: 'BOOSTED' },
  { id: 'sepia', label: 'Sepia', short: 'WARM VINTAGE' },
];

// Short sub-labels + tooltips for the Output Format boxes (keys mirror ALL_FORMATS)
const BW_FORMAT_INFO: Record<OutputFormat, { short: string; desc: string }> = {
  original: { short: 'Keep source', desc: 'Same format as your image — no format change' },
  png: { short: 'Lossless', desc: 'Lossless, supports transparency' },
  jpg: { short: 'Smallest', desc: 'Smallest, no transparency' },
  webp: { short: 'Modern', desc: 'Modern, small, transparent' },
  pdf: { short: 'Document', desc: 'Document — single page' },
  bmp: { short: 'Archive', desc: 'Uncompressed, opaque' },
};

export default function ImageToBwClient() {
  const [originalUrl, setOriginalUrl] = useState<string | null>(null);
  const [originalFile, setOriginalFile] = useState<File | null>(null);
  const [originalDims, setOriginalDims] = useState<{ width: number; height: number } | null>(null);
  const [intensity, setIntensity] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [threshold, setThreshold] = useState(128);
  const [mode, setMode] = useState<BwMode>('grayscale');
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [format, setFormat] = useState<OutputFormat>('original');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  // True when a load attempt failed — keeps the workspace visible so the
  // inline error card is shown instead of silently returning to the dropzone.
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
    setOriginalUrl(url); setOriginalFile(file);
    setImageHandoff(file);
    const img = new Image();
    img.onload = () => { setOriginalDims({ width: img.naturalWidth, height: img.naturalHeight }); imgRef.current = img; };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      if (objectUrlRef.current === url) objectUrlRef.current = null;
      imgRef.current = null;
      setOriginalUrl(null); setOriginalFile(null); setOriginalDims(null);
      setResultUrl(null);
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

  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => { if (e.target.files?.[0]) loadFile(e.target.files[0]); }, [loadFile]);
  const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => { e.preventDefault(); if (e.dataTransfer.files?.[0]) loadFile(e.dataTransfer.files[0]); }, [loadFile]);
  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => { e.preventDefault(); }, []);
  const handleDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => { e.preventDefault(); }, []);
  const handleReset = useCallback(() => {
    if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    objectUrlRef.current = null;
    imgRef.current = null;
    setOriginalUrl(null); setOriginalFile(null); setOriginalDims(null); setResultUrl(null);
    setErrorMsg(null);
    setLoadFailed(false);
    setIntensity(100); setContrast(100); setThreshold(128); setMode('grayscale');
    if (fileInputRef.current) fileInputRef.current.value = '';
  }, []);

  useEffect(() => {
    if (!imgRef.current || !originalDims) return;
    const img = imgRef.current;
    const timer = setTimeout(() => {
      try {
        setErrorMsg(null);
        // Cap output canvas to MAX_OUTPUT_SIDE on the longer side, scaling proportionally.
        let outW = originalDims.width;
        let outH = originalDims.height;
        const longer = Math.max(outW, outH);
        if (longer > MAX_OUTPUT_SIDE) {
          const scale = MAX_OUTPUT_SIDE / longer;
          outW = Math.max(1, Math.round(outW * scale));
          outH = Math.max(1, Math.round(outH * scale));
        }
        if (!img) return;
        const canvas = document.createElement('canvas');
        canvas.width = outW; canvas.height = outH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          setErrorMsg('Could not process this image. Try a smaller image.');
          return;
        }
        const needsBg = formatNeedsBg(format);
        if (needsBg) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, outW, outH);
        }
        ctx.drawImage(img, 0, 0, outW, outH);
        const data = ctx.getImageData(0, 0, outW, outH);
        const pixels = data.data;
        const factor = intensity / 100;          // intensity blend (0=orig, 1=full effect)
        const cf = contrast / 100;                // contrast factor (1.0 = no change, 0 = flat gray, 2 = extreme)
        const clamp255 = (v: number) => (v < 0 ? 0 : v > 255 ? 255 : v);
        for (let i = 0; i < pixels.length; i += 4) {
          const r = pixels[i];
          const g = pixels[i + 1];
          const b = pixels[i + 2];
          // Step 1: compute base effect for the active mode
          let er: number, eg: number, eb: number;
          if (mode === 'threshold') {
            const lum = r * 0.299 + g * 0.587 + b * 0.114;
            const v = lum > threshold ? 255 : 0;
            er = eg = eb = v;
          } else if (mode === 'high-contrast') {
            const gray = r * 0.299 + g * 0.587 + b * 0.114;
            er = eg = eb = gray;
          } else if (mode === 'sepia') {
            er = 0.393 * r + 0.769 * g + 0.189 * b;
            eg = 0.349 * r + 0.686 * g + 0.168 * b;
            eb = 0.272 * r + 0.534 * g + 0.131 * b;
          } else {
            // grayscale (luminosity) — current default behavior
            const gray = r * 0.299 + g * 0.587 + b * 0.114;
            er = eg = eb = gray;
          }
          // Step 2: apply contrast formula to each effect channel
          er = clamp255((er - 128) * cf + 128);
          eg = clamp255((eg - 128) * cf + 128);
          eb = clamp255((eb - 128) * cf + 128);
          // Step 3: apply intensity blend LAST (orig vs effect)
          pixels[i]     = r * (1 - factor) + er * factor;
          pixels[i + 1] = g * (1 - factor) + eg * factor;
          pixels[i + 2] = b * (1 - factor) + eb * factor;
        }
        ctx.putImageData(data, 0, 0);
        const mime = format === 'png' ? 'image/png'
          : format === 'jpg' ? 'image/jpeg'
          : format === 'webp' ? 'image/webp'
          : format === 'bmp' ? 'image/bmp'
          : 'image/png'; // for original/pdf preview
        const quality = (format === 'png' || format === 'bmp') ? undefined : 0.92;
        setResultUrl(canvas.toDataURL(mime, quality));
      } catch {
        // Surface canvas failures (tainted canvas, OOM, etc.) as an inline error
        setErrorMsg('Could not convert this image to black & white. Try a smaller image.');
      }
    }, 150);
    return () => clearTimeout(timer);
  }, [originalDims, intensity, contrast, threshold, mode, format]);

  const handleDownload = useCallback(() => {
    if (loadFailed) return;
    if (!resultUrl || !imgRef.current) return;
    try {
      // For original: download the original file directly
      if (format === 'original' && originalFile) {
        const url = URL.createObjectURL(originalFile);
        const a = document.createElement('a');
        a.href = url;
        a.download = originalFile.name;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        return;
      }
      // For BMP: browsers don't support toDataURL('image/bmp') and the spec
      // silently re-encodes as PNG — download with the honest extension,
      // same behavior as image-to-blur / image-to-pixel.
      if (format === 'bmp') {
        const isPngFallback = resultUrl.startsWith('data:image/png');
        const a = document.createElement('a');
        a.href = resultUrl;
        a.download = `${originalFile?.name?.replace(/\.[^.]+$/, '') || 'image'}-bw.${isPngFallback ? 'png' : 'bmp'}`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        return;
      }
      // For PDF: use shared download utility (renders to a fresh canvas first)
      if (format === 'pdf') {
        const img = new Image();
        img.onload = () => {
          try {
            const canvas = document.createElement('canvas');
            canvas.width = img.naturalWidth;
            canvas.height = img.naturalHeight;
            const ctx = canvas.getContext('2d');
            if (!ctx) {
              setErrorMsg('Could not prepare the download. Please try again.');
              return;
            }
            if (formatNeedsBg(format)) {
              ctx.fillStyle = '#ffffff';
              ctx.fillRect(0, 0, canvas.width, canvas.height);
            }
            ctx.drawImage(img, 0, 0);
            downloadCanvasAsFormat(canvas, format, originalFile?.name?.replace(/\.[^.]+$/, '') || 'image', originalFile, originalFile?.type || null);
          } catch {
            setErrorMsg('Could not prepare the download. Please try again.');
          }
        };
        img.onerror = () => {
          setErrorMsg('Could not prepare the download. Please try again.');
        };
        img.src = resultUrl;
        return;
      }
      // For PNG/JPG/WebP: direct data URL download
      const a = document.createElement('a');
      a.href = resultUrl;
      const ext = format === 'jpg' ? 'jpg' : format === 'webp' ? 'webp' : 'png';
      a.download = `${originalFile?.name?.replace(/\.[^.]+$/, '') || 'image'}-bw.${ext}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } catch {
      // Encoding / save failures must not be silent
      setErrorMsg('Download failed. Please try again, or pick a different format.');
    }
  }, [resultUrl, originalFile, format, loadFailed]);

  const hasImage = !!originalUrl || loadFailed;
  return (
    <ImageToolShell icon={Contrast} title="Image to Black & White" hasImage={hasImage} onReset={handleReset} fileInputRef={fileInputRef}
      quickDownload={{ label: `Download ${FORMAT_LABELS[format]}`, onDownload: handleDownload, disabled: !resultUrl }}
      onDrop={handleDrop} onDragOver={handleDragOver} onDragLeave={handleDragLeave} onFileInput={handleFileInput}
      accept="image/*" originalDims={originalDims} originalSize={originalFile?.size} fileName={originalFile?.name}
      seoTitle="Image to Black & White"
      seoDescription="Convert any image to black and white. 4 B&W modes: grayscale, threshold (1-bit), high-contrast, sepia. Adjustable intensity and contrast. Download PNG/JPG/WebP. 100% browser-based, free."
      leftPane={loadFailed && !originalUrl && errorMsg ? (
        <div role="alert" className="max-w-sm rounded-2xl bg-black/30 border border-white/20 px-6 py-8 text-center">
          <AlertTriangle className="h-8 w-8 mx-auto mb-3 text-white/80" aria-hidden="true" />
          <p className="text-sm font-bold text-white leading-snug">{errorMsg}</p>
        </div>
      ) : resultUrl ? <img src={resultUrl} alt="B&W preview" className="block max-w-full max-h-[45vh] md:max-h-[72vh] object-contain shadow-2xl ring-1 ring-black/10" /> : <Zap className="h-8 w-8 animate-spin text-white/80" />}
      rightPane={<>
        {errorMsg && (
          <div className="rounded-lg bg-destructive/10 border border-destructive/30 p-3">
            <p className="text-[11px] text-destructive leading-relaxed">{errorMsg}</p>
          </div>
        )}

        <div>
          <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">B&W Mode</label>
          <div className="grid grid-cols-2 gap-2">
            {MODES.map(m => {
              const isActive = mode === m.id;
              return (
                <button key={m.id} type="button" onClick={() => setMode(m.id)} title={m.short} aria-pressed={isActive}
                  className={`px-2.5 py-2 rounded-lg text-center transition-all border ${isActive ? 'bg-primary text-primary-foreground border-primary shadow-sm' : 'bg-card text-foreground border-border hover:border-primary/50 hover:bg-muted/50'}`}>
                  <span className="block text-xs font-bold leading-tight">{m.label}</span>
                  <span className={`block text-[9px] font-semibold leading-tight mt-0.5 truncate ${isActive ? 'text-primary-foreground/80' : 'text-muted-foreground'}`}>{m.short}</span>
                </button>
              );
            })}
          </div>
        </div>

        {mode === 'threshold' && (
          <div>
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Threshold</label>
            <div className="flex items-center justify-between mb-2"><span className="text-xs font-bold text-foreground">{threshold}</span></div>
            <Slider value={[threshold]} min={0} max={255} step={1} onValueChange={(v) => setThreshold(v[0] ?? 128)} />
          </div>
        )}

        <div>
          <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block"><Contrast className="h-3 w-3 mr-1 inline align-middle" />Contrast</label>
          <div className="flex items-center justify-between mb-2"><span className="text-xs font-bold text-foreground">{contrast}%</span></div>
          <Slider value={[contrast]} min={0} max={200} step={5} onValueChange={(v) => setContrast(v[0] ?? 100)} />
        </div>

        <div>
          <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Intensity</label>
          <div className="flex items-center justify-between mb-2"><span className="text-xs font-bold text-foreground">{intensity}%</span></div>
          <Slider value={[intensity]} min={0} max={100} step={5} onValueChange={(v) => setIntensity(v[0] ?? 100)} />
        </div>

        <div>
          <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Output Format</label>
          <div
            className="flex gap-2 overflow-x-auto overscroll-x-contain pb-1.5 -mx-1 px-1 snap-x"
            style={{ scrollbarWidth: 'thin' }}
            role="listbox"
            aria-label="Output format"
          >
            {ALL_FORMATS.map((fmt) => {
              const isActive = format === fmt;
              return (
                <button
                  key={fmt}
                  type="button"
                  role="option"
                  aria-selected={isActive}
                  onClick={() => setFormat(fmt)}
                  title={BW_FORMAT_INFO[fmt].desc}
                  className={`shrink-0 snap-start min-w-[68px] px-3 py-2 rounded-lg text-center transition-all no-underline border ${isActive ? 'bg-primary text-primary-foreground border-primary shadow-sm' : 'bg-card text-foreground border-border hover:border-primary/50 hover:bg-muted/50'}`}
                >
                  <div className="text-xs font-bold leading-tight">{FORMAT_LABELS[fmt]}</div>
                  <div className={`text-[9px] leading-tight mt-0.5 truncate max-w-[92px] ${isActive ? 'text-primary-foreground/80' : 'text-muted-foreground'}`}>
                    {BW_FORMAT_INFO[fmt].short}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="border-t border-border/40 pt-4">
          <Button onClick={handleDownload} disabled={!resultUrl} className="w-full h-11 font-semibold"><Download className="h-4 w-4 mr-2" /> Download {FORMAT_LABELS[format]}</Button>
        </div>
      </>}
      features={[
        { icon: Zap, title: '4 B&W Modes', desc: 'Grayscale (luminosity 0.299R+0.587G+0.114B), Threshold (1-bit pure black & white), High-Contrast (boosted), and Sepia (warm vintage). Switch instantly with live preview.' },
        { icon: Contrast, title: 'Contrast & Intensity', desc: 'Dial in the look with a contrast slider (0–200%, 100% = no change) and an intensity blend (0–100% color → effect). Fine-tune every B&W style.' },
        { icon: Shield, title: '100% Private', desc: 'Your image never leaves your device. All conversion runs in your browser via the Canvas API. No upload, no signup, no watermark.' },
        { icon: Star, title: '3 Output Formats', desc: 'Download as PNG (lossless), JPG (smallest), or WebP (modern). Free forever. Large images are safely capped at 4096px to prevent browser crashes.' },
      ]}
      faqs={[
        { q: 'Is the black & white converter free?', a: 'Yes. 100% free, no signup, no watermark, no daily limit.' },
        { q: 'What B&W modes are available?', a: 'Four modes: Grayscale (standard luminosity 0.299R+0.587G+0.114B), Threshold (1-bit pure black & white with an adjustable 0–255 cutoff), High-Contrast (grayscale with a contrast boost), and Sepia (warm vintage monochrome using the standard sepia matrix).' },
        { q: 'How does the contrast slider work?', a: 'The contrast slider (0–200%) applies the formula newVal = clamp((val − 128) × contrastFactor + 128) to every effect pixel, where contrastFactor = contrast/100. At 100% there is no change. At 0% everything flattens to mid-gray (128). At 200% you get extreme contrast.' },
        { q: 'Can I partially desaturate?', a: 'Yes. The intensity slider (0–100%) blends between your original color image (0%) and the full B&W effect (100%). At 50% you get a muted look; at 100% you get the complete effect.' },
        { q: 'Does my image leave my device?', a: 'No. All processing happens in your browser using the Canvas API. Your image is never uploaded to any server. For safety on very large images, the output canvas is capped at 4096px on the longer side.' },
      ]}
      guideContent={(
        <>
          <h3>What Is an Image to Black and White Converter?</h3>
          <p>
            An <strong>image to black and white converter</strong> is a tool that strips the color from a photo and gives you a monochrome version — either soft grayscale, hard 1-bit threshold, high-contrast stamp, or warm vintage sepia. Instead of opening a desktop editor, applying a desaturation filter, and re-saving, you drop your image in, pick a mode, and download.
          </p>
          <p>
            Black and white photography has a timeless feel. It removes the distraction of color so light, shadow, shape, and texture take center stage. It also turns photos into clean, printable line art for documents and logos. With four monochrome modes — grayscale, threshold, high-contrast, and sepia — plus adjustable intensity and contrast sliders, this tool covers every common black and white look in one place.
          </p>

          <h3>Why Use Our Free Image to Black and White Tool?</h3>
          <p>Here are five reasons people choose this black and white converter:</p>
          <ul>
            <li>
              <strong>Four B&W modes in one tool.</strong> Grayscale uses the standard luminosity formula (0.299R + 0.587G + 0.114B) for a natural black and white photo look. Threshold forces pure black and white with an adjustable cutoff. High-Contrast boosts the gray values for a starker, more graphic look. Sepia gives the warm vintage tint of old photographs.
            </li>
            <li>
              <strong>Intensity blend from 0 to 100%.</strong> Want a partial desaturation for a muted color photo? Set intensity to 50%. Want the full black and white effect? Set it to 100%. The slider blends between your original color image and the full effect, so you can dial in exactly how much color to remove.
            </li>
            <li>
              <strong>Contrast slider from 0 to 200%.</strong> The contrast slider (100% = no change) lets you flatten everything to mid-gray at 0%, leave it alone at 100%, or push to extreme contrast at 200%. Pair it with intensity for full control over the look.
            </li>
            <li>
              <strong>100% browser-based and private.</strong> Your image never leaves your device. All black and white processing happens in your browser through the HTML5 Canvas API. No upload, no signup, no server-side storage — your photos stay completely private.
            </li>
            <li>
              <strong>Multiple output formats.</strong> Save as PNG (lossless), JPG (smallest), WebP (modern), PDF (document), BMP (uncompressed), or Original (keep source). Pick the format that fits your project.
            </li>
          </ul>

          <h3>How Black and White Conversion Works: A Simple Explanation</h3>
          <p>
            Behind the screen, the tool reads every pixel of your image and computes a new color for it. The formula depends on the active mode, and the contrast slider and intensity blend apply on top — in that order, so you can fine-tune the result without surprises.
          </p>
          <p>
            <strong>Grayscale mode</strong> uses the luminosity formula <code>gray = 0.299×R + 0.587×G + 0.114×B</code> and applies the same gray value to all three channels. The weights match how the human eye perceives brightness — green looks brighter than red, red brighter than blue. <strong>Threshold mode</strong> uses the same luminosity value but forces it to pure black (0) or pure white (255) depending on a cutoff you pick. <strong>High-Contrast mode</strong> starts from the same grayscale value, then applies a contrast formula. <strong>Sepia mode</strong> multiplies the original RGB by the classic sepia matrix (0.393, 0.769, 0.189 for red, and so on) to give that warm, yellowed-photo look.
          </p>
          <p>
            After the mode formula runs, the contrast slider applies <code>newVal = clamp((val − 128) × contrastFactor + 128)</code> to every effect pixel. Then the intensity slider blends between the original color pixel and the effect pixel: <code>out = original × (1 − factor) + effect × factor</code>. All of this runs in plain JavaScript inside your browser — no upload, no server, no signup.
          </p>

          <h3>Step-by-Step: Using the Image to Black and White Tool</h3>
          <p>Follow these four steps to convert any image to black and white:</p>
          <ol>
            <li>
              <strong>Add your image.</strong> Click the drop zone to browse, drag and drop a file, or paste from your clipboard with Ctrl/Cmd + V. JPG, PNG, WebP, GIF, and BMP all work. The original filename and dimensions appear in the info bar.
            </li>
            <li>
              <strong>Pick a B&W mode.</strong> Tap Grayscale for a natural photo look, Threshold for pure black and white with an adjustable cutoff, High-Contrast for a starker graphic look, or Sepia for a warm vintage tint. The preview updates the moment you switch.
            </li>
            <li>
              <strong>Adjust contrast, intensity, and threshold.</strong> Drag the contrast slider (0 to 200%, 100% = no change). Drag the intensity slider (0 to 100%) to blend between color and black and white. For Threshold mode, drag the B&W threshold slider 0 to 255 to set where dark becomes black and light becomes white.
            </li>
            <li>
              <strong>Pick a format and download.</strong> Choose PNG (lossless), JPG (smallest), WebP (modern), PDF (document), BMP (uncompressed), or Original. Click Download and the black and white image saves to your device with a name like <code>myphoto-bw.png</code>.
            </li>
          </ol>

          <h3>Real-World Examples of Black and White Conversion</h3>
          <p>Here are three real jobs where a black and white converter is the right pick:</p>
          <ul>
            <li>
              <strong>Wedding photo in classic black and white.</strong> A photographer shot a tender first-look moment in color but wants a timeless black and white version for the album. They drop the photo in, pick Grayscale, nudge contrast to 115%, leave intensity at 100%, and download a clean black and white wedding photo.
            </li>
            <li>
              <strong>Line-art logo for one-color printing.</strong> A small business has a color logo but needs a one-color version for stamping on boxes and bags. They upload the logo, pick Threshold, drag the cutoff slider until the shapes look right, and download a pure black-and-white stampable version.
            </li>
            <li>
              <strong>Vintage sepia portrait.</strong> A family historian has a modern photo of a grandparent and wants to make it look like an antique. They upload the portrait, pick Sepia, push contrast to 110%, leave intensity at 100%, and the modern photo gains the warm, yellowed tint of a 19th-century tintype.
            </li>
          </ul>

          <h3>Who Uses an Image to Black and White Converter? Industries and Roles</h3>
          <p>Lots of people need black and white versions of color images. Here are five common groups:</p>
          <ul>
            <li>
              <strong>Photographers.</strong> Convert color wedding, portrait, and street photos to timeless black and white, often for album spreads, gallery prints, or portfolio pieces.
            </li>
            <li>
              <strong>Graphic designers.</strong> Reduce logos and graphics to clean one-color versions for screen printing, foil stamping, embroidery, and other single-color production methods.
            </li>
            <li>
              <strong>Print and publishing.</strong> Newspaper and magazine photos often need to be black and white (or grayscale) for cost-effective single-color printing. A black and white converter makes the conversion in one click.
            </li>
            <li>
              <strong>Educators and students.</strong> Teach image processing concepts — luminosity, thresholding, contrast, sepia matrices — with real examples on real images. Each mode is a textbook algorithm in action.
            </li>
            <li>
              <strong>Hobbyists and family historians.</strong> Convert modern portraits to vintage sepia, restore old photos by stripping faded color, and create printable family-tree portraits.
            </li>
          </ul>

          <h3>Image to Black and White Glossary: Key Terms Explained</h3>
          <p>These six words show up a lot when people talk about black and white conversion. Here is what each one means:</p>
          <dl>
            <div>
              <dt><strong>Luminosity (Luminance)</strong></dt>
              <dd>The perceived brightness of a color, computed as <code>0.299×R + 0.587×G + 0.114×B</code>. The weights match how the human eye perceives brightness — green looks brighter than red, red brighter than blue. This is the formula Grayscale mode uses.</dd>
            </div>
            <div>
              <dt><strong>Threshold</strong></dt>
              <dd>A cutoff value (0 to 255) that decides whether a pixel becomes pure black or pure white. A pixel with luminosity above the threshold becomes white; below it becomes black. Threshold mode produces hard, graphic, 1-bit output.</dd>
            </div>
            <div>
              <dt><strong>Contrast</strong></dt>
              <dd>The difference between light and dark areas in an image. The contrast slider applies <code>newVal = (val − 128) × factor + 128</code>. At 100% there is no change; at 0% everything flattens to mid-gray; at 200% you get extreme contrast.</dd>
            </div>
            <div>
              <dt><strong>Intensity</strong></dt>
              <dd>A blend factor (0 to 100%) between the original color pixel and the full black and white effect pixel. At 0% the image is unchanged; at 100% the effect is total; at 50% you get a muted, partially desaturated look.</dd>
            </div>
            <div>
              <dt><strong>Sepia</strong></dt>
              <dd>A warm, yellowed-brown monochrome look that mimics 19th-century photographic prints. The classic sepia matrix multiplies the original RGB channels by fixed coefficients (0.393, 0.769, 0.189 for red, and so on) to produce the characteristic tint.</dd>
            </div>
            <div>
              <dt><strong>Canvas API</strong></dt>
              <dd>A built-in browser feature that lets JavaScript read and modify image pixels on a rectangle. Our tool uses it to load your image, run the black and white math, and render the result — all on your device.</dd>
            </div>
          </dl>

          <h3>Tips for Getting the Best Results</h3>
          <p>Follow these five tips and your black and white images will look exactly the way you want:</p>
          <ul>
            <li>
              <strong>Match the mode to the source.</strong> Grayscale for natural photo softening. Threshold for hard, 1-bit graphic line art. High-Contrast for stark portraits and poster looks. Sepia for warm, vintage, antique feels. Picking the right mode beats fighting the contrast slider on the wrong one.
            </li>
            <li>
              <strong>Start with contrast at 100%.</strong> Then nudge up or down in 5 to 10% steps. Big jumps often overshoot the look you want. Small steps let you stop the moment the image feels right.
            </li>
            <li>
              <strong>Use intensity for partial desaturation.</strong> A 60 to 80% intensity gives a muted, modern look that is less stark than full black and white. Useful for editorial photography, lifestyle branding, and soft social media aesthetics.
            </li>
            <li>
              <strong>Tune the threshold carefully.</strong> For Threshold mode, the cutoff is everything. Start at 128, drag up if too much is white, drag down if too much is black. Watch the live preview as you slide.
            </li>
            <li>
              <strong>Pick the right format.</strong> PNG is best for line art and graphics with sharp edges. JPG is smallest and best for photos. WebP is even smaller and works in all modern browsers. For Threshold and other 1-bit output, always use PNG — JPG compression adds artifacts that ruin the sharp black-white boundary.
            </li>
          </ul>

          <h3>Common Mistakes to Avoid</h3>
          <p>These four mistakes cause most black and white conversion problems:</p>
          <ul>
            <li>
              <strong>Using threshold on a photo.</strong> Pure black and white with no gray values is very high-contrast and loses most of a photo detail. Use threshold for logos, line art, and graphics — not for portraits or scenes. For photos, pick Grayscale or High-Contrast.
            </li>
            <li>
              <strong>Pushing contrast too high.</strong> A 200% contrast on a grayscale photo blows out the highlights and crushes the shadows. You lose detail in both directions. Stop at 120 to 140% unless you specifically want a stark, graphic look.
            </li>
            <li>
              <strong>Forgetting intensity at 100%.</strong> If your image still looks slightly colored after a black and white conversion, the intensity slider is probably below 100%. Drag it all the way up to remove all color.
            </li>
            <li>
              <strong>Saving line art as JPG.</strong> JPG compression adds fuzzy gray artifacts around sharp black-white boundaries. For 1-bit threshold output, always use PNG. For sepia and grayscale photos, JPG at 90% quality is fine.
            </li>
          </ul>

          <h3>Image to Black and White vs Other Monochrome Tools</h3>
          <p>
            A <strong>pixel art converter</strong> rebuilds an image from chunky, blocky pixels in a retro palette — a stylized, low-resolution look. It does remove color, but it does much more: it changes the resolution and the palette. A pure black and white converter leaves the resolution alone and only changes the colors. Pick pixel art when you want the retro game look; pick black and white when you want a clean monochrome photo or line-art graphic.
          </p>
          <p>
            A <strong>desktop photo editor</strong> like Photoshop or Lightroom gives you fine control with curves, channel mixers, and gradient maps. The trade-off is the cost, the install, and the learning curve. For 90% of black and white jobs — wedding photos, vintage sepia, line-art logos, document scans — this tool covers everything in a few seconds. For professional fine-art work with exact tonal control, a desktop editor is the right pick.
          </p>

          <h3>Ready to Convert Your Images to Black and White?</h3>
          <p>
            You now know what an image to black and white converter is, how each of the four modes works, who uses it, and what mistakes to avoid. The next step is to try it yourself. Open the tool above, drop your image onto the upload zone, pick a mode, drag the contrast and intensity sliders, and click Download. In a few seconds you will have a clean black and white image ready to use. It is free, private, and runs entirely inside your browser.
          </p>
          <p>
            <a href="#tool">Jump back to the black and white tool above ↑</a>
          </p>
        </>
      )}
      demoImage={
        <ToolDemoImage
          src="/images/image-tools/image-to-bw.webp"
          alt="Free online black and white image converter illustration showing a photo split between full color and grayscale"
          ariaLabel="image-to-bw illustration"
          eager={false}
        />
      }
    />
  );
}
