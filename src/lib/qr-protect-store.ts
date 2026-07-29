/**
 * QREndless - QR Protect Store
 * State management for the QR Code Password Protect tool.
 * Minimal store — the protect component manages its own visual state internally.
 */

import { create } from 'zustand';
import { createAutoSave } from './auto-save';

interface ProtectState {
  // Placeholder state — the protect component manages its own visual state internally.
  // This store exists to satisfy the PersistentTool auto-save contract.
  initialized: boolean;
}

export const useProtectStore = create<ProtectState>((set) => ({
  initialized: false,
  setInitialized: (val: boolean) => set({ initialized: val }),
}));

createAutoSave(useProtectStore, 'qrendless-autosave-protect');
