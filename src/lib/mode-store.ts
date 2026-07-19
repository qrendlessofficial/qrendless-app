/**
 * QREndless - Mode Store
 * Switch between Home, Single QR, Bulk QR, Customize, Scanner, Renamer, Decoder, Converter, and Protect modes
 */

import { create } from 'zustand';
import { createAutoSave } from '@/lib/auto-save';

export type AppMode = 'home' | 'single' | 'bulk' | 'customize' | 'scanner' | 'renamer' | 'decoder' | 'converter' | 'protect' | 'restyle' | 'decrypt-tool' | 'passgen';

interface ModeState {
  mode: AppMode;
  setMode: (mode: AppMode) => void;
}

export const useModeStore = create<ModeState>((set) => ({
  mode: 'home',
  setMode: (mode) => set({ mode }),
}));

createAutoSave(useModeStore, 'qrendless-autosave-mode');
