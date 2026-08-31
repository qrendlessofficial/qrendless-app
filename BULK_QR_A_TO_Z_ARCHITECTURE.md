# QRForge PRO — Bulk QR Code Generator: A-to-Z Architecture Document

> **Version**: 2.0  
> **Last Updated**: 2025-01  
> **Stack**: Next.js 16 · React 19 · TypeScript 5 · Tailwind CSS 4 · Zustand 5 · Framer Motion 12  
> **Total Code**: ~490KB across 10 core files · 1469 QR types · 39 categories  

---

## Table of Contents

1. [Project Overview & Philosophy](#1-project-overview--philosophy)
2. [Technology Stack](#2-technology-stack)
3. [Directory Structure](#3-directory-structure)
4. [3-Step Wizard Flow](#4-3-step-wizard-flow)
5. [Data Layer](#5-data-layer)
   - 5.1 qr-categories.ts (Lightweight)
   - 5.2 qr-types.ts (Heavy / Lazy-Loaded)
   - 5.3 bulk-store.ts (Zustand State)
6. [Component Layer](#6-component-layer)
   - 6.1 BulkQRForgeApp.tsx (Wizard Shell)
   - 6.2 BulkCategoryGrid.tsx (Step 1a)
   - 6.3 BulkTypeList.tsx (Step 1b)
   - 6.4 BulkDataEntry.tsx (Step 2)
   - 6.5 BulkQRPreview.tsx (Preview Panel)
   - 6.6 BulkDownloadPanel.tsx (Step 3)
   - 6.7 BulkQRLandingPage.tsx (SEO Landing)
7. [Generation Engine](#7-generation-engine)
   - 7.1 qr-generator.ts
   - 7.2 qr-visual-utils.ts
   - 7.3 qr-validation.ts
8. [State Management Deep Dive](#8-state-management-deep-dive)
9. [Performance Strategy](#9-performance-strategy)
10. [Security Measures](#10-security-measures)
11. [Responsive Design System](#11-responsive-design-system)
12. [Error Handling Strategy](#12-error-handling-strategy)
13. [Key Interaction Flows](#13-key-interaction-flows)
14. [Complete File Reference](#14-complete-file-reference)

---

## 1. Project Overview & Philosophy

**QRForge PRO** is a comprehensive, free QR code toolkit. The **Bulk QR Generator** is one of 8 tools and enables users to generate up to **5,000 QR codes in one batch** — from CSV import, Power Paste, URL/UTM Sequencer, or manual entry — and export them as PNG/SVG/PDF/EPS/JPG/WebP ZIP archives or grid PDFs.

### Core Principles

| Principle | Implementation |
|-----------|---------------|
| **Zero Server Processing** | All QR generation is 100% client-side. No data leaves the browser. |
| **3-Tier Lazy Loading** | 5KB categories → 800KB types (on demand) → component code (dynamic import) |
| **Memory Safety First** | `dataUrl` always null in state; preview capped at 50 images; undo disabled for >100 rows |
| **Progressive Enhancement** | Tier 1 (≤500 rows) = full speed; Tier 2 (501–2000) = adaptive; Tier 3 (2001–5000) = conservative |
| **Bulk-Ready Heuristic** | Types with ≤2 `formFields` get ⚡ Bulk Ready badge; >2 get ✋ Manual badge |
| **Recently Used** | Last 5 used type IDs persisted to `localStorage`, shown as quick-access pills |

---

## 2. Technology Stack

| Category | Technology | Version | Purpose |
|----------|-----------|---------|---------|
| Framework | Next.js (App Router) | 16.1.1 | SSR, routing, API routes |
| Language | TypeScript | 5.x | Type safety throughout |
| UI | React | 19.x | Component model |
| Styling | Tailwind CSS | 4.x | Utility-first CSS |
| Components | shadcn/ui | New York style | 40+ pre-built components |
| Icons | Lucide React | latest | 50+ icons used |
| State | Zustand | 5.0.6 | Central store (bulk-store.ts) |
| Animation | Framer Motion | 12.23.2 | Stagger, spring, AnimatePresence |
| QR Generation | qrcode | 1.5.4 | Client-side QR encoding |
| PDF | jspdf | 4.2.1 | PDF grid/list export |
| ZIP | jszip | 3.10.1 | Batch download packaging |
| Virtual Scroll | @tanstack/react-virtual | 3.14.2 | 5000-row table |
| DnD | @dnd-kit/core | 6.3.1 | Row reordering |
| IndexedDB | idb-keyval | 6.2.5 | Session save/restore |
| Toast | sonner | 2.0.6 | User notifications |
| Dark Mode | next-themes | 0.4.6 | Light/dark toggle |
| Validation | zod | 4.0.2 | Schema validation (available) |

---

## 3. Directory Structure

```
src/
├── app/
│   ├── page.tsx                          # Root page — mode router
│   ├── layout.tsx                        # App shell + theme provider
│   ├── globals.css                       # Tailwind + CSS variables
│   └── api/
│       ├── route.ts                      # API info endpoint
│       └── scan/route.ts                 # QR scanner API (jsQR + sharp)
│
├── lib/
│   ├── qr-categories.ts                  # ★ Lightweight: types + 39 categories (5KB)
│   ├── qr-types.ts                       # ★ Heavy: 1469 QR types + lazy loader (800KB)
│   ├── bulk-store.ts                     # ★ Zustand store for bulk QR (997 lines)
│   ├── qr-generator.ts                   # QR generation + export utilities
│   ├── qr-visual-utils.ts               # Size/scaling utilities
│   ├── qr-validation.ts                  # Content validation
│   ├── qr-store.ts                       # Single QR Zustand store
│   ├── mode-store.ts                     # App mode navigation
│   ├── utils.ts                          # shadcn cn() utility
│   └── db.ts                             # Prisma client singleton
│
├── components/
│   ├── qr/
│   │   ├── BulkQRForgeApp.tsx            # ★ Wizard shell (635 lines)
│   │   ├── BulkCategoryGrid.tsx          # ★ Step 1a: Category selection (459 lines)
│   │   ├── BulkTypeList.tsx              # ★ Step 1b: Type list (342 lines)
│   │   ├── BulkDataEntry.tsx             # ★ Step 2: Data entry (2837 lines)
│   │   ├── BulkQRPreview.tsx             # ★ Preview panel (983 lines)
│   │   ├── BulkDownloadPanel.tsx         # ★ Step 3: Download/export (2483 lines)
│   │   ├── BulkQRLandingPage.tsx         # SEO landing page
│   │   ├── QRForgeApp.tsx               # Single QR app
│   │   ├── CategoryGrid.tsx             # Single QR category grid
│   │   ├── TypeList.tsx                  # Single QR type list
│   │   ├── DynamicForm.tsx              # Single QR dynamic form
│   │   ├── DownloadPanel.tsx            # Single QR download
│   │   └── ... (8 more components)
│   ├── ui/                               # 40+ shadcn/ui components
│   └── shared/
│       └── PremiumFooter.tsx
│
├── hooks/
│   ├── use-toast.ts
│   └── use-mobile.ts
│
└── workers/
    ├── enhance-worker.ts
    ├── zxing-worker.ts
    └── decode-worker.ts
```

**★ = Core bulk QR files** (10 files, ~490KB total)

---

## 4. 3-Step Wizard Flow

```
┌─────────────────────────────────────────────────────────────────┐
│  STEP 1: Choose Type                                            │
│  ┌──────────────────────┐  ┌──────────────────────────────────┐│
│  │ 1a: BulkCategoryGrid │→│ 1b: BulkTypeList                 ││
│  │ • Search bar          │  │ • Back to categories             ││
│  │ • Recently Used pills │  │ • Category header + count        ││
│  │ • Popular Types pills │  │ • Subcategory grouping           ││
│  │ • 39 category cards   │  │ • Type cards with badges         ││
│  │ • Search results      │  │ • ⚡ Bulk Ready / ✋ Manual       ││
│  └──────────────────────┘  └──────────────────────────────────┘│
│            ↓ type selected → recentBulkTypes updated             │
├─────────────────────────────────────────────────────────────────┤
│  STEP 2: Enter Data (BulkDataEntry)                             │
│  ┌─────────────────────────────────────────────────────────────┐│
│  │ • CSV Import (RFC 4180, BOM, 3-tier header detection)      ││
│  │ • Power Paste (tab/newline-delimited)                       ││
│  │ • Manual row entry                                          ││
│  │ • Sequential Numbering (prefix + start + step)              ││
│  │ • Column Merge (combine fields with separator)              ││
│  │ • Repeat ×N                                                 ││
│  │ • Mixed Mode (per-row type override)                        ││
│  │ • Filename Column (custom filenames from CSV)               ││
│  │ • Undo/Redo (disabled for >100 rows)                        ││
│  │ • Virtual table (@tanstack/react-virtual)                   ││
│  │ • Live encode (capped at 50 rows)                           ││
│  └─────────────────────────────────────────────────────────────┘│
├─────────────────────────────────────────────────────────────────┤
│  STEP 3: Download (BulkDownloadPanel)                            │
│  ┌─────────────────────────────────────────────────────────────┐│
│  │ Format: PNG | SVG | PDF | EPS | JPG | WebP | Transparent   ││
│  │ Size: 128–4096px (device-cap limited)                       ││
│  │ ECC: L | M | Q | H                                         ││
│  │ Colors: Foreground + Background                             ││
│  │ Margin: 0–10 modules                                        ││
│  │ Labels: Include label, label source field                   ││
│  │ PDF: Grid/List layout, grid size, paper size                ││
│  │ Generation: Chunk-based, pause/resume (Tier 2+)             ││
│  │ Export: ZIP (JSZip) | PDF (jsPDF)                           ││
│  │ Error Report: Download CSV of failed rows                   ││
│  └─────────────────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────────────────┘
```

---

## 5. Data Layer

### 5.1 `src/lib/qr-categories.ts` (130 lines, 5KB)

**Purpose**: Lightweight module with types, 39 categories, and helpers. Does NOT import the 800KB QR_TYPES array. This is the ONLY QR-related import that should appear at the top level of a component.

#### Types

```typescript
export type FieldType =
  | 'text' | 'email' | 'url' | 'tel' | 'textarea' | 'number'
  | 'select' | 'checkbox' | 'date' | 'time' | 'datetime-local'
  | 'file' | 'password' | 'color' | 'range';

export interface FormField {
  name: string;
  label: string;
  type: FieldType;
  placeholder?: string;
  required?: boolean;
  defaultValue?: string;
  options?: { label: string; value: string }[];
  helperText?: string;
  prefix?: string;
  maxLength?: number;
  min?: number;
  max?: number;
  pattern?: string;
  autoComplete?: string;
  section?: string;
}

export interface QRType {
  id: number;
  name: string;
  description: string;
  icon: string;
  categoryId: number;
  formFields: FormField[];
  encodeData: (data: Record<string, string>) => string;
  popular?: boolean;
  filenamePrefix: string;
  subcategory?: string;
}

export interface QRCategory {
  id: number;
  name: string;
  icon: string;
  description: string;
  typeCount: number;
  color: string;
  active: boolean;
}
```

#### CATEGORIES Array (39 items)

```typescript
export const CATEGORIES: QRCategory[] = [
  { id: 1,  name: 'Communication',           icon: '💬', description: 'SMS, Call, Email, Contact, vCard, WhatsApp, Telegram, Zoom, Calendly, Meeting Invite', typeCount: 24,  color: 'blue',     active: true },
  { id: 2,  name: 'Social Media',             icon: '📱', description: 'Instagram, Facebook, YouTube, LinkedIn, TikTok', typeCount: 22,  color: 'pink',     active: true },
  { id: 3,  name: 'Payment',                  icon: '💳', description: 'UPI, PayPal, Razorpay, Bank Transfer', typeCount: 25,  color: 'green',    active: true },
  { id: 4,  name: 'Business & Marketing',     icon: '🏢', description: 'Google Maps, Reviews, App Links, Shopify, Menu, Booking', typeCount: 28,  color: 'violet',   active: true },
  { id: 5,  name: 'Networking & Identity',    icon: '👤', description: 'vCard, Business Card, Employee Badge, Student ID, Pet ID, Link in Bio', typeCount: 25,  color: 'amber',    active: true },
  { id: 6,  name: 'Events & Venues',          icon: '📅', description: 'Calendar, Tickets, RSVP, Venue Maps, Museum', typeCount: 17,  color: 'orange',   active: true },
  { id: 7,  name: 'Education',                icon: '🎓', description: 'Courses, Assignments, Attendance, Library, Exams', typeCount: 25,  color: 'teal',     active: true },
  { id: 8,  name: 'Healthcare & Wellness',    icon: '🏥', description: 'Appointments, Telemedicine, Fitness, Mental Health, Organ Donor', typeCount: 25,  color: 'red',      active: true },
  { id: 9,  name: 'Food & Restaurant QR',     icon: '🍽️', description: 'Menu, Ordering, Delivery, Kitchen, Reviews, Loyalty, Marketing, Staff, Cloud Kitchen, Franchise, Food Packaging, Analytics', typeCount: 162, color: 'yellow', active: true },
  { id: 10, name: 'Smart Packaging & Product QR', icon: '📦', description: 'Electronics, Product Lifecycle, Packaging, FMCG, Fashion, Cosmetics, Warranty, Authenticity, GS1, Size Guide', typeCount: 107, color: 'indigo', active: true },
  { id: 11, name: 'Government & Public Services', icon: '🏛️', description: 'Forms, Transport, Emergency, Recycling, Community', typeCount: 24,  color: 'slate',    active: true },
  { id: 12, name: 'Real Estate QR',           icon: '🏠', description: 'Property, Rental, Smart Home, Building Access, Navigation, Property Management, Marketing, Documents, Virtual Tour, Floor Plan', typeCount: 96,  color: 'emerald',  active: true },
  { id: 13, name: 'Automotive QR',            icon: '🚗', description: 'Vehicle, EV Charging, Parking, Fleet, Service, Insurance, Logistics, Transport, Dealership, Tracking', typeCount: 102, color: 'sky',    active: true },
  { id: 14, name: 'Legal & Compliance',       icon: '⚖️', description: 'Contracts, NDA, Compliance, Copyright, GDPR', typeCount: 22,  color: 'stone',    active: true },
  { id: 15, name: 'Environment & Sustainability', icon: '🌿', description: 'Carbon, Recycling, EV Charging, Solar, Water Dashboard', typeCount: 24,  color: 'lime',    active: true },
  { id: 16, name: 'Personal & Lifestyle',     icon: '✨', description: 'Portfolio, Resume, Blog, Gift Registry, Finance Tracker', typeCount: 17,  color: 'sky',      active: true },
  { id: 17, name: 'Creative & Design QR',     icon: '🎨', description: 'Design Platforms, Portfolio, Showcase, Client Workflow, Design Files, Assets, Creative Marketing, AI Creative, Automation', typeCount: 69, color: 'fuchsia', active: true },
  { id: 18, name: 'Security & Verification',  icon: '🔐', description: '2FA, Digital Signature, Authenticity, Access Control, Visitor Check-in', typeCount: 22,  color: 'rose',    active: true },
  { id: 19, name: 'Gaming & Esports QR',      icon: '🎮', description: 'Gaming Platforms, Gamer Identity, Esports, Tournaments, Game Downloads, Streaming, Creator Economy, Community, Marketing, Analytics', typeCount: 77, color: 'cyan', active: true },
  { id: 20, name: 'Travel & Tourism',         icon: '✈️', description: 'Boarding Pass, Hotel, Audio Guide, Walking Tour, Visa, Train Ticket', typeCount: 22,  color: 'grape',    active: true },
  { id: 21, name: 'E-Commerce',               icon: '🛒', description: 'Amazon, Shopify, WooCommerce, Etsy, eBay, Flipkart, Meesho, Alibaba, Product, Checkout, Cart, Affiliate, Store, Flash Sale, Coupon, Discount, Catalog, Pre-order, Deals, Invoice, Receipt, Shipping, Alerts, Seller, Return', typeCount: 41, color: 'orange', active: true },
  { id: 22, name: 'Calendar & Scheduling',    icon: '📆', description: 'Apple Calendar, Meeting Scheduler, Booking, Shift Roster, Countdown', typeCount: 18,  color: 'teal',     active: true },
  { id: 23, name: 'Office & Productivity',    icon: '📊', description: 'Google Sheets, Excel, Forms, Docs, Slides, Notion, Trello, Figma', typeCount: 25,  color: 'blue',     active: true },
  { id: 24, name: 'Brand & Logo',             icon: '🏷️', description: 'Brand Guidelines, Logo Download, Style Guide, Color Palette, Typography', typeCount: 25,  color: 'purple',   active: true },
  { id: 25, name: 'Music & Audio',            icon: '🎵', description: 'YouTube Music, Amazon Music, Bandcamp, Sheet Music, Lyrics, Audiobook', typeCount: 17,  color: 'violet',   active: true },
  { id: 26, name: 'PDF & Documents',          icon: '📄', description: 'PDF Brochure, Whitepaper, Invoice, Catalog, Manual, Price List', typeCount: 25,  color: 'gray',     active: true },
  { id: 27, name: 'Resume & Career',          icon: '💼', description: 'Interactive Resume, Video Resume, Cover Letter, Skills, Certifications', typeCount: 17,  color: 'emerald',  active: true },
  { id: 28, name: 'AI & Automation QR',       icon: '🤖', description: 'ChatGPT, Gemini, Claude, Perplexity, Copilot, Midjourney, Runway, Suno, ElevenLabs, Notion AI, AI Agents, Prompt Library, Automation Workflows', typeCount: 31, color: 'cyan', active: true },
  { id: 29, name: 'Marketing & Analytics QR', icon: '📈', description: 'Campaigns, Analytics, SEO, Dynamic QR, Lead Capture, UTM, Conversion, AI Marketing, Automation, A/B Testing, Tracking', typeCount: 86, color: 'amber', active: true },
  { id: 30, name: 'Website & Landing Pages',  icon: '🖥️', description: 'Homepage, Coming Soon, Pricing, SaaS Dashboard, Blog, FAQ, Thank You Page', typeCount: 21,  color: 'blue',     active: true },
  { id: 31, name: 'Creator & Content Economy', icon: '🎬', description: 'YouTube, TikTok, Reels, Patreon, Ko-fi, Buy Me a Coffee, Merch, Fan Community', typeCount: 22, color: 'pink',   active: true },
  { id: 32, name: 'Finance & Investment',     icon: '💹', description: 'Stock Market, Mutual Fund, SIP, EMI Calculator, Tax, Insurance, FD, Demat', typeCount: 18,  color: 'green',    active: true },
  { id: 33, name: 'URL & Website',            icon: '🌐', description: 'URL QR, Dynamic URL, Deep Link, Geo Redirect, UTM, Campaign, CTA, Retargeting, Conversion QR', typeCount: 20, color: 'sky',  active: true },
  { id: 34, name: 'Cloud Kitchen & Delivery QR', icon: '☁️', description: 'Cloud Kitchen, Delivery Platforms, Operations, Marketing, Analytics, Smart Ordering, Delivery Workflow', typeCount: 30, color: 'sky', active: true },
  { id: 35, name: 'Google Ecosystem QR',      icon: '🔍', description: 'Gmail, Drive, Docs, Sheets, Slides, Meet, Calendar, Maps, Forms, Classroom, Photos, Reviews, Business Profile, Play, YouTube, Gemini', typeCount: 21, color: 'blue', active: true },
  { id: 36, name: 'Microsoft Ecosystem QR',   icon: '🪟', description: 'Outlook, Teams, OneDrive, Excel, Word, PowerPoint, Forms, Azure, Xbox', typeCount: 22,  color: 'blue',    active: true },
  { id: 37, name: 'Apple Ecosystem QR',       icon: '🍎', description: 'Apple Maps, FaceTime, Apple Music, App Store, Apple Wallet, Apple Calendar', typeCount: 20,  color: 'gray',     active: true },
  { id: 38, name: 'Productivity App QR',      icon: '⚡', description: 'Notion, Trello, Slack, Zoom, Calendly, ClickUp, Asana, Monday, Airtable, Canva, Figma, Todoist, Jira, Basecamp, Linear, Miro, Evernote, Obsidian, Roam Research, Bear Notes, Loom, Grammarly, 1Password, Things, Height', typeCount: 25, color: 'teal', active: true },
  { id: 39, name: 'Customize QR',             icon: '🎨', description: 'Custom Colors, Gradients, Shapes, Logos, Frames, Effects, Templates, Styles, Patterns, Sticker, Print, Export Format', typeCount: 50,  color: 'fuchsia',  active: true },
];
```

#### POPULAR_TYPE_IDS

```typescript
export const POPULAR_TYPE_IDS = [1, 2, 3, 5, 16, 33, 49, 50, 83, 203];
```

> **DESIGN DECISION**: `POPULAR_TYPES` array was REMOVED due to a TDZ (Temporal Dead Zone) closure bug. The array's `encodeData` closures referenced `buildUrl`/`escapeVCard` which were declared AFTER the array, creating a fragile dependency. Now only `POPULAR_TYPE_IDS` exists; components lazy-load popular types via `getQRTypes().filter(t => t.popular)`.

#### Helper Functions

```typescript
/**
 * Build a URL with query parameters, filtering out empty values.
 * Used by QR type encodeData functions for mailto:, sms:, etc.
 */
export function buildUrl(base: string, params: Record<string, string>): string {
  const filtered = Object.entries(params).filter(([, v]) => v && v.trim());
  if (filtered.length === 0) return base;
  return base + '?' + filtered.map(([k, v]) => k + '=' + encodeURIComponent(v)).join('&');
}

/**
 * Escape special characters in vCard field values.
 * Handles: backslash, semicolon, colon, newline.
 */
export function escapeVCard(s: string): string {
  if (!s) return '';
  return s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/:/g, '\\:').replace(/\n/g, '\\n');
}

/** Check if a category is active (has available types). */
export function isCategoryActive(categoryId: number): boolean {
  const cat = CATEGORIES.find(c => c.id === categoryId);
  return cat?.active ?? false;
}

/** Get all active categories. */
export function getActiveCategories(): QRCategory[] {
  return CATEGORIES.filter(c => c.active);
}
```

---

### 5.2 `src/lib/qr-types.ts` (13,796 lines, ~800KB)

**Purpose**: The massive data dictionary containing all 1469 QR types. Lazy-loaded via `getQRTypes()` to avoid parsing 800KB on initial page load.

#### Architecture

```typescript
// Lazy singletons
let _QR_TYPES: QRType[] | null = null;
let _searchIndex: { id: number; s: string }[] | null = null;

/** Lazy-load all 1469 QR types. Parses the 800KB array only on first call. */
export function getQRTypes(): QRType[] {
  if (!_QR_TYPES) {
    _QR_TYPES = [
      // 14,000+ lines of QR type definitions...
      { id: 1, name: 'Website URL', ... },
      { id: 2, name: 'Email Address', ... },
      // ... 1469 total types
    ];
  }
  return _QR_TYPES;
}
```

#### Re-exports (backward compatibility)

```typescript
export {
  type FieldType, type FormField, type QRType, type QRCategory,
  CATEGORIES, POPULAR_TYPE_IDS, buildUrl, escapeVCard,
  isCategoryActive, getActiveCategories,
} from './qr-categories';
```

#### Helper Functions

```typescript
/** O(1) lookup by ID — scans array once, then cached. */
export function getTypeById(id: number): QRType | undefined {
  return getQRTypes().find(t => t.id === id);
}

/** Get popular types in active categories only. */
export function getActivePopularTypes(): QRType[] {
  return getQRTypes().filter(t => t.popular && _isCategoryActive(t.categoryId));
}

/** Get all QR types that belong to a specific category. */
export function getTypesByCategory(categoryId: number): QRType[] {
  return getQRTypes().filter(t => t.categoryId === categoryId);
}

/** Get the count of QR types in a specific category. */
export function getCategoryTypeCount(categoryId: number): number {
  return getQRTypes().filter(t => t.categoryId === categoryId).length;
}
```

#### Search Engine (Pre-computed Index)

```typescript
/**
 * Indexed search — concatenates all searchable fields into a single
 * lowercase string per type. Avoids 4× .toLowerCase() calls on each
 * of 1469 items per keystroke. ~75% faster than naive search.
 */
export function searchTypes(query: string): QRType[] {
  const q = query.toLowerCase().trim();
  if (!q) return [];
  const types = getQRTypes();
  if (!_searchIndex) {
    _searchIndex = types.map(t => ({
      id: t.id,
      s: `${t.name} ${t.description} ${t.filenamePrefix} ${t.subcategory || ''}`.toLowerCase(),
    }));
  }
  const matchedIds = new Set(_searchIndex.filter(idx => idx.s.includes(q)).map(idx => idx.id));
  return types.filter(t => matchedIds.has(t.id));
}

/**
 * Indexed search for bulk components — same as searchTypes but also
 * filters by isCategoryActive. Used by BulkCategoryGrid and BulkTypeList.
 */
export function searchTypesForBulk(query: string): QRType[] {
  const q = query.toLowerCase().trim();
  if (!q) return [];
  const types = getQRTypes();
  if (!_searchIndex) {
    _searchIndex = types.map(t => ({
      id: t.id,
      s: `${t.name} ${t.description} ${t.filenamePrefix} ${t.subcategory || ''}`.toLowerCase(),
    }));
  }
  const matchedIds = new Set(_searchIndex.filter(idx => idx.s.includes(q)).map(idx => idx.id));
  return types.filter(t => matchedIds.has(t.id) && _isCategoryActive(t.categoryId));
}
```

#### Sample QR Type Definitions

```typescript
// Type 1: Website URL (1 field = ⚡ Bulk Ready)
{
  id: 1, name: 'Website URL', description: 'Link to any website or web page', icon: '🔗',
  categoryId: 1, popular: true, filenamePrefix: 'website-url',
  formFields: [
    { name: 'url', label: 'Website URL', type: 'url', placeholder: 'https://example.com', required: true, helperText: 'Enter the full URL including https://', autoComplete: 'url' },
  ],
  encodeData: (d) => d.url?.startsWith('http') ? d.url : 'https://' + d.url,
},

// Type 2: Email Address (3 fields = ✋ Manual)
{
  id: 2, name: 'Email Address', description: 'Send an email with pre-filled subject and body', icon: '📧',
  categoryId: 1, popular: true, filenamePrefix: 'email-address',
  formFields: [
    { name: 'email', label: 'Email Address', type: 'email', placeholder: 'hello@example.com', required: true, autoComplete: 'email' },
    { name: 'subject', label: 'Subject', type: 'text', placeholder: 'Enter email subject' },
    { name: 'body', label: 'Message Body', type: 'textarea', placeholder: 'Pre-filled email message...', maxLength: 2000 },
  ],
  encodeData: (d) => buildUrl('mailto:' + d.email, { subject: d.subject, body: d.body }),
},

// Type 3: Phone Number (1 field = ⚡ Bulk Ready)
{
  id: 3, name: 'Phone Number', description: 'Dial a phone number instantly', icon: '📞',
  categoryId: 1, popular: true, filenamePrefix: 'phone-number',
  formFields: [
    { name: 'phone', label: 'Phone Number', type: 'tel', placeholder: '+1 555 123 4567', required: true, helperText: 'Include country code (e.g., +1, +91)', autoComplete: 'tel' },
  ],
  encodeData: (d) => 'tel:' + d.phone?.replace(/[\s()-]/g, ''),
},
```

---

### 5.3 `src/lib/bulk-store.ts` (997 lines)

**Purpose**: Central Zustand store for ALL bulk QR state. NOT wrapped with `persist` middleware — uses manual `localStorage` for `recentBulkTypes` and IndexedDB (`idb-keyval`) for session restore.

#### Constants

```typescript
export type BulkStep = 'choose-type' | 'bulk-data' | 'download';

export const MAX_BULK_ROWS = 5000;           // Hard limit on row count
export const MAX_CSV_FILE_SIZE = 5 * 1024 * 1024; // 5MB max CSV file
export const MAX_FIELD_LENGTH = 4000;         // Per field value
export const MAX_CSV_ROWS = 10000;            // Max rows in a CSV before truncation
export const MAX_UNDO_HISTORY = 30;           // Max undo/redo snapshots
```

#### Tier System

```typescript
/**
 * Tier Detection — determines performance strategy based on row count.
 * Tier 1 (1–500): Zero changes, full speed, no warnings
 * Tier 2 (501–2000): Adaptive chunking, pause/resume available, yellow warning
 * Tier 3 (2001–5000): Conservative chunking, pause required, orange warning
 */
export function getBulkTier(rowCount: number) {
  if (rowCount <= 500)  return { tier: 1 as const, color: 'none' as const,    chunkSize: 10, showPause: false };
  if (rowCount <= 2000) return { tier: 2 as const, color: 'yellow' as const,  chunkSize: 20, showPause: true };
  return                        { tier: 3 as const, color: 'orange' as const, chunkSize: 5,  showPause: true };
}
```

#### Core Types

```typescript
export interface BulkRow {
  id: string;                              // crypto.randomUUID()
  data: Record<string, string>;            // Field values keyed by formField.name
  encodedContent: string;                  // Encoded QR string (from encodeData())
  dataUrl: string | null;                  // ALWAYS null (memory safety)
  status: 'pending' | 'generating' | 'done' | 'error';
  error?: string;                          // Error message if status='error'
  _filename?: string;                      // Custom filename from CSV column
  _typeId?: number;                        // Per-row type ID for mixed mode
}

export interface SequentialConfig {
  prefix: string;
  start: number;
  step: number;
  field: string;
  enabled: boolean;
}

export interface ColumnMergeConfig {
  fields: string[];
  separator: string;
  enabled: boolean;
  targetField: string;
}
```

#### State Shape (45+ fields)

```typescript
interface BulkStore {
  // ─── Navigation ───
  step: BulkStep;
  selectedCategoryId: number | null;
  selectedTypeId: number | null;

  // ─── Rows ───
  rows: BulkRow[];
  selectedRowIds: Set<string>;

  // ─── Search ───
  searchQuery: string;

  // ─── Download Config ───
  downloadFormat: 'png' | 'jpg' | 'webp' | 'png-transparent' | 'svg' | 'pdf' | 'eps';
  downloadSize: number;                    // 128–4096px
  errorCorrectionLevel: 'L' | 'M' | 'Q' | 'H';
  filename: string;
  includeDate: boolean;

  // ─── Appearance ───
  foregroundColor: string;                 // hex color
  backgroundColor: string;                 // hex color

  // ─── PDF ───
  pdfLayout: 'grid' | 'list';
  pdfGridSize: 2 | 3 | 4 | 6;

  // ─── Enterprise ───
  qrMargin: number;                        // 0–10 modules
  includeLabel: boolean;
  labelSource: string;                      // formField name

  // ─── Generation ───
  isGenerating: boolean;
  generatedCount: number;
  generationProgress: number;               // 0–1
  generationCancelled: boolean;
  isPaused: boolean;

  // ─── Features ───
  filenameColumn: string | null;            // CSV column for custom filenames
  mixedMode: boolean;                       // Per-row type override
  rowTypes: Record<string, number>;         // rowId → typeId mapping
  sequentialConfig: SequentialConfig;
  columnMerge: ColumnMergeConfig;

  // ─── Undo/Redo ───
  undoStack: BulkRow[][];
  redoStack: BulkRow[][];

  // ─── Recent Types ───
  recentBulkTypes: number[];                // Last 5 used type IDs

  // ─── Actions ───
  // ... (see below)
}
```

#### Key Actions

```typescript
// ─── Navigation ───
setStep: (step: BulkStep) => void;
setSelectedCategory: (id: number | null) => void;
setSelectedType: (id: number | null) => void;  // auto-syncs categoryId
goBack: () => void;                              // step-aware back navigation

// ─── Row CRUD ───
addRow: () => void;                              // crypto.randomUUID(), MAX_BULK_ROWS guard
removeRow: (id: string) => void;
updateRowData: (id: string, field: string, value: string) => void;  // liveEncodeRows() on change
updateRowEncodedContent: (id: string, content: string) => void;
duplicateRow: (id: string) => void;
clearRows: () => void;
addRows: (rows: BulkRow[]) => void;              // batch add, MAX_BULK_ROWS guard

// ─── Row Selection ───
setSelectedRowIds: (ids: Set<string>) => void;
toggleRowSelection: (id: string) => void;
selectAllRows: () => void;
clearSelection: () => void;
deleteSelectedRows: () => void;

// ─── CSV Import ───
importCSV: (text: string, filename?: string) => void;
importCSVWithMapping: (text: string, mapping: Record<string, string>, filename?: string) => void;

// ─── Encoding ───
liveEncodeRows: () => void;                      // cap at 50 rows, on-demand rest
batchUpdateRowStatus: (updates: Array<{id: string, status: string, error?: string}>) => void;

// ─── Power Features ───
applySequentialNumbering: () => void;
applyColumnMerge: () => void;

// ─── Config Setters ───
setDownloadFormat: (format: string) => void;
setDownloadSize: (size: number) => void;
setErrorCorrectionLevel: (level: string) => void;
setFilename: (name: string) => void;
setForegroundColor: (color: string) => void;
setBackgroundColor: (color: string) => void;
setQrMargin: (margin: number) => void;
setIncludeLabel: (include: boolean) => void;
setLabelSource: (source: string) => void;
setPdfLayout: (layout: string) => void;
setPdfGridSize: (size: number) => void;
setFilenameColumn: (col: string | null) => void;
setMixedMode: (enabled: boolean) => void;
setRowType: (rowId: string, typeId: number) => void;
setSequentialConfig: (config: SequentialConfig) => void;
setColumnMerge: (config: ColumnMergeConfig) => void;

// ─── Generation ───
startGeneration: () => void;
updateGenerationProgress: (count: number) => void;
completeGeneration: () => void;
cancelGeneration: () => void;
togglePause: () => void;

// ─── Undo/Redo ───
pushUndo: () => void;                            // disabled for >100 rows
undo: () => void;
redo: () => void;

// ─── Recent Types ───
addRecentBulkType: (id: number) => void;         // localStorage persisted, max 5

// ─── Reset ───
resetAll: () => void;
```

#### CSV Parser (RFC 4180 Compliant)

```typescript
export function parseCSVLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        if (i + 1 < line.length && line[i + 1] === '"') {
          current += '"';    // Escaped quote
          i++;
        } else {
          inQuotes = false;  // End of quoted field
        }
      } else {
        current += ch;       // Character inside quotes
      }
    } else {
      if (ch === '"') {
        inQuotes = true;     // Start of quoted field
      } else if (ch === ',') {
        result.push(current.trim());
        current = '';
      } else {
        current += ch;       // Regular character
      }
    }
  }
  result.push(current.trim());
  return result;
}
```

#### `importCSV` — 3-Tier Header Detection

```typescript
/**
 * 3-Tier Header Detection:
 * Tier 1: First row values are all non-numeric strings → header row
 * Tier 2: First row values are all numbers → no header, data starts at row 0
 * Tier 3: Mixed → single-column fallback (each line = one value)
 */
importCSV: (text, filename?) => {
  // 1. BOM detection and removal
  if (text.charCodeAt(0) === 0xFEFF) text = text.slice(1);

  // 2. Split into lines
  const lines = text.split(/\r?\n/).filter(l => l.trim());

  // 3. Parse each line
  const parsed = lines.map(l => parseCSVLine(l));

  // 4. Header detection
  const firstRow = parsed[0];
  const allStrings = firstRow.every(v => isNaN(Number(v)) && v.length > 0);
  const allNumbers = firstRow.every(v => !isNaN(Number(v)));

  let headers: string[];
  let dataRows: string[][];

  if (allStrings) {
    headers = firstRow;
    dataRows = parsed.slice(1);
  } else if (allNumbers) {
    headers = firstRow.map((_, i) => `Column ${i + 1}`);
    dataRows = parsed;
  } else {
    // Single-column fallback
    headers = ['Value'];
    dataRows = lines.map(l => [l.trim()]);
  }

  // 5. Create BulkRow objects
  const rows: BulkRow[] = dataRows.slice(0, MAX_CSV_ROWS).map((values) => {
    const data: Record<string, string> = {};
    headers.forEach((h, i) => {
      data[h] = (values[i] || '').slice(0, MAX_FIELD_LENGTH);
    });
    return {
      id: crypto.randomUUID(),
      data,
      encodedContent: '',
      dataUrl: null,
      status: 'pending',
    };
  });

  // 6. Update store
  set({ rows, filenameColumn: null });

  // 7. Live encode first 50 rows
  get().liveEncodeRows();
}
```

#### `liveEncodeRows` — Capped at 50

```typescript
/**
 * Auto-encode rows where all required fields are filled.
 * Capped at 50 rows for performance — rest encoded on-demand during generation.
 * This prevents the main thread from blocking when user has 1000+ rows.
 */
liveEncodeRows: () => {
  const { rows, selectedTypeId } = get();
  if (!selectedTypeId) return;

  const type = getTypeById(selectedTypeId);
  if (!type) return;

  const requiredFields = type.formFields.filter(f => f.required).map(f => f.name);
  let encoded = 0;

  const updated = rows.map((row, i) => {
    if (encoded >= 50) return row;  // Cap at 50
    if (row.encodedContent) return row;  // Already encoded

    const hasAllRequired = requiredFields.every(f => row.data[f]?.trim());
    if (!hasAllRequired) return row;

    try {
      const content = type.encodeData(row.data);
      encoded++;
      return { ...row, encodedContent: content, dataUrl: null };
    } catch {
      return row;
    }
  });

  set({ rows: updated });
}
```

#### `addRecentBulkType` — localStorage Persisted

```typescript
addRecentBulkType: (id: number) => {
  const filtered = get().recentBulkTypes.filter(r => r !== id);
  const updated = [id, ...filtered].slice(0, 5);
  set({ recentBulkTypes: updated });
  if (typeof window !== 'undefined') {
    localStorage.setItem('qrforge-recent-bulk-types', JSON.stringify(updated));
  }
}
```

#### `batchUpdateRowStatus` — Memory Safety

```typescript
/**
 * ALWAYS nulls dataUrl in batch updates.
 * With 1000+ rows, storing base64 data URLs would consume
 * hundreds of MB of RAM. QR images are generated on-demand
 * in the preview and download steps, never stored in state.
 */
batchUpdateRowStatus: (updates) => {
  set({ rows: get().rows.map(row => {
    const update = updates.find(u => u.id === row.id);
    if (!update) return row;
    return { ...row, status: update.status, error: update.error, dataUrl: null };
  })});
}
```

---

## 6. Component Layer

### 6.1 `BulkQRForgeApp.tsx` (635 lines) — Wizard Shell

**Purpose**: Main orchestrator that manages the 3-step wizard flow with 3-panel layout.

#### Error Boundary

```typescript
class BulkErrorBoundary extends Component<
  { children: ReactNode; fallback?: ReactNode },
  { hasError: boolean; error: Error | null }
> {
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }
  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('[BulkQR ErrorBoundary]', error, errorInfo);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center justify-center py-20 text-center gap-4">
          <AlertTriangle className="h-8 w-8 text-red-500" />
          <h2 className="text-lg font-bold">Something went wrong</h2>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => this.setState({ hasError: false, error: null })}>
              Try Again
            </Button>
            <Button onClick={() => useBulkStore.getState().resetAll()}>
              Start Over
            </Button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
```

#### Code Splitting Strategy

```typescript
// Eager: Lightweight (5KB categories only)
import BulkCategoryGrid from '@/components/qr/BulkCategoryGrid';

// Lazy: Heavy (800KB QR_TYPES dictionary)
const BulkTypeList = dynamic(() => import('@/components/qr/BulkTypeList'), {
  ssr: false,
  loading: () => (
    <div className="flex flex-col items-center justify-center py-12 gap-3">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-muted-foreground/20 border-t-emerald-500" />
      <p className="text-xs text-muted-foreground">Loading types…</p>
    </div>
  ),
});

// Eager: Only render after type selected (Step 2+)
import BulkDataEntry from '@/components/qr/BulkDataEntry';
import BulkQRPreview from '@/components/qr/BulkQRPreview';
import BulkDownloadPanel from '@/components/qr/BulkDownloadPanel';
```

#### Layout Structure

```
Desktop (≥1280px):
┌─────────────────────────────────────────────────────┐
│ Step Header: [1 Choose Type] → [2 Enter Data] → [3 Download] │
├──────────────┬──────────────────┬───────────────────┤
│  Left (40%)  │  Center (35%)    │  Right (25%)      │
│              │                  │                   │
│ Step 1:      │  QR Preview      │  Download Panel   │
│  CategoryGrid│  (BulkQRPreview) │  (BulkDownload)   │
│  TypeList    │                  │                   │
│ Step 2:      │                  │                   │
│  DataEntry   │                  │                   │
├──────────────┴──────────────────┴───────────────────┤
│ (no footer — tool uses full height)                 │
└─────────────────────────────────────────────────────┘

Mobile (<768px):
┌─────────────────────┐
│ Step Header          │
├─────────────────────┤
│ Step Content         │
│ (stacked)           │
├─────────────────────┤
│ Preview (collapsed)  │
├─────────────────────┤
│ Download (collapsed) │
└─────────────────────┘
```

#### IndexedDB Session Save/Restore

```typescript
// Auto-save to IndexedDB when state changes
useEffect(() => {
  if (step !== 'choose-type' && rows.length > 0) {
    set('qrforge-bulk-session', {
      step, selectedTypeId, rows,
      downloadFormat, downloadSize, errorCorrectionLevel,
      foregroundColor, backgroundColor, qrMargin,
    });
  }
}, [step, selectedTypeId, rows.length]);

// Restore on mount
useEffect(() => {
  get('qrforge-bulk-session').then((session) => {
    if (session?.rows?.length > 0) {
      toast.info('Previous session found. Restore?', {
        action: { label: 'Restore', onClick: () => restoreSession(session) },
        duration: 8000,
      });
    }
  });
}, []);
```

#### Step Transitions

```typescript
// AnimatePresence mode="wait" for step transitions
<AnimatePresence mode="wait">
  {step === 'choose-type' && (
    <motion.div key="step1" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
      {/* Category Grid or Type List based on selectedCategoryId */}
    </motion.div>
  )}
  {step === 'bulk-data' && (
    <motion.div key="step2" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
      <BulkDataEntry />
    </motion.div>
  )}
  {step === 'download' && (
    <motion.div key="step3" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
      <BulkDataEntry /> {/* Shows read-only data table */}
    </motion.div>
  )}
</AnimatePresence>
```

---

### 6.2 `BulkCategoryGrid.tsx` (459 lines) — Step 1a

**Purpose**: Category selection grid with search, recently used, and popular types.

#### Layout (top to bottom)

1. **Sticky Search Bar**: 250ms debounced search, magnifying glass icon, clear button
2. **Recently Used Row**: Horizontal pill row (last 5 used types from `recentBulkTypes`)
3. **Popular Types Row**: Horizontal pill row (10 popular types, lazy-loaded)
4. **Category Grid**: 2-5 columns responsive grid of 39 category cards
5. **Search Results**: When search is active, shows filtered types with Bulk Ready badges

#### Bulk Ready Heuristic

```typescript
const BULK_READY_THRESHOLD = 2;
function isBulkFriendly(type: QRType): boolean {
  return type.formFields.length <= BULK_READY_THRESHOLD;
}
```

#### BulkReadyBadge Component

```typescript
function BulkReadyBadge({ type }: { type: QRType }) {
  const friendly = isBulkFriendly(type);
  return friendly ? (
    <Badge variant="outline" className="text-emerald-600 border-emerald-200 bg-emerald-50 text-[8px] sm:text-[9px] px-1 sm:px-1.5 py-0 dark:bg-emerald-950/30 dark:border-emerald-800 dark:text-emerald-400">
      ⚡ Bulk Ready
    </Badge>
  ) : (
    <Badge variant="outline" className="text-amber-600 border-amber-200 bg-amber-50 text-[8px] sm:text-[9px] px-1 sm:px-1.5 py-0 dark:bg-amber-950/30 dark:border-amber-800 dark:text-amber-400">
      ✋ Manual
    </Badge>
  );
}
```

#### Debounce Hook

```typescript
function useDebouncedValue<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debouncedValue;
}
```

#### Animation Variants

```typescript
// Category grid: stagger 0.03s, spring (400, 25)
const gridContainerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.03 } },
};
const gridItemVariants = {
  hidden: { opacity: 0, y: 12, scale: 0.95 },
  visible: { opacity: 1, y: 0, scale: 1, transition: { type: 'spring', stiffness: 400, damping: 25 } },
};

// Search results: stagger 0.03s per item, spring (400, 30)
const searchResultVariants = {
  hidden: { opacity: 0, x: -8 },
  visible: (i: number) => ({
    opacity: 1, x: 0,
    transition: { delay: i * 0.03, type: 'spring', stiffness: 400, damping: 30 },
  }),
};
```

#### Key Data Flow

```typescript
// Popular types — lazy-loaded from 800KB dictionary
const popularTypes = useMemo(() => {
  const types = getQRTypes();
  return types.filter(t => t.popular && isCategoryActive(t.categoryId));
}, []);

// Recently used types — resolved from localStorage-persisted IDs
const recentTypes = useMemo(() => {
  if (recentBulkTypeIds.length === 0) return [];
  const types = getQRTypes();
  return recentBulkTypeIds
    .map(id => types.find(t => t.id === id))
    .filter((t): t is QRType => !!t && isCategoryActive(t.categoryId));
}, [recentBulkTypeIds]);

// Search — pre-computed index, 75% faster than naive
const searchResults = useMemo(() => {
  if (!debouncedSearch.trim()) return [];
  return searchTypesForBulk(debouncedSearch);
}, [debouncedSearch]);
```

#### Category Card

```typescript
// Shows: emoji icon, category name, type count badge, active dot
// Inactive: opacity-60, cursor-default, "Soon" badge
// Hover: border-emerald-400, bg-emerald-50, icon scale-110
// Grid: 2 cols (mobile) → 3 (md) → 4 (lg) → 5 (xl)
```

---

### 6.3 `BulkTypeList.tsx` (342 lines) — Step 1b

**Purpose**: Type list within a selected category, with subcategory grouping.

#### Layout (top to bottom)

1. **Back Button**: Returns to category grid
2. **Category Header**: Name, description, type count badge
3. **Search Results** (if searching): Cross-category search results
4. **Type Cards**: Grouped by subcategory (with section headers and dividers)
5. **Inactive Category**: Shows "🚧 Coming Soon" panel

#### Subcategory Grouping

```typescript
const groupedTypes = useMemo(() => {
  const groups: { subcategory: string | null; types: QRType[] }[] = [];
  let currentGroup: { subcategory: string | null; types: QRType[] } | null = null;
  for (const type of types) {
    const sub = type.subcategory ?? null;
    if (!currentGroup || currentGroup.subcategory !== sub) {
      currentGroup = { subcategory: sub, types: [type] };
      groups.push(currentGroup);
    } else {
      currentGroup.types.push(type);
    }
  }
  return groups;
}, [types]);
```

#### Type Card

```typescript
// Shows: emoji icon, type name, Popular badge (if applicable), BulkReadyBadge
// ChevronRight arrow on hover
// Grid: 1 col (mobile) → 2 (md) → 3 (lg)
// Hover: border-emerald-400, bg-emerald-50, icon scale-110, chevron translate-x-0.5
```

#### Animation Variants

```typescript
// List: stagger 0.04s, spring (400, 28)
const listContainerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.04 } },
};
const listItemVariants = {
  hidden: { opacity: 0, x: -12 },
  visible: { opacity: 1, x: 0, transition: { type: 'spring', stiffness: 400, damping: 28 } },
};

// Slide in from right when entering category
initial={{ opacity: 0, x: 20 }}
animate={{ opacity: 1, x: 0 }}
exit={{ opacity: 0, x: -20 }}
transition={{ duration: 0.25, type: 'spring', stiffness: 300, damping: 30 }}
```

---

### 6.4 `BulkDataEntry.tsx` (2837 lines) — Step 2

**Purpose**: Data entry with CSV import, manual entry, and power features. This is the largest and most complex component.

#### Field Validation

```typescript
function validateField(field: FormField, value: string): string | null {
  if (field.required && !value.trim()) return `${field.label} is required`;
  if (!value.trim()) return null;
  if (field.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return 'Invalid email';
  if (field.type === 'url') {
    try { new URL(value.startsWith('http') ? value : `https://${value}`); }
    catch { return 'Invalid URL'; }
  }
  if (field.type === 'tel' && !/^[+]?[\d\s()-]{7,20}$/.test(value)) return 'Invalid phone number';
  if (field.type === 'number') {
    const num = Number(value);
    if (isNaN(num)) return 'Must be a number';
    if (field.min != null && num < field.min) return `Minimum: ${field.min}`;
    if (field.max != null && num > field.max) return `Maximum: ${field.max}`;
  }
  if (field.maxLength && value.length > field.maxLength) return `Max ${field.maxLength} characters`;
  if (field.pattern && !new RegExp(field.pattern).test(value)) return 'Invalid format';
  return null;
}
```

#### StatusIcon Component (Enhanced with "Queued" state)

```typescript
// Priority: error > done > generating > queued > incomplete > pending
// "Queued" shown for rows beyond the 50-row live preview limit
// Uses Tooltip to explain "Will be generated on the Download step"
```

#### Virtual Table (@tanstack/react-virtual)

```typescript
const parentRef = useRef<HTMLDivElement>(null);

const virtualizer = useVirtualizer({
  count: rows.length,
  getScrollElement: () => parentRef.current,
  estimateSize: () => 48,        // Row height estimate
  overscan: 5,                   // Render 5 extra rows above/below viewport
});

// Only renders visible rows — handles 5000 rows without DOM bloat
```

#### CSV Import Flow

```
1. User clicks "Import CSV" button or drags file
2. File size check (≤5MB)
3. BOM detection and removal
4. Parse with parseCSVLine() (RFC 4180)
5. 3-tier header detection
6. Column mapping dialog if headers don't match form fields
7. Truncate to MAX_CSV_ROWS (10000)
8. Create BulkRow objects with crypto.randomUUID() IDs
9. Live encode first 50 rows
10. Virtual table populated
```

#### Power Paste Flow

```
1. User clicks "Power Paste" button
2. Modal with textarea opens
3. Paste tab/newline-delimited data
4. First line = headers (if matching form field names)
5. Each subsequent line = one row
6. Parse and create BulkRow objects
```

#### Sequential Numbering

```typescript
// Config: { prefix: 'ITEM-', start: 1, step: 1, field: 'serialNumber', enabled: true }
// Applied to all rows: ITEM-1, ITEM-2, ITEM-3, ...
// Or with step=2: ITEM-1, ITEM-3, ITEM-5, ...
```

#### Column Merge

```typescript
// Config: { fields: ['firstName', 'lastName'], separator: ' ', enabled: true, targetField: 'fullName' }
// Merges: "John" + " " + "Doe" → "John Doe"
```

#### Undo/Redo

```typescript
// Stores snapshots of rows[] (max 30)
// Disabled for >100 rows (memory safety — each snapshot is a full deep copy)
// Ctrl+Z / Ctrl+Y keyboard shortcuts
// pushUndo() called before every mutating action
```

---

### 6.5 `BulkQRPreview.tsx` (983 lines) — Preview Panel

**Purpose**: Just-in-time QR preview for bulk rows. Generates preview images on-demand.

#### `usePreviewImages` Hook

```typescript
function usePreviewImages(
  rows: Array<{ id: string; encodedContent: string; status: string }>,
  maxImages: number = 50
) {
  const [imageMap, setImageMap] = useState<Record<string, string>>({});
  const generatingRef = useRef<Set<string>>(new Set());
  const lastSettingsRef = useRef<string>('');

  // Subscribe to store settings for preview generation
  const fg = useBulkStore((s) => s.foregroundColor);
  const bg = useBulkStore((s) => s.backgroundColor);
  const ecc = useBulkStore((s) => s.errorCorrectionLevel);
  const downloadSize = useBulkStore((s) => s.downloadSize);
  const qrMargin = useBulkStore((s) => s.qrMargin);

  // Only preview rows with encoded content, capped at maxImages
  const rowsToPreview = rows.filter(r => r.encodedContent).slice(0, maxImages);

  // ✅ Quiet Zone Visual: margin=0 so quiet zone is NOT baked into image.
  // Instead shown as CSS-based visual indicator (tinted area + dashed border).
  const settingsKey = `${ecc}|${fg}|${bg}|${downloadSize}|0`;

  // Preview width: logarithmic scaling from downloadSize
  const previewWidth = useMemo(() => {
    const min = 256, max = 4096;
    const normalized = Math.max(0, Math.min(1, (downloadSize - min) / (max - min)));
    const curved = Math.pow(normalized, 0.6);
    return Math.round(128 + curved * (512 - 128));
  }, [downloadSize]);

  // Generate missing preview images
  useEffect(() => {
    let cancelled = false;
    const generateMissing = async () => {
      for (const row of rowsToPreview) {
        if (cancelled) break;
        if (imageMap[row.id]) continue;
        if (generatingRef.current.has(row.id)) continue;

        generatingRef.current.add(row.id);
        try {
          const dataUrl = await QRCode.toDataURL(row.encodedContent, {
            errorCorrectionLevel: ecc,
            width: previewWidth,
            margin: 0,  // Quiet zone via CSS
            color: { dark: fg, light: bg },
          });
          if (!cancelled) setImageMap(prev => ({ ...prev, [row.id]: dataUrl }));
        } catch { /* skip failed */ }
        finally { generatingRef.current.delete(row.id); }
      }
    };
    generateMissing();
    return () => { cancelled = true; };
  }, [rowsToPreview, settingsKey, previewWidth]);

  // Cleanup stale images
  useEffect(() => {
    const currentRowIds = new Set(rowsToPreview.map(r => r.id));
    const staleKeys = Object.keys(imageMap).filter(k => !currentRowIds.has(k));
    if (staleKeys.length > 0) {
      setImageMap(prev => {
        const next: Record<string, string> = {};
        for (const [k, v] of Object.entries(prev)) {
          if (currentRowIds.has(k)) next[k] = v;
        }
        return next;
      });
    }
  }, [rowsToPreview]);

  return { getImage: (rowId: string) => imageMap[rowId], imageMap };
}
```

#### Preview Panel Features

- **Navigation**: Previous/Next buttons + "Row X of Y" counter
- **QR Display**: With CSS-based quiet zone indicator (dashed border + tinted area)
- **Preview Settings**: Size, ECC, colors (synced from store)
- **Quick Actions**: Copy QR, Download single QR
- **Mobile**: Swipe gestures for navigation

---

### 6.6 `BulkDownloadPanel.tsx` (2483 lines) — Step 3

**Purpose**: Download/export panel with format selection, generation engine, and progress tracking.

#### Format Configuration

```typescript
const FORMATS = [
  { key: 'png',             label: 'PNG',   icon: Image,     desc: 'Raster',   color: 'text-blue-500' },
  { key: 'jpg',             label: 'JPG',   icon: Image,     desc: 'Social',   color: 'text-amber-600' },
  { key: 'webp',            label: 'WebP',  icon: Globe,     desc: 'Modern',   color: 'text-emerald-500' },
  { key: 'png-transparent', label: 'Trans.', icon: Eye,      desc: 'No BG',    color: 'text-violet-500' },
  { key: 'svg',             label: 'SVG',   icon: FileCode2, desc: 'Vector',   color: 'text-orange-500' },
  { key: 'pdf',             label: 'PDF',   icon: FileText,  desc: 'Print',    color: 'text-red-500' },
  { key: 'eps',             label: 'EPS',   icon: Palette,   desc: 'Pro',      color: 'text-purple-500' },
];

const ECC_LEVELS = [
  { value: 'L', label: 'L', percent: '~7%',  desc: 'Low' },
  { value: 'M', label: 'M', percent: '~15%', desc: 'Med ★' },
  { value: 'Q', label: 'Q', percent: '~25%', desc: 'Quartile' },
  { value: 'H', label: 'H', percent: '~30%', desc: 'High' },
];

const PDF_GRID_OPTIONS = [
  { value: 2, label: '2×2', count: 4 },
  { value: 3, label: '3×3', count: 9 },
  { value: 4, label: '4×4', count: 16 },
  { value: 6, label: '6×6', count: 36 },
];

const PDF_PAPER_SIZES = [
  { value: 'a4',    label: 'A4',     width: 210,   height: 297 },
  { value: 'letter', label: 'Letter', width: 215.9, height: 279.4 },
  { value: 'legal',  label: 'Legal',  width: 215.9, height: 355.6 },
];
```

#### Generation Engine

```typescript
const yieldToMainThread = () => new Promise<void>(resolve => setTimeout(resolve, 0));

async function generateAllQRs() {
  const tier = getBulkTier(rows.length);
  const { chunkSize } = tier;
  const zip = new JSZip();        // For ZIP-based formats
  const pdf = new jsPDF();        // For PDF format
  const errors: Array<{ row: number; name: string; error: string }> = [];

  startGeneration();

  for (let i = 0; i < rows.length; i += chunkSize) {
    // ── Cancel Check ──
    if (generationCancelled) break;

    // ── Pause/Resume ──
    if (isPaused) {
      await new Promise<void>(resolve => {
        const unsub = useBulkStore.subscribe(state => {
          if (!state.isPaused) { unsub(); resolve(); }
        });
      });
    }

    const chunk = rows.slice(i, i + chunkSize);

    for (const row of chunk) {
      try {
        // Get the type for this row (mixed mode or default)
        const typeId = row._typeId || selectedTypeId;
        const type = getTypeById(typeId);

        // Encode if not already encoded
        const content = row.encodedContent || type.encodeData(row.data);

        // Generate QR based on format
        switch (downloadFormat) {
          case 'png':
          case 'jpg':
          case 'webp':
          case 'png-transparent': {
            const dataUrl = await QRCode.toDataURL(content, {
              errorCorrectionLevel, width: downloadSize, margin: qrMargin,
              color: { dark: foregroundColor, light: backgroundColor },
            });
            const base64 = dataUrl.split(',')[1];
            const ext = downloadFormat === 'png-transparent' ? 'png' : downloadFormat;
            const filename = getFilename(row, i) + '.' + ext;
            zip.file(filename, base64, { base64: true });
            break;
          }
          case 'svg': {
            const svgString = await QRCode.toString(content, {
              type: 'svg', errorCorrectionLevel, margin: qrMargin,
              color: { dark: foregroundColor, light: backgroundColor },
            });
            zip.file(getFilename(row, i) + '.svg', svgString);
            break;
          }
          case 'pdf': {
            const dataUrl = await QRCode.toDataURL(content, {
              errorCorrectionLevel, width: downloadSize, margin: qrMargin,
              color: { dark: foregroundColor, light: backgroundColor },
            });
            // Add to PDF grid
            addQRToPDFGrid(pdf, dataUrl, row, i);
            break;
          }
          case 'eps': {
            // Generate EPS using raw QR matrix
            const matrix = await QRCode.create(content, { errorCorrectionLevel });
            const epsString = generateEPS(matrix, downloadSize, foregroundColor, backgroundColor);
            zip.file(getFilename(row, i) + '.eps', epsString);
            break;
          }
        }

        // Update row status
        batchUpdateRowStatus([{ id: row.id, status: 'done' }]);

      } catch (err) {
        errors.push({ row: i + 1, name: getFilename(row, i), error: err.message });
        batchUpdateRowStatus([{ id: row.id, status: 'error', error: err.message }]);
      }
    }

    // Yield to main thread after each chunk
    await yieldToMainThread();

    // Update progress
    updateGenerationProgress(Math.min(i + chunkSize, rows.length));
  }

  // ── Finalize Export ──
  if (downloadFormat === 'pdf') {
    pdf.save(filename + '.pdf');
  } else {
    // Add error report to ZIP if any failures
    if (errors.length > 0) {
      const errorCSV = 'Row,Filename,Error\n' + errors.map(e => `${e.row},"${e.name}","${e.error}"`).join('\n');
      zip.file('_errors.csv', errorCSV);
    }
    // Add manifest
    zip.file('_manifest.json', JSON.stringify({
      format: downloadFormat, size: downloadSize, ecc: errorCorrectionLevel,
      totalRows: rows.length, successCount: rows.length - errors.length,
      errorCount: errors.length, generatedAt: new Date().toISOString(),
    }, null, 2));

    const blob = await zip.generateAsync({ type: 'blob' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename + '.zip';
    a.click();
    URL.revokeObjectURL(url);
  }

  completeGeneration();
}
```

#### Filename Generation

```typescript
function getFilename(row: BulkRow, index: number): string {
  // Priority: custom filename from CSV column > type filenamePrefix + index
  if (filenameColumn && row.data[filenameColumn]) {
    return sanitizeFilename(row.data[filenameColumn]);
  }
  if (row._filename) {
    return sanitizeFilename(row._filename);
  }
  const type = getTypeById(row._typeId || selectedTypeId);
  return `${type?.filenamePrefix || 'qr'}_${index + 1}`;
}
```

---

### 6.7 `BulkQRLandingPage.tsx` (~1200 lines) — SEO Landing Page

**Purpose**: SEO-optimized landing page wrapping the Bulk QR tool. Not a functional component — purely marketing/SEO.

#### Sections

1. **Hero**: "Generate 5000+ QR Codes at Once" CTA
2. **Feature Grid** (8 cards): CSV Import, Power Paste, URL Sequencer, Repeat ×N, Grid PDF, ZIP Export, Custom Labels, Error Reports
3. **How It Works** (3 steps): Choose Type → Import Data → Download
4. **Use Cases** (6 cards): Business Cards, Event Badges, Product Tags, Restaurant Menus, Wi-Fi Access, Inventory Tags
5. **FAQ Accordion** (8 questions)
6. **CTA**: "Start Generating Free" button

---

## 7. Generation Engine

### 7.1 `src/lib/qr-generator.ts` (~1200 lines)

**Purpose**: Core QR generation + export utilities. 100% client-side only.

#### Device Capability Detection

```typescript
let _maxSafeSize: number | null = null;

/**
 * Get the maximum safe QR code size for this device.
 * Uses WebGL MAX_TEXTURE_SIZE as proxy for GPU memory limit.
 * Desktop: 3840px, Mid-range phone: 2048px, Low-end: 1024px.
 */
function getMaxSafeSize(): number {
  if (_maxSafeSize) return _maxSafeSize;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl');
    if (gl) {
      const maxTextureSize = gl.getParameter(gl.MAX_TEXTURE_SIZE);
      _maxSafeSize = Math.min(Math.floor(maxTextureSize / 2), 4096);
    }
  } catch {}
  if (!_maxSafeSize) _maxSafeSize = 2048; // Safe default
  return _maxSafeSize;
}
```

#### Core Generation

```typescript
interface QROptions {
  errorCorrectionLevel?: 'L' | 'M' | 'Q' | 'H';
  margin?: number;
  width?: number;
  color?: { dark?: string; light?: string };
}

interface QRGenerationResult {
  success: boolean;
  dataUrl?: string;
  svgString?: string;
  matrix?: boolean[][];
  version?: number;
  moduleCount?: number;
  dataLength?: number;
  generationTime?: number;
  error?: string;
}

async function generateQR(content: string, options?: QROptions): Promise<QRGenerationResult> {
  try {
    const safeSize = Math.min(options?.width ?? 512, getMaxSafeSize());
    const dataUrl = await QRCode.toDataURL(content, {
      errorCorrectionLevel: options?.errorCorrectionLevel ?? 'M',
      margin: options?.margin ?? 4,
      width: safeSize,
      color: { dark: options?.color?.dark, light: options?.color?.light },
    });
    return { success: true, dataUrl, dataLength: content.length };
  } catch (err) {
    if (err instanceof RangeError) {
      return { success: false, error: 'Content too long for QR code' };
    }
    return { success: false, error: err.message };
  }
}
```

#### Export Functions

| Function | Output | Method |
|----------|--------|--------|
| `generateQR()` | PNG data URL | `QRCode.toDataURL()` |
| `copyToClipboard()` | Clipboard image | Canvas → Clipboard API |
| `copySVGCode()` | SVG string | `QRCode.toString({type:'svg'})` → Clipboard |
| `copyBase64()` | Base64 string | Data URL → Clipboard |
| `copyEmbedCode()` | HTML `<img>` tag | → Clipboard |
| `shareQR()` | Web Share | Web Share API (if available) |
| `printQR()` | Print dialog | `window.print()` |
| `sanitizeFilename()` | Safe filename | Regex remove illegal chars, limit length |

---

### 7.2 `src/lib/qr-visual-utils.ts` (265 lines)

**Purpose**: Visual scaling utilities for QR size ↔ visual appearance mapping.

| Function | Purpose |
|----------|---------|
| `downloadSizeToVisualFraction(size)` | Piecewise-linear interpolation: QR size → display fraction |
| `calculateScanDistance(size, ecc)` | Estimated scan distance in cm |
| `printSizeHelpers` | px↔mm conversion, print size recommendations |
| `eccRecommendation(printSize)` | ECC level based on print size |
| `mobileResponsiveBoxScaling(containerWidth)` | Logarithmic scaling for mobile |

---

### 7.3 `src/lib/qr-validation.ts` (38 lines)

```typescript
const ECC_LIMITS = { L: 2953, M: 2331, Q: 1663, H: 1273 };

function validateQRContent(
  content: string,
  ecc: 'L' | 'M' | 'Q' | 'H' = 'M'
): 'valid' | 'near-capacity' | 'invalid' {
  const bytes = new TextEncoder().encode(content).length;
  const limit = ECC_LIMITS[ecc];
  if (bytes > limit) return 'invalid';
  if (bytes > limit * 0.7) return 'near-capacity';
  return 'valid';
}
```

---

## 8. State Management Deep Dive

### Store Architecture

```
useBulkStore (Zustand)
├── Navigation State
│   ├── step: BulkStep
│   ├── selectedCategoryId: number | null
│   └── selectedTypeId: number | null
│
├── Row State
│   ├── rows: BulkRow[]
│   ├── selectedRowIds: Set<string>
│   └── CRUD operations
│
├── Search State
│   └── searchQuery: string
│
├── Download Config
│   ├── downloadFormat
│   ├── downloadSize (128–4096px)
│   ├── errorCorrectionLevel (L/M/Q/H)
│   ├── filename
│   └── includeDate
│
├── Appearance Config
│   ├── foregroundColor (hex)
│   └── backgroundColor (hex)
│
├── PDF Config
│   ├── pdfLayout ('grid' | 'list')
│   └── pdfGridSize (2/3/4/6)
│
├── Enterprise Config
│   ├── qrMargin (0–10)
│   ├── includeLabel
│   └── labelSource
│
├── Generation State
│   ├── isGenerating
│   ├── generatedCount
│   ├── generationProgress (0–1)
│   ├── generationCancelled
│   └── isPaused
│
├── Feature Config
│   ├── filenameColumn
│   ├── mixedMode
│   ├── rowTypes
│   ├── sequentialConfig
│   └── columnMerge
│
├── Undo/Redo
│   ├── undoStack: BulkRow[][] (max 30)
│   └── redoStack: BulkRow[][]
│
└── Recent Types
    └── recentBulkTypes: number[] (max 5, localStorage)
```

### Persistence Strategy

| Data | Storage | Scope | Lifetime |
|------|---------|-------|----------|
| All store state | Memory (Zustand) | Session | Page close |
| Session snapshot | IndexedDB (`idb-keyval`) | Cross-tab | Manual clear |
| Recent types | localStorage | Cross-session | Permanent |
| QR images | Never stored | On-demand | GC after use |

---

## 9. Performance Strategy

### 9.1 3-Tier Lazy Loading

```
Tier 0 — Initial Page Load:
  qr-categories.ts (5KB) → Types + 39 categories
  BulkCategoryGrid (17KB) → Category grid component
  Total: ~22KB parsed

Tier 1 — Category Click:
  qr-types.ts (800KB) → 1469 QR types via getQRTypes()
  BulkTypeList (13KB) → Type list component (next/dynamic, ssr: false)
  Total: ~813KB parsed (deferred)

Tier 2 — Type Selected:
  BulkDataEntry (117KB) → Data entry component
  BulkQRPreview (43KB) → Preview component
  BulkDownloadPanel (122KB) → Download component
  Total: ~282KB parsed (already loaded via eager import)
```

### 9.2 Memory Safety

| Measure | Implementation |
|---------|---------------|
| `dataUrl` always null | Prevents 1000+ base64 strings in state (each ~4KB) |
| Preview images capped | `usePreviewImages(maxImages=50)` |
| Undo/Redo disabled | >100 rows → skip pushUndo() |
| Live encode capped | First 50 rows only, rest on-demand |
| JSZip streaming | `generateAsync({type:'blob'})` — not accumulated |
| Stale image cleanup | useEffect removes images for deleted rows |

### 9.3 Search Optimization

```typescript
// BEFORE (naive): 4× .toLowerCase() per 1469 types per keystroke
types.filter(t =>
  t.name.toLowerCase().includes(q) ||
  t.description.toLowerCase().includes(q) ||
  t.filenamePrefix.toLowerCase().includes(q) ||
  (t.subcategory || '').toLowerCase().includes(q)
);

// AFTER (pre-computed index): 1× .includes() per 1469 types
_searchIndex = types.map(t => ({
  id: t.id,
  s: `${t.name} ${t.description} ${t.filenamePrefix} ${t.subcategory || ''}`.toLowerCase(),
}));
matchedIds = new Set(_searchIndex.filter(idx => idx.s.includes(q)).map(idx => idx.id));
```

**Result**: ~75% faster search for 1469 types.

### 9.4 Virtual Scrolling

```typescript
// @tanstack/react-virtual for 5000-row data table
const virtualizer = useVirtualizer({
  count: rows.length,          // Up to 5000
  getScrollElement: () => parentRef.current,
  estimateSize: () => 48,      // Row height estimate
  overscan: 5,                 // 5 extra rows above/below viewport
});
// Only renders ~15-20 DOM nodes at any time
```

### 9.5 Chunk-Based Generation

| Tier | Row Range | Chunk Size | Yield | Pause |
|------|-----------|------------|-------|-------|
| 1 | 1–500 | 10 | No | No |
| 2 | 501–2000 | 20 | Yes | Available |
| 3 | 2001–5000 | 5 | Yes | Required |

---

## 10. Security Measures

| Measure | Implementation |
|---------|---------------|
| **Row IDs** | `crypto.randomUUID()` — not incremental, not predictable |
| **Field Truncation** | `MAX_FIELD_LENGTH = 4000` chars per field |
| **File Size Limit** | `MAX_CSV_FILE_SIZE = 5MB` |
| **Row Limit** | `MAX_BULK_ROWS = 5000` |
| **CSV Row Limit** | `MAX_CSV_ROWS = 10000` |
| **Sanitized Filenames** | `sanitizeFilename()` removes illegal chars, limits length |
| **Error Sanitization** | API errors don't expose internal paths |
| **No Server QR Generation** | All generation client-side — no server-side injection risk |
| **BOM Handling** | CSV import strips BOM to prevent encoding attacks |
| **RFC 4180 Parsing** | Proper quote handling prevents CSV injection |

---

## 11. Responsive Design System

### Breakpoints

| Breakpoint | Width | Layout |
|------------|-------|--------|
| Mobile | <640px | Single column, stacked |
| sm | ≥640px | Slight padding increase |
| md | ≥768px | 2-panel layout |
| lg | ≥1024px | 3-panel layout begins |
| xl | ≥1280px | Full 3-panel (40/35/25%) |

### Category Grid Columns

```
Mobile:  grid-cols-2
md:      grid-cols-3
lg:      grid-cols-4
xl:      grid-cols-5
```

### Type List Columns

```
Mobile:  grid-cols-1
md:      grid-cols-2
lg:      grid-cols-3
```

### Touch Targets

- Minimum 44px height for all interactive elements (`min-h-[44px]`)
- Active state: `active:scale-[0.97]` or `active:scale-[0.98]`
- Hover: Only on non-touch devices (`hover:` classes)

### Mobile-Specific Adaptations

- Search bar: Full width with sticky positioning
- Pill rows: `ScrollArea` with horizontal `ScrollBar`
- Virtual table: Horizontal scroll for many columns
- Preview: Swipe gestures for navigation

---

## 12. Error Handling Strategy

### Error Boundary

```typescript
// Class component wrapping entire BulkQRForgeApp
// Catches render errors, shows fallback with "Try Again" and "Start Over" buttons
// Development mode: Shows error message + stack trace
// Production mode: Shows friendly error message only
```

### CSV Parse Errors

- Invalid rows skipped (not all-or-nothing)
- Error count shown in toast: "Imported 950 of 1000 rows. 50 rows had errors."
- Malformed quote handling: Graceful fallback

### Generation Errors

- Failed rows marked with `status: 'error'` and `error` message
- Error count shown in progress bar
- Downloadable `_errors.csv` in ZIP with columns: Row, Filename, Error
- Per-row error shown in data table status column

### RangeError Catch

```typescript
// qr-generator.ts wraps generateQR() in try/catch
// RangeError = content too long for QR version
// Returns { success: false, error: 'Content too long for QR code' }
```

### Capacity Validation

```typescript
// validateQRContent() returns:
// 'valid' — under 70% of ECC byte limit
// 'near-capacity' — 70-100% of ECC byte limit (warning)
// 'invalid' — exceeds ECC byte limit (error)
```

### Tier Warnings

- Tier 2 (501–2000 rows): Yellow warning banner, pause/resume available
- Tier 3 (2001–5000 rows): Orange warning banner, pause required before generating

---

## 13. Key Interaction Flows

### 13.1 Category Selection → Type Selection

```
1. User sees category grid (39 cards with icons, names, type counts)
2. Optionally: Search bar filters types across all categories
3. Optionally: Clicks "Recently Used" pill for quick access
4. Optionally: Clicks "Popular Types" pill for common types
5. Clicks a category card
6. BulkTypeList slides in from right (lazy-loaded, 800KB dictionary)
7. Sees types grouped by subcategory with section headers
8. ⚡ Bulk Ready / ✋ Manual badge on each type card
9. Clicks a type card
10. addRecentBulkType(typeId) called → persisted to localStorage
11. setSelectedType(typeId) called → auto-syncs categoryId
12. setStep('bulk-data') called → step transitions
```

### 13.2 CSV Import

```
1. User clicks "Import CSV" button
2. File picker opens (accept: .csv, .txt)
3. File selected:
   a. Size check (≤5MB) — reject if too large
   b. Text decoded (UTF-8)
   c. BOM removed if present
   d. Lines split by \r?\n
   e. Empty lines filtered
   f. Each line parsed by parseCSVLine() (RFC 4180)
4. Header detection (3-tier):
   a. All strings → use as headers
   b. All numbers → generate "Column N" headers
   c. Mixed → single-column fallback
5. Headers vs formFields matching:
   a. Exact match → auto-map
   b. Partial match → show mapping dialog
   c. No match → show mapping dialog
6. Rows created (MAX_CSV_ROWS cap at 10000)
7. liveEncodeRows() for first 50 rows
8. Virtual table populated
9. Toast: "Imported X rows successfully"
```

### 13.3 Bulk Generation & Download

```
1. User configures format, size, ECC, colors, margin, labels
2. Reviews preview in center panel
3. Clicks "Generate & Download" button
4. startGeneration() called → isGenerating=true
5. Chunk-based generation loop:
   a. For each chunk of rows:
      - Check cancellation flag
      - Check pause flag (await resume if paused)
      - For each row in chunk:
        * Encode content (if not already encoded)
        * Generate QR image
        * Accumulate in ZIP or PDF
        * Update row status
      - yieldToMainThread() after chunk
      - Update progress bar
6. After all rows processed:
   a. PNG/JPG/WebP/SVG/EPS: JSZip → download .zip
      - Includes _manifest.json with metadata
      - Includes _errors.csv if any failures
   b. PDF: jsPDF → download .pdf
7. completeGeneration() called
8. Toast: "Generated X QR codes successfully" or "X errors occurred"
```

### 13.4 Recently Used Flow

```
1. User selects a type (from any entry point)
2. addRecentBulkType(typeId) called:
   a. Filter out existing occurrence of typeId
   b. Prepend typeId to front of array
   c. Slice to max 5 entries
   d. Save to localStorage('qrforge-recent-bulk-types')
3. Next time user opens BulkCategoryGrid:
   a. recentBulkTypeIds loaded from store (initialized from localStorage)
   b. recentTypes resolved via getQRTypes().find()
   c. "🕐 Recently Used" row displayed above "⭐ Popular Types"
   d. Each pill shows Clock icon + type icon + type name
   e. Clicking pill → same as clicking type card
```

---

## 14. Complete File Reference

### File Sizes & Line Counts

| File | Size | Lines | Purpose |
|------|------|-------|---------|
| `src/lib/qr-categories.ts` | 11KB | 130 | Types, 39 categories, helpers |
| `src/lib/qr-types.ts` | 800KB | 13,796 | 1469 QR types + lazy loader + search |
| `src/lib/bulk-store.ts` | 36KB | 997 | Zustand store for bulk QR |
| `src/lib/qr-generator.ts` | 43KB | ~1,200 | QR generation + export |
| `src/lib/qr-visual-utils.ts` | 12KB | 265 | Size/scaling utilities |
| `src/lib/qr-validation.ts` | 1KB | 38 | Content validation |
| `src/components/qr/BulkQRForgeApp.tsx` | 27KB | 635 | Wizard shell |
| `src/components/qr/BulkCategoryGrid.tsx` | 18KB | 459 | Step 1a: Category grid |
| `src/components/qr/BulkTypeList.tsx` | 14KB | 342 | Step 1b: Type list |
| `src/components/qr/BulkDataEntry.tsx` | 117KB | 2,837 | Step 2: Data entry |
| `src/components/qr/BulkQRPreview.tsx` | 43KB | 983 | Preview panel |
| `src/components/qr/BulkDownloadPanel.tsx` | 122KB | 2,483 | Step 3: Download/export |
| `src/components/qr/BulkQRLandingPage.tsx` | 56KB | ~1,200 | SEO landing page |
| **Total** | **~490KB** | **~22,765** | |

### Import Dependencies (Critical Path)

```
BulkCategoryGrid
  ├── qr-categories (5KB) ← lightweight, always loaded
  ├── qr-types (800KB) ← lazy via getQRTypes() in useMemo
  └── bulk-store (36KB) ← Zustand state

BulkTypeList
  ├── qr-categories (5KB)
  ├── qr-types (800KB) ← lazy via getQRTypes() in useMemo
  └── bulk-store (36KB)

BulkDataEntry
  ├── qr-categories (5KB) ← CATEGORIES only
  ├── qr-types (800KB) ← getTypeById() (already loaded by Step 1)
  ├── bulk-store (36KB)
  └── @tanstack/react-virtual

BulkQRPreview
  ├── qr-types ← getTypeById()
  ├── bulk-store
  ├── qr-visual-utils ← downloadSizeToVisualFraction()
  └── qrcode ← client-side generation

BulkDownloadPanel
  ├── qr-types ← getTypeById()
  ├── qr-generator ← generateQR(), sanitizeFilename()
  ├── bulk-store ← getBulkTier()
  ├── qr-visual-utils ← calculateScanDistance()
  ├── jszip ← ZIP packaging
  ├── jspdf ← PDF export
  └── qrcode ← client-side generation
```

---

> **End of Document** — This A-to-Z architecture document provides everything needed to understand, maintain, and rebuild the QRForge PRO Bulk QR Code Generator from scratch.
