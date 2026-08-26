/**
 * QREndless - Business Card Template Engine
 * 50 templates across 5 categories: Corporate, Creative, Minimal, Bold, Luxury
 * Each template defines CSS rules that generate unique visual styles.
 * All layouts stay within QR 2,953-byte limit thanks to HTML minification.
 */

export interface TemplateConfig {
  id: string;
  name: string;
  category: 'corporate' | 'creative' | 'minimal' | 'bold' | 'luxury';
  fontFamily: string;
  headingWeight: number;
  bodyWeight: number;
  photoShape: 'circle' | 'square' | 'rounded-square';
  cardRadius: number;
  borderStyle: 'none' | 'solid' | 'dashed' | 'bottom-only' | 'left-accent';
  padding: number;
  layout: 'centered' | 'left-aligned' | 'split-header';
  letterSpacing: number;
  nameSize: number;
  titleSize: number;
}

export const TEMPLATE_CATEGORIES = [
  { id: 'all', label: 'All' },
  { id: 'corporate', label: 'Corporate' },
  { id: 'creative', label: 'Creative' },
  { id: 'minimal', label: 'Minimal' },
  { id: 'bold', label: 'Bold' },
  { id: 'luxury', label: 'Luxury' },
] as const;

const TEMPLATES: TemplateConfig[] = [
  // ─── Corporate (10) ─────────────────────────────────────────
  { id: 'silicon-valley', name: 'Silicon Valley', category: 'corporate', fontFamily: 'system-ui', headingWeight: 700, bodyWeight: 400, photoShape: 'circle', cardRadius: 12, borderStyle: 'none', padding: 20, layout: 'centered', letterSpacing: -0.5, nameSize: 18, titleSize: 12 },
  { id: 'wall-street', name: 'Wall Street', category: 'corporate', fontFamily: 'Georgia', headingWeight: 700, bodyWeight: 400, photoShape: 'square', cardRadius: 4, borderStyle: 'solid', padding: 18, layout: 'left-aligned', letterSpacing: 0, nameSize: 17, titleSize: 11 },
  { id: 'fortune-500', name: 'Fortune 500', category: 'corporate', fontFamily: 'system-ui', headingWeight: 600, bodyWeight: 400, photoShape: 'rounded-square', cardRadius: 8, borderStyle: 'bottom-only', padding: 22, layout: 'left-aligned', letterSpacing: -0.3, nameSize: 19, titleSize: 12 },
  { id: 'enterprise-blue', name: 'Enterprise Blue', category: 'corporate', fontFamily: 'system-ui', headingWeight: 700, bodyWeight: 500, photoShape: 'circle', cardRadius: 10, borderStyle: 'left-accent', padding: 20, layout: 'split-header', letterSpacing: -0.2, nameSize: 18, titleSize: 11 },
  { id: 'consulting-firm', name: 'Consulting Firm', category: 'corporate', fontFamily: 'Georgia', headingWeight: 700, bodyWeight: 400, photoShape: 'square', cardRadius: 2, borderStyle: 'solid', padding: 16, layout: 'left-aligned', letterSpacing: 0.5, nameSize: 16, titleSize: 10 },
  { id: 'banking-exec', name: 'Banking Executive', category: 'corporate', fontFamily: 'Georgia', headingWeight: 800, bodyWeight: 400, photoShape: 'circle', cardRadius: 6, borderStyle: 'solid', padding: 20, layout: 'centered', letterSpacing: 1, nameSize: 16, titleSize: 11 },
  { id: 'law-partner', name: 'Law Partner', category: 'corporate', fontFamily: 'Georgia', headingWeight: 700, bodyWeight: 400, photoShape: 'square', cardRadius: 0, borderStyle: 'solid', padding: 18, layout: 'left-aligned', letterSpacing: 0.8, nameSize: 17, titleSize: 10 },
  { id: 'medical-director', name: 'Medical Director', category: 'corporate', fontFamily: 'system-ui', headingWeight: 600, bodyWeight: 400, photoShape: 'rounded-square', cardRadius: 10, borderStyle: 'none', padding: 20, layout: 'centered', letterSpacing: -0.2, nameSize: 18, titleSize: 12 },
  { id: 'gov-official', name: 'Government Official', category: 'corporate', fontFamily: 'Georgia', headingWeight: 700, bodyWeight: 400, photoShape: 'square', cardRadius: 2, borderStyle: 'solid', padding: 16, layout: 'left-aligned', letterSpacing: 0.3, nameSize: 16, titleSize: 10 },
  { id: 'c-suite', name: 'C-Suite', category: 'corporate', fontFamily: 'system-ui', headingWeight: 800, bodyWeight: 400, photoShape: 'circle', cardRadius: 12, borderStyle: 'none', padding: 24, layout: 'split-header', letterSpacing: -0.5, nameSize: 20, titleSize: 12 },

  // ─── Creative (10) ──────────────────────────────────────────
  { id: 'tokyo-neon', name: 'Tokyo Neon', category: 'creative', fontFamily: 'system-ui', headingWeight: 800, bodyWeight: 400, photoShape: 'circle', cardRadius: 16, borderStyle: 'none', padding: 20, layout: 'centered', letterSpacing: -1, nameSize: 20, titleSize: 12 },
  { id: 'brooklyn-artist', name: 'Brooklyn Artist', category: 'creative', fontFamily: 'Georgia', headingWeight: 700, bodyWeight: 400, photoShape: 'rounded-square', cardRadius: 14, borderStyle: 'dashed', padding: 18, layout: 'left-aligned', letterSpacing: 0.2, nameSize: 19, titleSize: 11 },
  { id: 'helsinki-design', name: 'Helsinki Design', category: 'creative', fontFamily: 'system-ui', headingWeight: 300, bodyWeight: 300, photoShape: 'circle', cardRadius: 20, borderStyle: 'none', padding: 24, layout: 'centered', letterSpacing: 2, nameSize: 16, titleSize: 10 },
  { id: 'porto-craft', name: 'Porto Craft', category: 'creative', fontFamily: 'Georgia', headingWeight: 700, bodyWeight: 400, photoShape: 'square', cardRadius: 8, borderStyle: 'bottom-only', padding: 16, layout: 'left-aligned', letterSpacing: 0, nameSize: 18, titleSize: 11 },
  { id: 'melbourne-studio', name: 'Melbourne Studio', category: 'creative', fontFamily: 'system-ui', headingWeight: 600, bodyWeight: 400, photoShape: 'rounded-square', cardRadius: 12, borderStyle: 'none', padding: 20, layout: 'split-header', letterSpacing: -0.3, nameSize: 17, titleSize: 11 },
  { id: 'lagos-creative', name: 'Lagos Creative', category: 'creative', fontFamily: 'system-ui', headingWeight: 900, bodyWeight: 500, photoShape: 'circle', cardRadius: 0, borderStyle: 'solid', padding: 16, layout: 'centered', letterSpacing: -0.5, nameSize: 22, titleSize: 13 },
  { id: 'amsterdam-arts', name: 'Amsterdam Arts', category: 'creative', fontFamily: 'Georgia', headingWeight: 400, bodyWeight: 400, photoShape: 'circle', cardRadius: 24, borderStyle: 'none', padding: 22, layout: 'centered', letterSpacing: 1.5, nameSize: 15, titleSize: 10 },
  { id: 'seoul-pop', name: 'Seoul Pop', category: 'creative', fontFamily: 'system-ui', headingWeight: 800, bodyWeight: 400, photoShape: 'rounded-square', cardRadius: 18, borderStyle: 'none', padding: 20, layout: 'centered', letterSpacing: -1, nameSize: 19, titleSize: 11 },
  { id: 'nashville-music', name: 'Nashville Music', category: 'creative', fontFamily: 'Georgia', headingWeight: 700, bodyWeight: 400, photoShape: 'circle', cardRadius: 10, borderStyle: 'solid', padding: 18, layout: 'split-header', letterSpacing: 0, nameSize: 18, titleSize: 11 },
  { id: 'mumbai-film', name: 'Mumbai Film', category: 'creative', fontFamily: 'system-ui', headingWeight: 800, bodyWeight: 400, photoShape: 'rounded-square', cardRadius: 14, borderStyle: 'none', padding: 20, layout: 'centered', letterSpacing: -0.5, nameSize: 20, titleSize: 12 },

  // ─── Minimal (10) ───────────────────────────────────────────
  { id: 'berlin-minimal', name: 'Berlin Minimal', category: 'minimal', fontFamily: 'system-ui', headingWeight: 300, bodyWeight: 300, photoShape: 'circle', cardRadius: 4, borderStyle: 'none', padding: 24, layout: 'left-aligned', letterSpacing: 0.5, nameSize: 17, titleSize: 11 },
  { id: 'zurich-clean', name: 'Zurich Clean', category: 'minimal', fontFamily: 'system-ui', headingWeight: 400, bodyWeight: 300, photoShape: 'circle', cardRadius: 8, borderStyle: 'none', padding: 20, layout: 'centered', letterSpacing: 1, nameSize: 16, titleSize: 10 },
  { id: 'oslo-quiet', name: 'Oslo Quiet', category: 'minimal', fontFamily: 'system-ui', headingWeight: 300, bodyWeight: 300, photoShape: 'square', cardRadius: 0, borderStyle: 'bottom-only', padding: 20, layout: 'left-aligned', letterSpacing: 1, nameSize: 15, titleSize: 10 },
  { id: 'kyoto-zen', name: 'Kyoto Zen', category: 'minimal', fontFamily: 'Georgia', headingWeight: 400, bodyWeight: 400, photoShape: 'circle', cardRadius: 2, borderStyle: 'none', padding: 28, layout: 'centered', letterSpacing: 2, nameSize: 15, titleSize: 9 },
  { id: 'stockholm-lite', name: 'Stockholm Lite', category: 'minimal', fontFamily: 'system-ui', headingWeight: 400, bodyWeight: 300, photoShape: 'rounded-square', cardRadius: 6, borderStyle: 'none', padding: 22, layout: 'left-aligned', letterSpacing: 0.5, nameSize: 16, titleSize: 10 },
  { id: 'copenhagen-air', name: 'Copenhagen Air', category: 'minimal', fontFamily: 'system-ui', headingWeight: 300, bodyWeight: 300, photoShape: 'circle', cardRadius: 0, borderStyle: 'none', padding: 24, layout: 'centered', letterSpacing: 1.5, nameSize: 14, titleSize: 9 },
  { id: 'monaco-slim', name: 'Monaco Slim', category: 'minimal', fontFamily: 'system-ui', headingWeight: 400, bodyWeight: 300, photoShape: 'circle', cardRadius: 4, borderStyle: 'bottom-only', padding: 18, layout: 'left-aligned', letterSpacing: 0.8, nameSize: 17, titleSize: 10 },
  { id: 'singapore-neat', name: 'Singapore Neat', category: 'minimal', fontFamily: 'system-ui', headingWeight: 500, bodyWeight: 400, photoShape: 'rounded-square', cardRadius: 8, borderStyle: 'none', padding: 20, layout: 'left-aligned', letterSpacing: 0, nameSize: 16, titleSize: 11 },
  { id: 'budapest-sparse', name: 'Budapest Sparse', category: 'minimal', fontFamily: 'Georgia', headingWeight: 400, bodyWeight: 400, photoShape: 'circle', cardRadius: 0, borderStyle: 'none', padding: 30, layout: 'centered', letterSpacing: 2, nameSize: 14, titleSize: 9 },
  { id: 'lisbon-breeze', name: 'Lisbon Breeze', category: 'minimal', fontFamily: 'system-ui', headingWeight: 300, bodyWeight: 300, photoShape: 'rounded-square', cardRadius: 10, borderStyle: 'none', padding: 22, layout: 'centered', letterSpacing: 1, nameSize: 15, titleSize: 10 },

  // ─── Bold (10) ──────────────────────────────────────────────
  { id: 'nyc-bold', name: 'NYC Bold', category: 'bold', fontFamily: 'system-ui', headingWeight: 900, bodyWeight: 500, photoShape: 'square', cardRadius: 0, borderStyle: 'none', padding: 16, layout: 'left-aligned', letterSpacing: -1, nameSize: 24, titleSize: 13 },
  { id: 'marketing-maven', name: 'Marketing Maven', category: 'bold', fontFamily: 'system-ui', headingWeight: 800, bodyWeight: 500, photoShape: 'rounded-square', cardRadius: 12, borderStyle: 'none', padding: 20, layout: 'centered', letterSpacing: -0.5, nameSize: 22, titleSize: 13 },
  { id: 'startup-hustle', name: 'Startup Hustle', category: 'bold', fontFamily: 'system-ui', headingWeight: 900, bodyWeight: 600, photoShape: 'circle', cardRadius: 16, borderStyle: 'none', padding: 18, layout: 'split-header', letterSpacing: -1, nameSize: 21, titleSize: 12 },
  { id: 'la-screamer', name: 'LA Screamer', category: 'bold', fontFamily: 'system-ui', headingWeight: 900, bodyWeight: 400, photoShape: 'rounded-square', cardRadius: 20, borderStyle: 'none', padding: 16, layout: 'centered', letterSpacing: -1.5, nameSize: 26, titleSize: 14 },
  { id: 'london-impact', name: 'London Impact', category: 'bold', fontFamily: 'system-ui', headingWeight: 800, bodyWeight: 500, photoShape: 'square', cardRadius: 4, borderStyle: 'left-accent', padding: 18, layout: 'left-aligned', letterSpacing: -0.5, nameSize: 22, titleSize: 12 },
  { id: 'shanghai-power', name: 'Shanghai Power', category: 'bold', fontFamily: 'system-ui', headingWeight: 900, bodyWeight: 500, photoShape: 'circle', cardRadius: 0, borderStyle: 'none', padding: 14, layout: 'centered', letterSpacing: -1, nameSize: 24, titleSize: 13 },
  { id: 'dubai-gold', name: 'Dubai Gold', category: 'bold', fontFamily: 'Georgia', headingWeight: 800, bodyWeight: 500, photoShape: 'rounded-square', cardRadius: 14, borderStyle: 'solid', padding: 20, layout: 'centered', letterSpacing: 0, nameSize: 20, titleSize: 12 },
  { id: 'sf-disrupt', name: 'SF Disrupt', category: 'bold', fontFamily: 'system-ui', headingWeight: 900, bodyWeight: 600, photoShape: 'circle', cardRadius: 10, borderStyle: 'none', padding: 18, layout: 'split-header', letterSpacing: -1, nameSize: 20, titleSize: 12 },
  { id: 'saopaulo-vibe', name: 'São Paulo Vibe', category: 'bold', fontFamily: 'system-ui', headingWeight: 800, bodyWeight: 400, photoShape: 'rounded-square', cardRadius: 16, borderStyle: 'none', padding: 16, layout: 'centered', letterSpacing: -0.8, nameSize: 22, titleSize: 13 },
  { id: 'toronto-strong', name: 'Toronto Strong', category: 'bold', fontFamily: 'system-ui', headingWeight: 800, bodyWeight: 500, photoShape: 'square', cardRadius: 6, borderStyle: 'left-accent', padding: 18, layout: 'left-aligned', letterSpacing: -0.3, nameSize: 20, titleSize: 12 },

  // ─── Luxury (10) ────────────────────────────────────────────
  { id: 'manhattan-luxury', name: 'Manhattan Luxury', category: 'luxury', fontFamily: 'Georgia', headingWeight: 400, bodyWeight: 400, photoShape: 'circle', cardRadius: 8, borderStyle: 'solid', padding: 24, layout: 'centered', letterSpacing: 3, nameSize: 16, titleSize: 10 },
  { id: 'paris-chic', name: 'Paris Chic', category: 'luxury', fontFamily: 'Georgia', headingWeight: 400, bodyWeight: 400, photoShape: 'circle', cardRadius: 2, borderStyle: 'none', padding: 28, layout: 'centered', letterSpacing: 4, nameSize: 15, titleSize: 9 },
  { id: 'milan-fashion', name: 'Milan Fashion', category: 'luxury', fontFamily: 'Georgia', headingWeight: 400, bodyWeight: 300, photoShape: 'rounded-square', cardRadius: 4, borderStyle: 'solid', padding: 22, layout: 'left-aligned', letterSpacing: 2, nameSize: 16, titleSize: 10 },
  { id: 'london-mayfair', name: 'London Mayfair', category: 'luxury', fontFamily: 'Georgia', headingWeight: 700, bodyWeight: 400, photoShape: 'square', cardRadius: 0, borderStyle: 'solid', padding: 20, layout: 'left-aligned', letterSpacing: 1.5, nameSize: 17, titleSize: 10 },
  { id: 'hongkong-pinnacle', name: 'HK Pinnacle', category: 'luxury', fontFamily: 'Georgia', headingWeight: 400, bodyWeight: 400, photoShape: 'circle', cardRadius: 10, borderStyle: 'none', padding: 24, layout: 'centered', letterSpacing: 2.5, nameSize: 15, titleSize: 9 },
  { id: 'monaco-yacht', name: 'Monaco Yacht', category: 'luxury', fontFamily: 'Georgia', headingWeight: 400, bodyWeight: 400, photoShape: 'circle', cardRadius: 6, borderStyle: 'solid', padding: 26, layout: 'centered', letterSpacing: 3, nameSize: 14, titleSize: 9 },
  { id: 'geneva-private', name: 'Geneva Private', category: 'luxury', fontFamily: 'Georgia', headingWeight: 400, bodyWeight: 400, photoShape: 'square', cardRadius: 2, borderStyle: 'solid', padding: 20, layout: 'left-aligned', letterSpacing: 1.5, nameSize: 16, titleSize: 10 },
  { id: 'beverly-hills', name: 'Beverly Hills', category: 'luxury', fontFamily: 'Georgia', headingWeight: 400, bodyWeight: 300, photoShape: 'circle', cardRadius: 12, borderStyle: 'none', padding: 24, layout: 'centered', letterSpacing: 3, nameSize: 15, titleSize: 9 },
  { id: 'tokyo-ginza', name: 'Tokyo Ginza', category: 'luxury', fontFamily: 'system-ui', headingWeight: 300, bodyWeight: 300, photoShape: 'rounded-square', cardRadius: 4, borderStyle: 'solid', padding: 22, layout: 'left-aligned', letterSpacing: 2, nameSize: 16, titleSize: 10 },
  { id: 'sydney-harbour', name: 'Sydney Harbour', category: 'luxury', fontFamily: 'Georgia', headingWeight: 400, bodyWeight: 400, photoShape: 'circle', cardRadius: 8, borderStyle: 'bottom-only', padding: 24, layout: 'centered', letterSpacing: 2, nameSize: 15, titleSize: 9 },
];

export { TEMPLATES };

export function getTemplate(id: string): TemplateConfig {
  return TEMPLATES.find((t) => t.id === id) || TEMPLATES[0];
}

export function getTemplatesByCategory(category: string): TemplateConfig[] {
  if (category === 'all') return TEMPLATES;
  return TEMPLATES.filter((t) => t.category === category);
}
