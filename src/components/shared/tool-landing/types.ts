/**
 * Tool Landing Framework — Shared Types
 * ─────────────────────────────────────────────────────────────────────────────
 * Data contracts for the UNIFIED tool landing structure, cloned 1:1 from the
 * master template (barcode-enhancer landing page).
 *
 * ZERO-HARM RULES:
 * - SEO metadata, URLs, tool engines and features are NEVER touched by this
 *   framework — it only renders the landing content sections BELOW the tool.
 * - Every section is optional: tools provide only the data they have; missing
 *   sections are skipped, never removed elsewhere.
 */

import type { LucideIcon } from 'lucide-react';

// ─── Section headers ─────────────────────────────────────────────────────────

export interface LandingSectionHeader {
  badge: string;
  title: string;
  description: string;
  /** Tailwind classes for the badge chip. Defaults to the master's primary style. */
  badgeColor?: string;
}

// ─── Demo image hero (Section 3) ─────────────────────────────────────────────

export interface LandingDemo {
  imageSrc: string;
  imageAlt: string;
  title: string;
  description: string;
  badge: string;
  features: string[];
  /** Intrinsic image dimensions for microdata (defaults: 864 x 1152). */
  imageWidth?: string;
  imageHeight?: string;
  /** Microdata encoding format (defaults: image/png). */
  encodingFormat?: string;
}

// ─── How it works steps (Section 4) ──────────────────────────────────────────

export interface LandingStep {
  num: string;
  title: string;
  description: string;
  icon: LucideIcon;
  /** Optional bullet details. Omit or pass [] when a tool only has a short
   * description — the card renders without the checklist (master keeps 3-5). */
  details?: string[];
}

// ─── Feature spotlight cards (Section 5) ─────────────────────────────────────

export interface LandingFeature {
  icon: LucideIcon;
  title: string;
  description: string;
  /** Optional bullet details (right panel of the spotlight card). When empty
   * the card renders as a single full-width panel — never an empty box. */
  details?: string[];
  badges?: string[];
  /** Gradient classes for the icon tile, e.g. 'bg-primary' or 'from-primary-gradient-from to-primary-gradient-to'. */
  color?: string;
  /** Light-mode gradient classes for the left panel. */
  lightBg?: string;
  /** Dark-mode gradient classes for the left panel. */
  darkBg?: string;
}

// ─── Download formats grid (Section 6) ───────────────────────────────────────

export interface LandingFormat {
  icon: LucideIcon;
  name: string;
  label: string;
  description: string;
  color?: string;
}

// ─── Type / mode cards (Section 7) ───────────────────────────────────────────

export interface LandingType {
  icon: LucideIcon;
  title: string;
  description: string;
  when: string;
  color?: string;
}

// ─── Live controls grid (Section 8) ──────────────────────────────────────────

export interface LandingControl {
  icon: LucideIcon;
  title: string;
  description: string;
}

// ─── Compare mode panel (Section 9) ──────────────────────────────────────────

export interface LandingCompare {
  badge: string;
  title: string;
  description: string;
  bullets: string[];
  beforeLabel?: string;
  afterLabel?: string;
}

// ─── Security grid (Section 10) ──────────────────────────────────────────────

export interface LandingSecurityPoint {
  icon: LucideIcon;
  title: string;
  description: string;
}

// ─── Use cases (Section 11, gradient) ────────────────────────────────────────

export interface LandingUseCase {
  icon: LucideIcon;
  title: string;
  description: string;
  /** Optional tag chips. Omit or pass [] when a tool has no real tags. */
  tags?: string[];
}

// ─── Problems solved (Section 12) ────────────────────────────────────────────

export interface LandingProblem {
  problem: string;
  solution: string;
}

// ─── FAQ (Section 14) ────────────────────────────────────────────────────────

export interface LandingFaq {
  q: string;
  a: string;
}

// ─── Final CTA (Section 16) ──────────────────────────────────────────────────

export interface LandingCtaBadge {
  icon: LucideIcon;
  text: string;
}

export interface LandingFinalCta {
  badge: string;
  title: string;
  description: string;
  badges: LandingCtaBadge[];
  tagline: string;
}

// ─── Free forever (Section 13) ───────────────────────────────────────────────

export interface LandingFreeForever {
  badge: string;
  title: string;
  description: string;
  items: string[];
  guaranteeTitle: string;
  guaranteeText: string;
  guaranteeBadges: string[];
}

// ─── Full landing data ───────────────────────────────────────────────────────

export interface ToolLandingData {
  /** SEO hero block rendered directly below the tool. */
  heroTitle: string;
  heroDescription: string;
  demo?: LandingDemo;
  steps?: { header: LandingSectionHeader; items: LandingStep[] };
  features?: { header: LandingSectionHeader; items: LandingFeature[] };
  formats?: { header: LandingSectionHeader; items: LandingFormat[] };
  types?: { header: LandingSectionHeader; items: LandingType[] };
  controls?: { header: LandingSectionHeader; items: LandingControl[] };
  compare?: LandingCompare;
  security?: { header: LandingSectionHeader; items: LandingSecurityPoint[] };
  useCases?: { header: LandingSectionHeader; items: LandingUseCase[] };
  problems?: { header: LandingSectionHeader; items: LandingProblem[] };
  freeForever?: LandingFreeForever;
  faq?: { header: LandingSectionHeader; items: LandingFaq[] };
  finalCta?: LandingFinalCta;
}
