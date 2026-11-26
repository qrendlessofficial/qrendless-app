'use client';

/**
 * Crash Monitor mount — global capture agent installer.
 * ═══════════════════════════════════════════════════════════════════════════
 * Renders NOTHING, adds ZERO DOM/SEO/layout weight. Installs the self-silencing
 * capture engine (src/lib/crash/capture.ts) exactly once on the client, on
 * every page of the site. All logic is try/caught — this component can never
 * crash the site it watches.
 * ═══════════════════════════════════════════════════════════════════════════
 */

import { useEffect } from 'react';
import { initCapture } from '@/lib/crash/capture';

export function CrashMonitor() {
  useEffect(() => {
    initCapture();
  }, []);
  return null;
}
