/**
 * Document Scanner — minimal UI store.
 *
 * Tracks whether the user has started working (captured or added a page).
 * Used by DocumentScannerLandingPage to collapse the SEO content below the
 * tool once the user begins scanning (same pattern as barcode-converter-store
 * in the Barcode Enhancer tool).
 *
 * Safety: self-contained new file. Does not modify any existing store.
 */

import { create } from 'zustand';

interface ScanStoreState {
  /** True once the user has captured/added at least one page. */
  working: boolean;
  setWorking: (v: boolean) => void;
}

export const useScanStore = create<ScanStoreState>((set) => ({
  working: false,
  setWorking: (v) => set({ working: v }),
}));
