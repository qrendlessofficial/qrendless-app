/**
 * QRForge PRO - Mode Store
 * Switch between Home, Single QR, Bulk QR, Customize, Scanner, Renamer, Decoder, Converter, and Protect modes
 */

import { create } from 'zustand';

export type AppMode = 'home' | 'single' | 'bulk' | 'customize' | 'scanner' | 'renamer' | 'decoder' | 'converter' | 'protect' | 'restyle';

interface ModeState {
  mode: AppMode;
  setMode: (mode: AppMode) => void;
}

export const useModeStore = create<ModeState>((set) => ({
  mode: 'home',
  setMode: (mode) => set({ mode }),
}));
