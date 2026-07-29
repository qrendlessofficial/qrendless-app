/**
 * QREndless - Template Store
 * State management for the QR Template Generator tool.
 * Minimal store — the template component manages its own visual state internally.
 */

import { create } from 'zustand';
import { createAutoSave } from './auto-save';

interface TemplateState {
  // Placeholder state — the template component manages its own visual state internally.
  // This store exists to satisfy the PersistentTool auto-save contract.
  initialized: boolean;
}

export const useTemplateStore = create<TemplateState>((set) => ({
  initialized: false,
  setInitialized: (val: boolean) => set({ initialized: val }),
}));

createAutoSave(useTemplateStore, 'qrendless-autosave-template');
