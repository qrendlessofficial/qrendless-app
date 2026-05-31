/**
 * QRForge PRO - Mode Store
 * Switch between Single QR, Bulk QR, Customize, Scanner, Renamer, Decoder, and Converter modes
 */

import { create } from 'zustand';

export type AppMode = 'single' | 'bulk' | 'customize' | 'scanner' | 'renamer' | 'decoder' | 'converter';

interface ModeState {
  mode: AppMode;
  setMode: (mode: AppMode) => void;
}

export const useModeStore = create<ModeState>((set) => ({
  mode: 'single',
  setMode: (mode) => set({ mode }),
}));
