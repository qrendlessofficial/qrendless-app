'use client';

/**
 * QRForge PRO — Scanner Enhanced Wrapper
 *
 * Wraps the bulletproof ScannerApp with comprehensive SEO & ad content
 * from the existing ScannerAdSection component.
 *
 * Architecture:
 *   - Section A: ScannerApp (UNTOUCHED — the core scanning engine)
 *   - Section B: ScannerAdSection (1,500+ words of keyword-rich SEO content)
 *
 * This wrapper solves the "Thin Content" SEO trap. Without it, Google
 * sees only a few buttons and tabs. With it, Google indexes deep technical
 * content about Web Workers, Zero-Trust Architecture, Multi-format scanning,
 * and industry-specific use cases — the signals needed to rank #1.
 *
 * Zero risk: If the SEO section has a bug, the scanner still works perfectly.
 */

import { ScannerApp } from '@/components/qr/ScannerApp';
import ScannerAdSection from '@/components/qr/ScannerAdSection';

export function ScannerEnhanced() {
  return (
    <div className="flex flex-col w-full overflow-x-hidden">

      {/* ═══════════════════════════════════════════════════════════════════════
          SECTION A: THE CORE SCANNER TOOL (UNTOUCHED)
          This is the enterprise-grade, production-hardened scanner engine.
          2,110 lines of camera, upload, bulk, bounding boxes, PII masking,
          dedup, torch/zoom, worker pool — all running at 24fps.
          DO NOT MODIFY. If this breaks, the entire tool breaks.
          ═══════════════════════════════════════════════════════════════════════ */}
      <div className="flex-1 min-h-0">
        <ScannerApp />
      </div>

      {/* ═══════════════════════════════════════════════════════════════════════
          SECTION B: SEO & ADVERTISEMENT CONTENT
          848 lines of deep, keyword-rich technical content that transforms
          this page from "Thin Content" to "Authoritative Landing Page".

          Why this matters:
          1. Google Ranking: 1,500+ words of semantic content about
             WebAssembly, Zero-Trust, Multi-format scanning, Industry use cases
          2. AdSense: Gives context keywords (Enterprise, Logistics, Pharma,
             Barcode) for high-CPM B2B ad targeting
          3. Dwell Time: FAQ + Feature sections keep users on page longer
          4. Zero Risk: Bug in SEO text ≠ broken scanner
          ═══════════════════════════════════════════════════════════════════════ */}
      <div className="w-full border-t border-border/40">
        <ScannerAdSection />
      </div>

    </div>
  );
}

export default ScannerEnhanced;
