'use client';

import { useState, useMemo, useCallback, useRef } from 'react';
import {
  Ruler,
  Minus,
  Plus,
  RotateCcw,
} from 'lucide-react';
import {
  SIZE_MIN,
  SIZE_MAX,
  pxToMm,
  mmToPx,
  calculateScanDistance,
  recommendECC,
  getNextSizeUp,
  getNextSizeDown,
} from '@/lib/qr-visual-utils';

// ─── Types ────────────────────────────────────────────────────────────────────

interface PrintSizeSelectorProps {
  downloadSize: number;
  setDownloadSize: (size: number) => void;
  errorCorrectionLevel: 'L' | 'M' | 'Q' | 'H';
  setErrorCorrectionLevel: (level: 'L' | 'M' | 'Q' | 'H') => void;
  accentColor?: 'indigo' | 'emerald';
}

// ─── Quick Presets ─────────────────────────────────────────────────────────────

const QUICK_PRESETS = [
  { value: 256, label: 'S', desc: '256px' },
  { value: 512, label: 'M', desc: '512px' },
  { value: 1024, label: 'L', desc: '1024px' },
  { value: 2048, label: 'XL', desc: '2048px' },
  { value: 4096, label: '4K', desc: '4096px' },
];

// ─── Print Presets ─────────────────────────────────────────────────────────────

const PRINT_PRESETS = [
  { id: 'business-card', name: 'Card', mm: 25, emoji: '💳' },
  { id: 'badge', name: 'Badge', mm: 35, emoji: '🎖️' },
  { id: 'sticker', name: 'Sticker', mm: 51, emoji: '🏷️' },
  { id: 'phone-screen', name: 'Phone', mm: 70, emoji: '📱' },
  { id: 'a6-postcard', name: 'Post', mm: 105, emoji: '📬' },
  { id: 'a5-flyer', name: 'Flyer', mm: 148, emoji: '📄' },
  { id: 'tshirt', name: 'Tee', mm: 152, emoji: '👕' },
  { id: 'door-sign', name: 'Door', mm: 200, emoji: '🚪' },
  { id: 'a4-poster', name: 'A4', mm: 210, emoji: '🖼️' },
  { id: 'banner', name: 'Banner', mm: 600, emoji: '🪧' },
];

// ─── Accent color helpers ──────────────────────────────────────────────────────

function ac(accent: 'indigo' | 'emerald') {
  return {
    border: accent === 'indigo' ? 'border-indigo-500' : 'border-emerald-500',
    bg: accent === 'indigo' ? 'bg-indigo-50 dark:bg-indigo-950/30' : 'bg-emerald-50 dark:bg-emerald-950/30',
    text: accent === 'indigo' ? 'text-indigo-600 dark:text-indigo-400' : 'text-emerald-600 dark:text-emerald-400',
    textStrong: accent === 'indigo' ? 'text-indigo-700 dark:text-indigo-300' : 'text-emerald-700 dark:text-emerald-300',
    hoverBorder: accent === 'indigo' ? 'hover:border-indigo-300' : 'hover:border-emerald-300',
    lightBg: accent === 'indigo' ? 'bg-indigo-50/50 dark:bg-indigo-950/10' : 'bg-emerald-50/50 dark:bg-emerald-950/10',
    ring: accent === 'indigo' ? 'focus:ring-indigo-500' : 'focus:ring-emerald-500',
  };
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function PrintSizeSelector({
  downloadSize,
  setDownloadSize,
  errorCorrectionLevel,
  setErrorCorrectionLevel,
  accentColor = 'indigo',
}: PrintSizeSelectorProps) {
  const [activePreset, setActivePreset] = useState<string | null>(null);
  const [inputValue, setInputValue] = useState<string>(String(downloadSize));
  const [inputFocused, setInputFocused] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Sync inputValue when downloadSize prop changes and input is not focused
  // Uses React's "adjusting state when a prop changes" pattern (no useEffect needed)
  const [prevDownloadSize, setPrevDownloadSize] = useState(downloadSize);
  if (downloadSize !== prevDownloadSize && !inputFocused) {
    setPrevDownloadSize(downloadSize);
    setInputValue(String(downloadSize));
  }

  const s = ac(accentColor);

  const currentMm = useMemo(() => pxToMm(downloadSize), [downloadSize]);
  const currentScanDist = useMemo(() => calculateScanDistance(downloadSize), [downloadSize]);
  const recommendedECC = useMemo(() => recommendECC(downloadSize), [downloadSize]);
  const sizeOk = currentMm >= 25;
  const eccMatch = errorCorrectionLevel === recommendedECC;

  // Sync input when downloadSize changes externally (presets, drag, etc.)
  // When not focused, derive the display value from downloadSize directly.
  // When focused, use local inputValue so the user can edit freely.
  const displayValue = inputFocused ? inputValue : String(downloadSize);

  // Slider value: map downloadSize (64-4096) to slider (0-100)
  const sliderValue = useMemo(() => {
    return Math.round(((downloadSize - SIZE_MIN) / (SIZE_MAX - SIZE_MIN)) * 100);
  }, [downloadSize]);

  const handleSliderChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const val = Number(e.target.value);
    const newSize = Math.round(SIZE_MIN + (val / 100) * (SIZE_MAX - SIZE_MIN));
    // Snap to reasonable steps
    const snapped = Math.round(newSize / 16) * 16;
    setDownloadSize(Math.max(SIZE_MIN, Math.min(SIZE_MAX, snapped)));
    setActivePreset(null);
  }, [setDownloadSize]);

  const handleInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/[^0-9]/g, '');
    setInputValue(raw);
  }, []);

  const handleInputCommit = useCallback(() => {
    const parsed = parseInt(inputValue, 10);
    if (!isNaN(parsed) && parsed >= SIZE_MIN && parsed <= SIZE_MAX) {
      setDownloadSize(parsed);
    } else {
      setInputValue(String(downloadSize));
    }
    setInputFocused(false);
  }, [inputValue, downloadSize, setDownloadSize]);

  const handleInputKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleInputCommit();
      inputRef.current?.blur();
    } else if (e.key === 'Escape') {
      setInputValue(String(downloadSize));
      inputRef.current?.blur();
    }
  }, [handleInputCommit, downloadSize]);

  // ── Zoom handlers
  const handleZoomIn = useCallback(() => {
    setDownloadSize(Math.min(SIZE_MAX, getNextSizeUp(downloadSize)));
    setActivePreset(null);
  }, [downloadSize, setDownloadSize]);

  const handleZoomOut = useCallback(() => {
    setDownloadSize(Math.max(SIZE_MIN, getNextSizeDown(downloadSize)));
    setActivePreset(null);
  }, [downloadSize, setDownloadSize]);

  const handleReset = useCallback(() => {
    setDownloadSize(512);
    setActivePreset(null);
  }, [setDownloadSize]);

  // ── Print preset handler
  const handlePrintPreset = useCallback((preset: typeof PRINT_PRESETS[number]) => {
    const px = mmToPx(preset.mm);
    setDownloadSize(Math.max(SIZE_MIN, Math.min(SIZE_MAX, px)));
    setActivePreset(preset.id);
  }, [setDownloadSize]);

  // ── Fix ECC
  const handleFixECC = useCallback(() => {
    setErrorCorrectionLevel(recommendedECC);
  }, [recommendedECC, setErrorCorrectionLevel]);

  return (
    <div className="space-y-3">
      {/* ── SIZE CONTROLS ── Zoom +/− + Direct Input + Size Display ── */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={handleZoomOut}
          disabled={downloadSize <= SIZE_MIN}
          className="h-11 w-11 sm:h-9 sm:w-9 rounded-lg border border-border flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/50 active:scale-90 transition-all duration-100 disabled:opacity-25 disabled:pointer-events-none"
          aria-label="Decrease size"
        >
          <Minus className="h-3.5 w-3.5" />
        </button>

        <div className="flex-1 flex items-center justify-center gap-2">
          {/* Direct px input */}
          <input
            ref={inputRef}
            type="text"
            inputMode="numeric"
            value={displayValue}
            onChange={handleInputChange}
            onFocus={() => { setInputFocused(true); setInputValue(String(downloadSize)); }}
            onBlur={handleInputCommit}
            onKeyDown={handleInputKeyDown}
            className={`w-[80px] h-11 sm:h-8 text-center text-[16px] sm:text-[14px] font-bold tabular-nums bg-transparent border-b-2 outline-none transition-colors duration-100 ${s.text} ${inputFocused ? s.border : 'border-transparent hover:border-border'} ${s.ring}`}
            aria-label="Size in pixels"
          />
          <span className="text-[13px] sm:text-[11px] text-muted-foreground">px</span>
          <span className="text-[12px] sm:text-[10px] text-muted-foreground/60 tabular-nums">{currentMm}mm</span>
        </div>

        <button
          type="button"
          onClick={handleZoomIn}
          disabled={downloadSize >= SIZE_MAX}
          className="h-11 w-11 sm:h-9 sm:w-9 rounded-lg border border-border flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/50 active:scale-90 transition-all duration-100 disabled:opacity-25 disabled:pointer-events-none"
          aria-label="Increase size"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          onClick={handleReset}
          className="h-11 w-11 sm:h-9 sm:w-9 rounded-lg border border-border flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/50 active:scale-90 transition-all duration-100"
          aria-label="Reset to 512px"
          title="Reset to M"
        >
          <RotateCcw className="h-3 w-3" />
        </button>
      </div>

      {/* ── Continuous Slider ── */}
      <div className="px-0.5">
        <input
          type="range"
          min={0}
          max={100}
          value={sliderValue}
          onChange={handleSliderChange}
          className="w-full h-2.5 sm:h-1.5 rounded-full appearance-none cursor-pointer bg-gradient-to-r from-indigo-200 via-indigo-300 to-indigo-500 dark:from-indigo-900 dark:via-indigo-800 dark:to-indigo-500 accent-indigo-500"
          style={{ touchAction: 'none' }}
          aria-label="Size slider"
        />
        <div className="flex items-center justify-between mt-0.5">
          <span className="text-[9px] sm:text-[7px] text-muted-foreground/50 tabular-nums">{SIZE_MIN}px</span>
          <span className="text-[9px] sm:text-[7px] text-muted-foreground/50 tabular-nums">{SIZE_MAX}px</span>
        </div>
      </div>

      {/* ── Quick Size Pills ── */}
      <div className="flex items-center gap-1.5 flex-wrap">
        {QUICK_PRESETS.map((preset) => {
          const isActive = downloadSize === preset.value;
          return (
            <button
              key={preset.value}
              type="button"
              aria-pressed={isActive}
              onClick={() => { setDownloadSize(preset.value); setActivePreset(null); }}
              className={`px-3.5 py-2.5 sm:py-1.5 rounded-full text-[11px] sm:text-[10px] font-bold transition-all duration-100 min-h-[40px] sm:min-h-0 ${
                isActive
                  ? `${s.bg} ${s.text} border ${s.border} shadow-sm scale-105`
                  : 'border border-border/60 text-muted-foreground hover:text-foreground hover:bg-muted/30 active:scale-95'
              }`}
            >
              {preset.label} <span className="font-normal opacity-60">{preset.desc}</span>
            </button>
          );
        })}
      </div>

      {/* ── Print Size Presets ── */}
      <div>
        <p className="text-[10px] sm:text-[9px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 flex items-center gap-1">
          <Ruler className="h-3 w-3" />
          Print Sizes
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-1">
          {PRINT_PRESETS.map((preset) => {
            const isActive = activePreset === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                aria-pressed={isActive}
                onClick={() => handlePrintPreset(preset)}
                className={`flex flex-col items-center py-2 sm:py-2 px-0.5 sm:px-1 rounded-lg border transition-all duration-100 text-center min-h-[44px] sm:min-h-[52px] ${
                  isActive
                    ? `${s.border} ${s.bg} shadow-sm scale-[1.03]`
                    : `border-border/50 ${s.hoverBorder} hover:bg-muted/30 active:scale-95`
                }`}
              >
                <span className="text-[16px] sm:text-[14px] leading-none">{preset.emoji}</span>
                <span className={`text-[9px] sm:text-[8px] font-bold leading-tight mt-0.5 ${isActive ? s.textStrong : 'text-foreground'}`}>
                  {preset.name}
                </span>
                <span className="text-[8px] sm:text-[7px] text-muted-foreground leading-tight tabular-nums">{preset.mm}mm</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Smart Status Bar ── */}
      <div className={`flex items-center justify-between gap-2 rounded-lg border border-border/50 ${s.lightBg} px-2.5 py-1.5`}>
        <div className="flex items-center gap-2 min-w-0">
          {sizeOk ? (
            <span className="text-[11px] sm:text-[10px] text-emerald-600 dark:text-emerald-400 font-medium shrink-0">✅ Good</span>
          ) : (
            <span className="text-[11px] sm:text-[10px] text-amber-500 font-medium shrink-0">⚠ Small</span>
          )}
          <span className="text-[10px] sm:text-[9px] text-muted-foreground truncate">
            {currentMm}mm · Scan ~{currentScanDist} · ECC {errorCorrectionLevel}
            {eccMatch ? ' ✓' : ''}
          </span>
        </div>
        {!eccMatch && (
          <button
            type="button"
            onClick={handleFixECC}
            className={`text-[9px] sm:text-[8px] font-bold px-2.5 py-1 sm:py-0.5 rounded-full border ${s.border} ${s.text} ${s.bg} hover:opacity-80 transition-opacity duration-100 shrink-0`}
          >
            Fix ECC → {recommendedECC}
          </button>
        )}
      </div>
    </div>
  );
}
