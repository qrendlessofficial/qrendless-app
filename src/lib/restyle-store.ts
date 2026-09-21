/**
 * QREndless - Restyle Store
 * State management for the QR Code Restyle tool.
 * Minimal store — the restyle component manages its own visual state internally.
 */

import { create } from 'zustand';
import { createAutoSave } from './auto-save';

interface RestyleState {
  // Placeholder state — the restyle component manages its own visual state internally.
  // This store exists to satisfy the PersistentTool auto-save contract.
  initialized: boolean;
}

export const useRestyleStore = create<RestyleState>((set) => ({
  initialized: false,
  setInitialized: (val: boolean) => set({ initialized: val }),
}));

createAutoSave(useRestyleStore, 'qrendless-autosave-restyle');
