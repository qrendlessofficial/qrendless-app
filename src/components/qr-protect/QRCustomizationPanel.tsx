'use client';

import { useCallback } from 'react';
import { useProtectStore } from '@/lib/qr-protect-store';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Palette } from 'lucide-react';

const SIZE_PRESETS = [
  { label: '512px', value: 512 },
  { label: '1K', value: 1024 },
  { label: '2K', value: 2048 },
  { label: '4K', value: 4096 },
];

const ECC_OPTIONS: { level: 'L' | 'M' | 'Q' | 'H'; label: string; percent: string; desc: string }[] = [
  { level: 'L', label: 'Low', percent: '7%', desc: 'More data capacity' },
  { level: 'M', label: 'Medium', percent: '15%', desc: 'Balanced' },
  { level: 'Q', label: 'Quartile', percent: '25%', desc: 'Better recovery' },
  { level: 'H', label: 'High', percent: '30%', desc: 'Max protection' },
];

export function QRCustomizationPanel() {
  const { qrCustomization, setQRCustomization } = useProtectStore();

  const handleBgChange = useCallback(
    (value: string) => {
      setQRCustomization({ bgColor: value });
    },
    [setQRCustomization]
  );

  return (
    <div className="rounded-xl border border-border/40 bg-muted/10 overflow-hidden">
      <div className="flex items-center gap-2 px-4 py-2.5 border-b border-border/30">
        <Palette className="h-3.5 w-3.5 text-pink-500" />
        <span className="text-xs font-semibold">QR Customization</span>
      </div>
      <div className="p-4 space-y-4">
        {/* Size */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label className="text-xs">Resolution</Label>
            <Badge variant="secondary" className="text-[10px] sm:text-[9px] tabular-nums px-1.5">
              {qrCustomization.size}px
            </Badge>
          </div>
          <div className="grid grid-cols-4 gap-1">
            {SIZE_PRESETS.map((preset) => (
              <button
                key={preset.value}
                onClick={() => setQRCustomization({ size: preset.value })}
                className={`rounded-md border px-2 py-2.5 sm:py-1.5 text-[11px] sm:text-[10px] font-medium transition-all active:scale-95 ${
                  qrCustomization.size === preset.value
                    ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300'
                    : 'border-border/50 hover:bg-accent/50 text-muted-foreground'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        {/* Error Correction */}
        <div className="space-y-2">
          <Label className="text-xs">Error Correction</Label>
          <div className="grid grid-cols-2 gap-1">
            {ECC_OPTIONS.map((opt) => (
              <button
                key={opt.level}
                onClick={() => setQRCustomization({ errorCorrection: opt.level })}
                className={`rounded-md border px-2 py-1.5 text-left transition-all active:scale-95 ${
                  qrCustomization.errorCorrection === opt.level
                    ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30'
                    : 'border-border/50 hover:bg-accent/50'
                }`}
              >
                <div className="flex items-center gap-1.5">
                  <span className={`text-[11px] sm:text-[10px] font-bold ${
                    qrCustomization.errorCorrection === opt.level
                      ? 'text-emerald-700 dark:text-emerald-300'
                      : 'text-muted-foreground'
                  }`}>
                    {opt.level}
                  </span>
                  <span className="text-[10px] sm:text-[9px] text-muted-foreground">{opt.percent}</span>
                </div>
                <span className="text-[10px] sm:text-[8px] text-muted-foreground/70">{opt.desc}</span>
              </button>
            ))}
          </div>
          <p className="text-[10px] sm:text-[9px] text-amber-600 dark:text-amber-400">
            ⚡ Use H (High) for password-protected QRs — better scan reliability after encryption
          </p>
        </div>

        {/* Colors */}
        <div className="space-y-2">
          <Label className="text-xs">Colors</Label>
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <span className="text-[11px] sm:text-[10px] text-muted-foreground">Foreground</span>
              <div className="flex items-center gap-1.5">
                <input
                  type="color"
                  value={qrCustomization.fgColor}
                  onChange={(e) => setQRCustomization({ fgColor: e.target.value })}
                  className="h-10 w-10 sm:h-7 sm:w-7 rounded border border-border/50 cursor-pointer"
                />
                <Input
                  value={qrCustomization.fgColor}
                  onChange={(e) => setQRCustomization({ fgColor: e.target.value })}
                  className="h-10 sm:h-7 text-[11px] sm:text-[10px] font-mono flex-1"
                />
              </div>
            </div>
            <div className="space-y-1">
              <span className="text-[11px] sm:text-[10px] text-muted-foreground">Background</span>
              <div className="flex items-center gap-1.5">
                <input
                  type="color"
                  value={qrCustomization.bgColor === 'transparent' ? '#ffffff' : qrCustomization.bgColor}
                  onChange={(e) => handleBgChange(e.target.value)}
                  className="h-10 w-10 sm:h-7 sm:w-7 rounded border border-border/50 cursor-pointer"
                />
                <Input
                  value={qrCustomization.bgColor}
                  onChange={(e) => handleBgChange(e.target.value)}
                  className="h-10 sm:h-7 text-[11px] sm:text-[10px] font-mono flex-1"
                  placeholder="#ffffff or transparent"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Margin */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label className="text-xs">Margin (quiet zone)</Label>
            <Badge variant="secondary" className="text-[10px] sm:text-[9px] tabular-nums px-1.5">
              {qrCustomization.margin} modules
            </Badge>
          </div>
          <Slider
            value={[qrCustomization.margin]}
            onValueChange={([v]) => setQRCustomization({ margin: v })}
            min={0}
            max={8}
            step={1}
          />
        </div>
      </div>
    </div>
  );
}
