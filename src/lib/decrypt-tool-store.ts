/**
 * QREndless — Standalone Decrypt Tool Store
 * 
 * Completely independent from the Password Protect tool.
 * Manages its own state for decrypting QREndless encrypted QR codes.
 */

import { create } from 'zustand';
import { createAutoSave } from './auto-save';

export interface DecryptToolState {
  // Input
  decryptInput: string;
  setDecryptInput: (input: string) => void;
  decryptPassword: string;
  setDecryptPassword: (pw: string) => void;

  // Output
  decryptedText: string | null;
  setDecryptedText: (text: string | null) => void;
  isDecrypting: boolean;
  setIsDecrypting: (v: boolean) => void;
  decryptError: string | null;
  setDecryptError: (err: string | null) => void;

  // Reset
  resetAll: () => void;
}

const initialDecryptState = {
  decryptInput: '',
  decryptPassword: '',
  decryptedText: null as string | null,
  isDecrypting: false,
  decryptError: null as string | null,
};

export const useDecryptToolStore = create<DecryptToolState>((set) => ({
  ...initialDecryptState,

  setDecryptInput: (input) => set({ decryptInput: input, decryptError: null }),
  setDecryptPassword: (pw) => set({ decryptPassword: pw, decryptError: null }),
  setDecryptedText: (text) => set({ decryptedText: text }),
  setIsDecrypting: (v) => set({ isDecrypting: v }),
  setDecryptError: (err) => set({ decryptError: err }),

  resetAll: () => set(initialDecryptState),
}));

createAutoSave(useDecryptToolStore, 'qrendless-autosave-decrypt-tool', {
  exclude: ['isDecrypting', 'decryptPassword'],
});
