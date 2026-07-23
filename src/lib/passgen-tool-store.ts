/**
 * QREndless — Standalone Password Generator Tool Store
 * 
 * Completely independent from the Password Protect tool.
 * Manages its own state for generating secure passwords.
 */

import { create } from 'zustand';
import { createAutoSave } from './auto-save';

export interface PassGenToolState {
  // Generated password
  generatedPassword: string;
  setGeneratedPassword: (pw: string) => void;
  pwLength: number;
  setPwLength: (len: number) => void;
  pwCharsets: Record<string, boolean>;
  setPwCharsets: (cs: Record<string, boolean>) => void;

  // Reset
  resetAll: () => void;
}

const initialPassGenState = {
  generatedPassword: '',
  pwLength: 16,
  pwCharsets: { lowercase: true, uppercase: true, numbers: true, symbols: true } as Record<string, boolean>,
};

export const usePassGenToolStore = create<PassGenToolState>((set) => ({
  ...initialPassGenState,

  setGeneratedPassword: (pw) => set({ generatedPassword: pw }),
  setPwLength: (len) => set({ pwLength: len }),
  setPwCharsets: (cs) => set({ pwCharsets: cs }),

  resetAll: () => set(initialPassGenState),
}));

createAutoSave(usePassGenToolStore, 'qrendless-autosave-passgen-tool');
