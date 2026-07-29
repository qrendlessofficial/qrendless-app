'use client';

/**
 * RestyleLandingPage — QR Code Restyle Tool
 * ─────────────────────────────────────────────────────────────────────────────
 * Placeholder component for the QR Code Restyle tool.
 * This tool allows users to restyle existing QR codes with new colors,
 * patterns, and visual effects while keeping them scannable.
 */

import { Palette } from 'lucide-react';

export default function RestyleLandingPage() {
  return (
    <div className="flex flex-col items-center justify-center h-full p-8 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 mb-4">
        <Palette className="h-8 w-8 text-primary" />
      </div>
      <h2 className="text-2xl font-bold mb-2">QR Restyle</h2>
      <p className="text-muted-foreground max-w-md">
        Transform your QR codes with new colors, patterns, and visual effects.
        Coming soon!
      </p>
    </div>
  );
}
