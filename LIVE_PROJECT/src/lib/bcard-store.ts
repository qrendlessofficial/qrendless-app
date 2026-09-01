/**
 * QREndless - Business Card Store
 * Zustand store for QR Business Card generator
 */

import { create } from 'zustand';
import { createAutoSave } from '@/lib/auto-save';

export interface BCardData {
  fullName: string;
  jobTitle: string;
  company: string;
  phone: string;
  email: string;
  website: string;
  twitter: string;
  linkedin: string;
  github: string;
  instagram: string;
  photo: string; // base64 data URL
  theme: 'modern' | 'dark' | 'gradient' | 'minimal' | 'elegant' | 'bold';
  accentColor: string;
  templateId: string;
}

export const DEFAULT_BCARD_DATA: BCardData = {
  fullName: '',
  jobTitle: '',
  company: '',
  phone: '',
  email: '',
  website: '',
  twitter: '',
  linkedin: '',
  github: '',
  instagram: '',
  photo: '',
  theme: 'modern',
  accentColor: '#6366f1',
  templateId: 'silicon-valley',
};

export interface TemplatePreset {
  name: string;
  data: BCardData;
}

export const TEMPLATE_PRESETS: TemplatePreset[] = [
  {
    name: 'Tech Startup',
    data: {
      fullName: 'Alex Chen',
      jobTitle: 'CTO',
      company: 'NexusLabs',
      phone: '+1 415-555-0199',
      email: 'alex@nexuslabs.io',
      website: 'nexuslabs.io',
      twitter: '@nexuslabs',
      linkedin: 'linkedin.com/in/alexchen',
      github: 'github.com/alexchen',
      instagram: '',
      photo: '',
      theme: 'dark',
      accentColor: '#818cf8',
      templateId: 'silicon-valley',
    },
  },
  {
    name: 'Creative Agency',
    data: {
      fullName: 'Maya Rodriguez',
      jobTitle: 'Creative Director',
      company: 'PixelForge Studio',
      phone: '+1 323-555-0147',
      email: 'maya@pixelforge.co',
      website: 'pixelforge.co',
      twitter: '@pixelforge',
      linkedin: '',
      github: '',
      instagram: '@pixelforge.co',
      photo: '',
      theme: 'gradient',
      accentColor: '#f472b6',
      templateId: 'tokyo-neon',
    },
  },
  {
    name: 'Luxury Minimal',
    data: {
      fullName: 'James Harrington III',
      jobTitle: 'Managing Partner',
      company: 'Harrington & Associates',
      phone: '+1 212-555-0100',
      email: 'jh@harringtonlaw.com',
      website: 'harringtonlaw.com',
      twitter: '',
      linkedin: 'linkedin.com/in/jharrington',
      github: '',
      instagram: '',
      photo: '',
      theme: 'elegant',
      accentColor: '#d4a574',
      templateId: 'manhattan-luxury',
    },
  },
  {
    name: 'Dark Mode Dev',
    data: {
      fullName: 'Kai Nakamura',
      jobTitle: 'Senior Engineer',
      company: 'Vercel',
      phone: '',
      email: 'kai@vercel.com',
      website: 'kai.dev',
      twitter: '@kainakamura',
      linkedin: '',
      github: 'github.com/kainakamura',
      instagram: '',
      photo: '',
      theme: 'dark',
      accentColor: '#22d3ee',
      templateId: 'midnight-code',
    },
  },
  {
    name: 'Marketing Pro',
    data: {
      fullName: 'Sarah Mitchell',
      jobTitle: 'VP Marketing',
      company: 'GrowthScale',
      phone: '+1 646-555-0188',
      email: 'sarah@growthscale.com',
      website: 'growthscale.com',
      twitter: '@sarahm_gm',
      linkedin: 'linkedin.com/in/sarahmitchell',
      github: '',
      instagram: '@gmscale',
      photo: '',
      theme: 'bold',
      accentColor: '#fb923c',
      templateId: 'marketing-maven',
    },
  },
  {
    name: 'Event Networking',
    data: {
      fullName: 'David Park',
      jobTitle: 'Conference Speaker',
      company: 'TechConf Global',
      phone: '+1 510-555-0177',
      email: 'david@techconf.io',
      website: 'davidpark.tech',
      twitter: '@dpark_talks',
      linkedin: 'linkedin.com/in/davidpark',
      github: '',
      instagram: '',
      photo: '',
      theme: 'modern',
      accentColor: '#34d399',
      templateId: 'networking-pro',
    },
  },
];

interface BCardState {
  data: BCardData;
  activeTab: 'form' | 'preview' | 'qr';
  selectedPreset: number | null;
  setData: (data: Partial<BCardData>) => void;
  setActiveTab: (tab: 'form' | 'preview' | 'qr') => void;
  setSelectedPreset: (index: number | null) => void;
  resetData: () => void;
}

export const useBCardStore = create<BCardState>((set) => ({
  data: DEFAULT_BCARD_DATA,
  activeTab: 'form',
  selectedPreset: null,
  setData: (partial) => set((s) => ({ data: { ...s.data, ...partial } })),
  setActiveTab: (activeTab) => set({ activeTab }),
  setSelectedPreset: (selectedPreset) => set({ selectedPreset }),
  resetData: () => set({ data: DEFAULT_BCARD_DATA, selectedPreset: null }),
}));

createAutoSave(useBCardStore, 'qrendless-autosave-bcard');
