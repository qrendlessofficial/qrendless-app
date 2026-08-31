/**
 * QREndless — Logo Remover Store
 * Minimal Zustand store for auto-save/restore of Logo Remover state.
 */

import { create } from 'zustand';
import { createAutoSave } from '@/lib/auto-save';

interface LogoRemoverState {
  lastFileName: string;
  lastDecodedData: string;
  setLastFile: (name: string, data: string) => void;
}

export const useLogoRemoverStore = create<LogoRemoverState>((set) => ({
  lastFileName: '',
  lastDecodedData: '',
  setLastFile: (name, data) => set({ lastFileName: name, lastDecodedData: data }),
}));

createAutoSave(useLogoRemoverStore, 'qrendless-autosave-logo-remover');
