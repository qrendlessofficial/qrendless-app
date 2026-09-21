'use client';

/**
 * QRTemplateApp — QR Code Template Generator
 * ─────────────────────────────────────────────────────────────────────────────
 * Placeholder component for the QR Code Template Generator tool.
 * This tool allows users to create QR codes from professional templates
 * for business cards, events, restaurants, WiFi, and more.
 */

import { Wand2 } from 'lucide-react';

export default function QRTemplateApp() {
  return (
    <div className="flex flex-col items-center justify-center h-full p-8 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 mb-4">
        <Wand2 className="h-8 w-8 text-primary" />
      </div>
      <h2 className="text-2xl font-bold mb-2">QR Template Generator</h2>
      <p className="text-muted-foreground max-w-md">
        Create QR codes from professional templates for business cards,
        events, restaurants, and more. Coming soon!
      </p>
    </div>
  );
}
