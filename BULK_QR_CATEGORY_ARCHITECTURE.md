# Bulk QR Category/Type Selection System — A-to-Z Architecture

> **Scope**: Step 1 of the 3-step Bulk QR wizard (Choose Type).
> Covers everything from data definitions through UI components to state management.

---

## Table of Contents

1. [System Overview](#1-system-overview)
2. [User Flow](#2-user-flow)
3. [File Map](#3-file-map)
4. [Data Layer](#4-data-layer)
5. [State Management (Zustand)](#5-state-management-zustand)
6. [Component: BulkCategoryGrid (Step 1a)](#6-component-bulkcategorygrid-step-1a)
7. [Component: BulkTypeList (Step 1b)](#7-component-bulktypelist-step-1b)
8. [Component: BulkQRForgeApp (Wizard Shell)](#8-component-bulkqrforgeapp-wizard-shell)
9. [Lazy Loading & Performance Strategy](#9-lazy-loading--performance-strategy)
10. [Animation System](#10-animation-system)
11. [Search Architecture](#11-search-architecture)
12. [Full Code — Data Layer](#12-full-code--data-layer)
13. [Full Code — BulkCategoryGrid](#13-full-code--bulkcategorygrid)
14. [Full Code — BulkTypeList](#14-full-code--bulktypelist)
15. [Full Code — Wizard Shell (Relevant Sections)](#15-full-code--wizard-shell-relevant-sections)
16. [Full Code — Store (Category/Type Sections)](#16-full-code--store-categorytype-sections)
17. [Add a New Category — Step by Step](#17-add-a-new-category--step-by-step)
18. [Add a New QR Type — Step by Step](#18-add-a-new-qr-type--step-by-step)
19. [Design Decisions & Rationale](#19-design-decisions--rationale)

---

## 1. System Overview

The Category/Type selection system is the **entry point** of the Bulk QR wizard. It follows a **2-level drill-down** pattern:

```
Step 1a: Category Grid  →  Step 1b: Type List  →  Step 2: Data Entry  →  Step 3: Download
         (39 cards)          (per-category)         (form + CSV)          (ZIP/PDF)
```

**Key architectural principles:**
- **Lightweight first paint**: CATEGORIES (~5KB) loads immediately; QR_TYPES (~800KB / 1469 types) loads lazily
- **Zero server dependency**: All type data is client-side, no API calls for category/type browsing
- **Progressive disclosure**: User sees categories first → types load on demand when a category is clicked
- **Search-first UX**: Global search across all 1469 types, bypassing the category drill-down

---

## 2. User Flow

```
┌─────────────────────────────────────────────────────┐
│                  CHOOSE TYPE SCREEN                  │
├─────────────────────────────────────────────────────┤
│                                                      │
│  ┌─────────────────────────────────────────────┐    │
│  │  🔍 Search: "wifi, vcard, upi..."           │    │
│  └─────────────────────────────────────────────┘    │
│                                                      │
│  POPULAR TYPES (horizontal scroll pills)             │
│  [🔗 Website URL] [📧 Email] [📞 Phone] [💚 WhatsApp]│
│  [📶 WiFi] [👤 vCard] [📍 Maps] [💳 UPI] [⭐ Review]│
│                                                      │
│  ── ALL CATEGORIES ──────────────────────────────    │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐            │
│  │ 💬 Comm. │ │ 📱 Social│ │ 💳 Pay   │            │
│  │  24  🟢  │ │  22  🟢  │ │  25  🟢  │            │
│  └──────────┘ └──────────┘ └──────────┘            │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐            │
│  │ 🏢 Biz   │ │ 👤 Netwk │ │ 📅 Event │            │
│  │  28  🟢  │ │  25  🟢  │ │  17  🟢  │            │
│  └──────────┘ └──────────┘ └──────────┘            │
│  ... (39 total categories)                          │
│                                                      │
└─────────────────────────────────────────────────────┘

         ┌─── User clicks category (e.g. "Communication") ───┐
         │                                                     │
         ▼                                                     │
┌─────────────────────────────────────────────────────┐
│              TYPE LIST (Communication)               │
├─────────────────────────────────────────────────────┤
│                                                      │
│  ← All Categories                                    │
│                                                      │
│  SMS, Call, Email, Contact, vCard...    24 types     │
│                                                      │
│  ── MESSAGING ──────────────────── 4 types ───      │
│  ┌──────────────────────────────────────┐            │
│  │ 💬 SMS    Send a text message    ➤  │            │
│  ├──────────────────────────────────────┤            │
│  │ 📞 Phone  Dial a phone number   ➤  │            │
│  ├──────────────────────────────────────┤            │
│  │ 📧 Email  Send pre-filled email ➤  │            │
│  ├──────────────────────────────────────┤            │
│  │ 💚 WhatsApp Chat with message    ➤  │            │
│  └──────────────────────────────────────┘            │
│                                                      │
│  ── CONTACT SHARING ────────────── 3 types ───      │
│  ┌──────────────────────────────────────┐            │
│  │ 👤 vCard  Share contact info     ➤  │            │
│  ├──────────────────────────────────────┤            │
│  │ ... more types                       │            │
│  └──────────────────────────────────────┘            │
│                                                      │
└─────────────────────────────────────────────────────┘

         ┌─── User clicks type (e.g. "WhatsApp") ───┐
         │                                             │
         ▼                                             │
    Step 2: BulkDataEntry (form fields for WhatsApp)   │
    - Auto-creates first row                           │
    - CSV import available                             │
    - Power Paste available                            │
```

**Search Flow (alternative path):**
```
User types in search → 250ms debounce → search across ALL 1469 types
  → If results found: show type cards with category badges
  → If no type results: show matching category cards
  → If nothing matches: "No results found" empty state
  → Clicking a result → setSelectedType → setStep('bulk-data')
```

---

## 3. File Map

```
src/
├── lib/
│   ├── qr-categories.ts          ← Lightweight (5KB): types, CATEGORIES array, POPULAR_TYPES, helpers
│   ├── qr-types.ts               ← Heavy (800KB): getQRTypes(), 1469 QR_TYPES, getTypeById()
│   └── bulk-store.ts             ← Zustand store: category/type state + search + step management
│
├── components/
│   └── qr/
│       ├── BulkCategoryGrid.tsx   ← Step 1a: Category grid + search + popular pills
│       ├── BulkTypeList.tsx       ← Step 1b: Type list (lazy-loaded via next/dynamic)
│       └── BulkQRForgeApp.tsx     ← Wizard shell: orchestrates step transitions
```

**Dependency graph:**
```
BulkQRForgeApp
  ├── BulkCategoryGrid        (eager import)
  │     ├── qr-categories     (CATEGORIES, isCategoryActive, QRType, QRCategory)
  │     └── qr-types          (getQRTypes, POPULAR_TYPE_IDS)  ← lazy via Proxy
  │
  ├── BulkTypeList            (dynamic import — next/dynamic, ssr:false)
  │     ├── qr-categories     (CATEGORIES, isCategoryActive, QRType)
  │     └── qr-types          (getQRTypes)  ← lazy via Proxy
  │
  └── bulk-store              (useBulkStore)
```

---

## 4. Data Layer

### 4.1 `qr-categories.ts` — Lightweight Module (~5KB)

This file is safe to import at the **top level** of any component. It contains:

| Export | Type | Size | Purpose |
|--------|------|------|---------|
| `FieldType` | Type union | 0 | 15 HTML input type strings |
| `FormField` | Interface | 0 | Single form field definition |
| `QRType` | Interface | 0 | Full QR type with formFields, encodeData, etc. |
| `QRCategory` | Interface | 0 | Category with id, name, icon, active flag |
| `CATEGORIES` | `QRCategory[]` | ~5KB | 39 categories (id 1–39) |
| `POPULAR_TYPE_IDS` | `number[]` | 0 | `[1, 2, 3, 5, 16, 33, 49, 50, 83, 203]` |
| `POPULAR_TYPES` | `QRType[]` | ~3KB | 10 pre-computed popular type objects |
| `buildUrl()` | Function | 0 | URL builder with query params |
| `escapeVCard()` | Function | 0 | vCard string escaper |
| `isCategoryActive()` | Function | 0 | Check if a category's `active` flag is true |
| `getActiveCategories()` | Function | 0 | Filter CATEGORIES to active only |

**QRCategory shape:**
```typescript
interface QRCategory {
  id: number;          // 1–39
  name: string;        // "Communication", "Social Media", etc.
  icon: string;        // Emoji: "💬", "📱", etc.
  description: string; // Comma-separated type names
  typeCount: number;   // Number of types in this category
  color: string;       // Theme color name (Tailwind): "blue", "pink", etc.
  active: boolean;     // Only active categories show their types
}
```

**QRType shape:**
```typescript
interface QRType {
  id: number;                              // Unique across all categories
  name: string;                            // "Website URL", "WhatsApp", etc.
  description: string;                     // Short description
  icon: string;                            // Emoji
  categoryId: number;                      // FK → QRCategory.id
  formFields: FormField[];                 // Form schema for data entry
  encodeData: (data: Record<string, string>) => string;  // Data → QR content encoder
  popular?: boolean;                       // Show in "Popular Types" row
  filenamePrefix: string;                  // For ZIP filenames
  subcategory?: string;                    // Optional grouping within category
}
```

### 4.2 `qr-types.ts` — Heavy Module (~800KB, 1469 types)

This file is **NEVER imported at the top level**. It exposes:

| Export | Type | Lazy? | Purpose |
|--------|------|-------|---------|
| Re-exports from `qr-categories` | Various | No | Backward compat |
| `getQRTypes()` | `() => QRType[]` | **Yes** | Lazy getter — loads 800KB array on first call |
| `getTypeById()` | `(id) => QRType \| undefined` | **Yes** | Find a single type by ID |
| `POPULAR_TYPE_IDS` | `number[]` | No | Re-exported |

**Lazy loading mechanism:**
```typescript
let _QR_TYPES: QRType[] | null = null;

export function getQRTypes(): QRType[] {
  if (!_QR_TYPES) {
    _QR_TYPES = [ /* ... 14,000+ lines ... */ ];
  }
  return _QR_TYPES;
}
```

- First call: Parses and allocates the full array (~800KB)
- Subsequent calls: Returns cached reference (0ms)
- The array is **never GC'd** during the session (intentional — avoids re-parsing)

### 4.3 Category Data (Complete List)

All 39 categories with their IDs and type counts:

| ID | Icon | Name | Types | Active |
|----|------|------|-------|--------|
| 1 | 💬 | Communication | 24 | ✅ |
| 2 | 📱 | Social Media | 22 | ✅ |
| 3 | 💳 | Payment | 25 | ✅ |
| 4 | 🏢 | Business & Marketing | 28 | ✅ |
| 5 | 👤 | Networking & Identity | 25 | ✅ |
| 6 | 📅 | Events & Venues | 17 | ✅ |
| 7 | 🎓 | Education | 25 | ✅ |
| 8 | 🏥 | Healthcare & Wellness | 25 | ✅ |
| 9 | 🍽️ | Food & Restaurant QR | 162 | ✅ |
| 10 | 📦 | Smart Packaging & Product QR | 107 | ✅ |
| 11 | 🏛️ | Government & Public Services | 24 | ✅ |
| 12 | 🏠 | Real Estate QR | 96 | ✅ |
| 13 | 🚗 | Automotive QR | 102 | ✅ |
| 14 | ⚖️ | Legal & Compliance | 22 | ✅ |
| 15 | 🌿 | Environment & Sustainability | 24 | ✅ |
| 16 | ✨ | Personal & Lifestyle | 17 | ✅ |
| 17 | 🎨 | Creative & Design QR | 69 | ✅ |
| 18 | 🔐 | Security & Verification | 22 | ✅ |
| 19 | 🎮 | Gaming & Esports QR | 77 | ✅ |
| 20 | ✈️ | Travel & Tourism | 22 | ✅ |
| 21 | 🛒 | E-Commerce | 41 | ✅ |
| 22 | 📆 | Calendar & Scheduling | 18 | ✅ |
| 23 | 📊 | Office & Productivity | 25 | ✅ |
| 24 | 🏷️ | Brand & Logo | 25 | ✅ |
| 25 | 🎵 | Music & Audio | 17 | ✅ |
| 26 | 📄 | PDF & Documents | 25 | ✅ |
| 27 | 💼 | Resume & Career | 17 | ✅ |
| 28 | 🤖 | AI & Automation QR | 31 | ✅ |
| 29 | 📈 | Marketing & Analytics QR | 86 | ✅ |
| 30 | 🖥️ | Website & Landing Pages | 21 | ✅ |
| 31 | 🎬 | Creator & Content Economy | 22 | ✅ |
| 32 | 💹 | Finance & Investment | 18 | ✅ |
| 33 | 🌐 | URL & Website | 20 | ✅ |
| 34 | ☁️ | Cloud Kitchen & Delivery QR | 30 | ✅ |
| 35 | 🔍 | Google Ecosystem QR | 21 | ✅ |
| 36 | 🪟 | Microsoft Ecosystem QR | 22 | ✅ |
| 37 | 🍎 | Apple Ecosystem QR | 20 | ✅ |
| 38 | ⚡ | Productivity App QR | 25 | ✅ |
| 39 | 🎨 | Customize QR | 50 | ✅ |

---

## 5. State Management (Zustand)

### 5.1 Category/Type-Related Store Slice

The `useBulkStore` in `bulk-store.ts` manages these fields for the category/type system:

```typescript
interface BulkQRState {
  // ── Step Control ──────────────────────────────────
  step: BulkStep;                           // 'choose-type' | 'bulk-data' | 'download'
  setStep: (step: BulkStep) => void;

  // ── Category Selection ────────────────────────────
  selectedCategoryId: number | null;        // null = show category grid; number = show type list
  setSelectedCategory: (id: number | null) => void;

  // ── Type Selection ────────────────────────────────
  selectedTypeId: number | null;            // null = no type chosen yet
  setSelectedType: (id: number | null) => void;

  // ── Search ────────────────────────────────────────
  searchQuery: string;                      // Global search text (shared between CategoryGrid & TypeList)
  setSearchQuery: (query: string) => void;

  // ── Navigation ────────────────────────────────────
  goBack: () => void;                       // Smart back navigation based on current step
  resetAll: () => void;                     // Full reset to initial state
}
```

### 5.2 State Transitions

```
Initial State:
  step = 'choose-type'
  selectedCategoryId = null
  selectedTypeId = null
  searchQuery = ''

User clicks Category (id=1):
  setSelectedCategory(1)
  → selectedCategoryId = 1
  → selectedTypeId = null     ← cleared (safety)

User clicks Type (id=5) from TypeList OR Popular Pill:
  setSelectedType(5)
  → selectedTypeId = 5
  → selectedCategoryId = auto-set from type.categoryId  ← auto-consistency
  → rows = []                ← cleared (new type = new data)
  → selectedRowIds = new Set()

  THEN:
  setStep('bulk-data')
  → step = 'bulk-data'

User clicks "← All Categories" in TypeList:
  goBack() from 'bulk-data' step:
  → step = 'choose-type'
  → selectedCategoryId = null
  → selectedTypeId = null
  → rows = []
  → searchQuery = ''

User types in search:
  setSearchQuery("wifi")
  → searchQuery = "wifi"
  (No step change — search works within current step)
```

### 5.3 Key Store Actions (Category/Type Related)

**`setSelectedCategory(id: number | null)`**
```typescript
setSelectedCategory: (id) => set({
  selectedCategoryId: id,
  selectedTypeId: null,  // Always clear type when changing category
}),
```

**`setSelectedType(id: number | null)`**
```typescript
setSelectedType: (id) => {
  if (id === null) {
    set({
      selectedTypeId: null,
      selectedCategoryId: null,
      rows: [],
      selectedRowIds: new Set<string>(),
    });
    return;
  }
  // Auto-sync categoryId from the type's own categoryId field
  // This is critical when selecting via popular pills (which skip setSelectedCategory)
  const typeData = getTypeById(id);
  const categoryId = typeData ? typeData.categoryId : null;
  set({
    selectedTypeId: id,
    selectedCategoryId: categoryId ?? get().selectedCategoryId,
    rows: id !== get().selectedTypeId ? [] : get().rows,
    selectedRowIds: new Set<string>(),
  });
},
```

**`goBack()`**
```typescript
goBack: () => {
  const { step, selectedCategoryId } = get();
  if (step === 'download') {
    // From download → full reset
    set({
      step: 'choose-type',
      selectedCategoryId: null,
      selectedTypeId: null,
      rows: [],
      searchQuery: '',
      selectedRowIds: new Set<string>(),
      isGenerating: false,
      generatedCount: 0,
      generationProgress: 0,
      generationCancelled: false,
      isPaused: false,
      undoStack: [],
      redoStack: [],
    });
  } else if (step === 'bulk-data') {
    // From data entry → back to category grid
    set({
      step: 'choose-type',
      selectedCategoryId: null,
      selectedTypeId: null,
      rows: [],
      searchQuery: '',
      selectedRowIds: new Set<string>(),
    });
  } else if (step === 'choose-type' && selectedCategoryId !== null) {
    // From type list → back to category grid
    set({ selectedCategoryId: null, selectedTypeId: null });
  }
},
```

---

## 6. Component: BulkCategoryGrid (Step 1a)

**File**: `src/components/qr/BulkCategoryGrid.tsx` (~390 lines)

### 6.1 Component Tree

```
BulkCategoryGrid
├── Sticky Search Bar
│   ├── Search Input (with debounce)
│   └── Clear Button (X)
├── Popular Types Row (when no search query)
│   └── PopularTypePill × N (horizontal scroll)
└── Content Area (AnimatePresence)
    ├── Search Results Mode (when search query)
    │   ├── SearchResultItem × N (with category badges)
    │   ├── Fallback: Category Cards (when no type results)
    │   └── Empty State ("No results found")
    └── Category Grid Mode (when no search query)
        └── CategoryCard × 39 (responsive grid)
```

### 6.2 Hooks & Data Flow

```typescript
// Store subscriptions
const searchQuery = useBulkStore((s) => s.searchQuery);
const setSearchQuery = useBulkStore((s) => s.setSearchQuery);
const setSelectedCategory = useBulkStore((s) => s.setSelectedCategory);
const setSelectedType = useBulkStore((s) => s.setSelectedType);
const setStep = useBulkStore((s) => s.setStep);

// Debounced search (250ms)
const debouncedSearch = useDebouncedValue(searchQuery, 250);

// Popular types (computed once, uses lazy getQRTypes())
const popularTypes = useMemo(() => {
  const types = getQRTypes();
  return types.filter(t => t.popular && isCategoryActive(t.categoryId));
}, []);

// Search results (recomputed on debounced search change)
const searchResults = useMemo(() => {
  if (!debouncedSearch.trim()) return [];
  const types = getQRTypes();
  const q = debouncedSearch.toLowerCase().trim();
  return types.filter(t =>
    isCategoryActive(t.categoryId) && (
      t.name.toLowerCase().includes(q) ||
      t.description.toLowerCase().includes(q) ||
      t.filenamePrefix.toLowerCase().includes(q) ||
      t.subcategory?.toLowerCase().includes(q)
    )
  );
}, [debouncedSearch]);

// Filtered categories (for search fallback when no type results)
const filteredCategories = useMemo(() => {
  if (!debouncedSearch.trim()) return CATEGORIES;
  const q = debouncedSearch.toLowerCase().trim();
  return CATEGORIES.filter(c =>
    c.name.toLowerCase().includes(q) ||
    c.description.toLowerCase().includes(q)
  );
}, [debouncedSearch]);
```

### 6.3 Sub-Components

**PopularTypePill** — Horizontal scroll pill for popular types
```typescript
function PopularTypePill({ type, onClick }: { type: QRType; onClick: (type: QRType) => void })
```
- Renders: emoji icon + type name in a rounded pill
- Hover: emerald border + background
- Click: `onClick(type)` → `handleTypeClick` → `setSelectedType(type.id)` + `setStep('bulk-data')`

**CategoryCard** — Category selection card
```typescript
function CategoryCard({ category, onClick }: { category: QRCategory; onClick: (id: number) => void })
```
- Renders: emoji icon + name + type count badge + active indicator dot
- Active categories: emerald hover, green dot, clickable
- Inactive categories: 60% opacity, "Soon" badge, cursor-default
- Click: `onClick(category.id)` → `handleCategoryClick` → `setSelectedCategory(id)`

**SearchResultItem** — Type card shown in search results
```typescript
function SearchResultItem({ type, index, onClick }: { type: QRType; index: number; onClick: (type: QRType) => void })
```
- Renders: emoji icon + name + category badge + description
- Staggered animation with `custom={index}`
- Click: `onClick(type)` → `handleTypeClick` → `setSelectedType(type.id)` + `setStep('bulk-data')`

### 6.4 Layout Structure

```
┌──────────────────────────────────────────────────────┐
│ ⚡ STICKY (z-10, backdrop-blur-xl)                   │
│ ┌──────────────────────────────────────────────────┐ │
│ │ 🔍 Search: "wifi, vcard, upi..."            ✕  │ │
│ └──────────────────────────────────────────────────┘ │
│                                                      │
│ POPULAR TYPES (only when searchQuery === '')         │
│ ┌──────────────────────────────────────────────────┐ │
│ │ [🔗 Website] [📧 Email] [📞 Phone] [💚 WhatsApp]│ │
│ │ [📶 WiFi] [👤 vCard] [📍 Maps] [💳 UPI] [⭐ Rev]│ │
│ └──────────────────────────────────────────────────┘ │
├──────────────────────────────────────────────────────┤
│ CONTENT (scrollable)                                 │
│                                                      │
│ ── ALL CATEGORIES ──                                 │
│ ┌────────┐ ┌────────┐ ┌────────┐ ┌────────┐        │
│ │ 💬 Comm│ │ 📱 Soci│ │ 💳 Pay │ │ 🏢 Biz │        │
│ │ 24  🟢 │ │ 22  🟢 │ │ 25  🟢 │ │ 28  🟢 │        │
│ └────────┘ └────────┘ └────────┘ └────────┘        │
│ ... (2/3/4/5 cols depending on breakpoint)          │
└──────────────────────────────────────────────────────┘
```

**Responsive grid breakpoints:**
- Mobile: `grid-cols-2`
- SM+: `grid-cols-2` with larger gap
- MD: `grid-cols-3`
- LG: `grid-cols-4`
- XL: `grid-cols-5`

---

## 7. Component: BulkTypeList (Step 1b)

**File**: `src/components/qr/BulkTypeList.tsx` (~325 lines)

### 7.1 Component Tree

```
BulkTypeList
├── Coming Soon Panel (when category is inactive)
│   └── 🚧 "Coming Soon" card
├── Search Mode (when searchQuery is non-empty)
│   ├── SearchResultItem × N (across all categories)
│   └── Empty State
└── Normal Mode (when category is active + no search)
    ├── Back Button (← All Categories)
    ├── Category Description + Type Count Badge
    └── Grouped Type Cards
        ├── Subcategory Header (if subcategory exists)
        │   ├── Title + Divider + Count
        │   └── TypeCard × N (1/2/3 col grid)
        └── Ungrouped Types
            └── TypeCard × N
```

### 7.2 Hooks & Data Flow

```typescript
// Store subscriptions
const selectedCategoryId = useBulkStore((s) => s.selectedCategoryId);
const searchQuery = useBulkStore((s) => s.searchQuery);
const setSelectedType = useBulkStore((s) => s.setSelectedType);
const setStep = useBulkStore((s) => s.setStep);
const goBack = useBulkStore((s) => s.goBack);

// Current category object
const category = useMemo(
  () => CATEGORIES.find((c) => c.id === selectedCategoryId),
  [selectedCategoryId]
);

// Types for this category (lazy load)
const types = useMemo(
  () => (selectedCategoryId ? getQRTypes().filter(t => t.categoryId === selectedCategoryId) : []),
  [selectedCategoryId]
);

// Group types by subcategory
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

// Search results (same logic as BulkCategoryGrid but uses raw searchQuery, not debounced)
const searchResults = useMemo(() => {
  if (!searchQuery.trim()) return [];
  const allTypes = getQRTypes();
  const q = searchQuery.toLowerCase().trim();
  return allTypes.filter(t =>
    isCategoryActive(t.categoryId) && (
      t.name.toLowerCase().includes(q) ||
      t.description.toLowerCase().includes(q) ||
      t.filenamePrefix.toLowerCase().includes(q) ||
      t.subcategory?.toLowerCase().includes(q)
    )
  );
}, [searchQuery]);
```

### 7.3 Three Render Modes

**Mode 1: Inactive Category (Coming Soon)**
- Triggered when `!isCategoryActive(category.id) && !searchQuery.trim()`
- Shows a dashed-border card with 🚧 icon and "Coming Soon" text
- Displays `category.typeCount` as "X QR types will be available here"

**Mode 2: Search Mode**
- Triggered when `searchQuery.trim()` is truthy
- Searches across ALL categories (not just the selected one)
- Shows "X results across all categories" count
- Each result shows category icon + name badge
- Falls back to empty state if no results

**Mode 3: Normal Mode (Category Types)**
- Triggered when `isActive && !searchQuery.trim()`
- Shows back button, category description, type count
- Types are grouped by `subcategory` field
- Subcategory headers: title + horizontal rule + count
- Type cards in responsive grid: 1/2/3 columns

### 7.4 Sub-Components

**TypeCard** — Individual type in the list
```typescript
function TypeCard({ type, onClick }: { type: QRType; onClick: (type: QRType) => void })
```
- Renders: emoji icon + name + "Popular" badge (if applicable) + description + chevron arrow
- Hover: emerald border, icon scale, chevron shift
- Click: `onClick(type)` → `handleTypeClick` → `setSelectedType(type.id)` + `setStep('bulk-data')`

**SearchResultItem** — Type card in search mode
```typescript
function SearchResultItem({ type, index, onClick }: { type: QRType; index: number; onClick: (type: QRType) => void })
```
- Same visual as TypeCard but includes category badge (icon + name)
- Staggered animation with delay per index

### 7.5 Layout Structure

```
┌──────────────────────────────────────────────────────┐
│ ← All Categories                                     │
│                                                      │
│ SMS, Call, Email, Contact, vCard...    24 types      │
│                                                      │
│ ── MESSAGING ──────────────────────── 4 types ──     │
│ ┌───────────────────┐ ┌───────────────────┐          │
│ │ 💬 SMS            │ │ 📞 Phone          │          │
│ │ Send a text msg ➤│ │ Dial a number  ➤ │          │
│ └───────────────────┘ └───────────────────┘          │
│ ┌───────────────────┐ ┌───────────────────┐          │
│ │ 📧 Email     Pop │ │ 💚 WhatsApp  Pop  │          │
│ │ Pre-filled    ➤  │ │ Chat message  ➤   │          │
│ └───────────────────┘ └───────────────────┘          │
│                                                      │
│ ── CONTACT SHARING ────────────────── 3 types ──     │
│ ┌───────────────────┐ ┌───────────────────┐          │
│ │ 👤 vCard     Pop  │ │ 📋 MeCard         │          │
│ │ Share contact ➤  │ │ Japanese card  ➤  │          │
│ └───────────────────┘ └───────────────────┘          │
└──────────────────────────────────────────────────────┘
```

**Responsive grid breakpoints (TypeCard):**
- Mobile: `grid-cols-1`
- MD: `grid-cols-2`
- LG: `grid-cols-3`

---

## 8. Component: BulkQRForgeApp (Wizard Shell)

**File**: `src/components/qr/BulkQRForgeApp.tsx` (~710 lines)

### 8.1 Category/Type Related Responsibilities

The wizard shell handles:
1. **Step routing**: Determines which component to render based on `step` + `selectedCategoryId`
2. **Lazy loading**: `BulkTypeList` is loaded via `next/dynamic` with `ssr: false`
3. **Error boundary**: Catches render errors in the entire wizard
4. **IDB session persistence**: Saves/restores state between page refreshes
5. **SEO content**: Shows rich text below the category grid for SEO

### 8.2 Step Routing Logic

```typescript
function BulkStepContent() {
  const { step, selectedCategoryId } = useBulkStore();

  return (
    <AnimatePresence mode="wait">
      <motion.div key={step} ...>
        {step === 'choose-type' && (
          <div className="mx-auto max-w-7xl px-3 sm:px-6 py-2 sm:py-5">
            {selectedCategoryId === null ? (
              <div>
                <BulkCategoryGrid />     {/* Step 1a: Category Grid */}
                <BulkSEOContent />        {/* SEO text below grid */}
              </div>
            ) : (
              <BulkTypeList />            {/* Step 1b: Type List (lazy-loaded) */}
            )}
          </div>
        )}
        {step === 'bulk-data' && <BulkDataEntry />}
        {step === 'download' && <BulkQRPreview />}
      </motion.div>
    </AnimatePresence>
  );
}
```

### 8.3 Lazy Loading Setup

```typescript
const BulkTypeList = dynamic(() => import('@/components/qr/BulkTypeList'), {
  ssr: false,
  loading: () => (
    <div className="flex flex-col items-center justify-center py-12 gap-3">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-muted-foreground/20 border-t-emerald-500" />
      <p className="text-xs text-muted-foreground">Loading types…</p>
    </div>
  ),
});
```

**Why `ssr: false`?**
- `BulkTypeList` imports `getQRTypes()` which triggers the 800KB array allocation
- On SSR, this would parse 14,000+ lines unnecessarily
- Client-only loading ensures the heavy bundle only loads when the user actually clicks a category

### 8.4 Privacy Badge

When `selectedCategoryId === null` (showing category grid), a privacy badge appears:

```typescript
<div className="inline-flex items-center gap-1.5 sm:gap-2 rounded-full border border-border/50 bg-muted/30 px-2.5 sm:px-4 py-1 sm:py-1.5 text-[9px] sm:text-xs text-muted-foreground/70">
  <Shield className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-emerald-500/70" />
  <span>100% Browser-Based · Zero Data on Servers · No Tracking</span>
</div>
```

---

## 9. Lazy Loading & Performance Strategy

### 9.1 Three-Tier Lazy Loading

```
Tier 1: Immediate (page load)
  ├── CATEGORIES array (~5KB) — imported statically in BulkCategoryGrid
  ├── POPULAR_TYPES array (~3KB) — imported statically in BulkCategoryGrid
  └── Store actions — always available

Tier 2: On Category Click (first interaction)
  ├── BulkTypeList component — loaded via next/dynamic
  └── getQRTypes() — triggered inside BulkTypeList's useMemo
      └── 800KB array parsed and cached in _QR_TYPES singleton

Tier 3: On Search (first keystroke)
  └── getQRTypes() — triggered inside BulkCategoryGrid's searchResults useMemo
      └── If Tier 2 already loaded: returns cached reference (0ms)
      └── If not loaded yet: parses 800KB array, then caches
```

### 9.2 Import Rules (CRITICAL)

```typescript
// ✅ CORRECT: Import from qr-categories (5KB)
import { CATEGORIES, isCategoryActive, type QRType, type QRCategory } from '@/lib/qr-categories';

// ✅ CORRECT: Import lazy getter from qr-types
import { getQRTypes, POPULAR_TYPE_IDS } from '@/lib/qr-types';

// ❌ FORBIDDEN: Never import the full type dictionary at top level
// This would bundle 800KB into the initial page load:
import { QR_TYPES } from '@/lib/qr-types';  // WRONG — file doesn't even export this
```

### 9.3 Debounce Strategy

```typescript
// Custom debounce hook (inline, no external dependency)
function useDebouncedValue<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debouncedValue;
}

// Usage: 250ms debounce on search query
const debouncedSearch = useDebouncedValue(searchQuery, 250);
```

**Why 250ms?**
- Fast enough to feel responsive (< 300ms perceived latency)
- Slow enough to avoid filtering 1469 types on every keystroke
- Prevents layout thrashing from rapid AnimatePresence transitions

### 9.4 useMemo Dependency Strategy

| Computation | Dependencies | When Recomputed |
|-------------|-------------|-----------------|
| `popularTypes` | `[]` (empty) | Once on mount |
| `searchResults` | `[debouncedSearch]` | On debounced search change |
| `filteredCategories` | `[debouncedSearch]` | On debounced search change |
| `types` (BulkTypeList) | `[selectedCategoryId]` | On category change |
| `groupedTypes` | `[types]` | When category types change |
| `category` | `[selectedCategoryId]` | On category change |

---

## 10. Animation System

### 10.1 Animation Variants

All animations use **Framer Motion** with spring physics.

**Grid container (stagger children):**
```typescript
const gridContainerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.03 },  // 30ms between each card
  },
};
```

**Grid item (scale + fade):**
```typescript
const gridItemVariants = {
  hidden: { opacity: 0, y: 12, scale: 0.95 },
  visible: {
    opacity: 1, y: 0, scale: 1,
    transition: { type: 'spring', stiffness: 400, damping: 25 },
  },
};
```

**Search results (stagger with delay):**
```typescript
const searchResultVariants = {
  hidden: { opacity: 0, x: -8 },
  visible: (i: number) => ({
    opacity: 1, x: 0,
    transition: { delay: i * 0.03, type: 'spring', stiffness: 400, damping: 30 },
  }),
};
```

**Type list container (stagger):**
```typescript
const listContainerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.04 },  // 40ms between items
  },
};
```

**Type list item (slide from left):**
```typescript
const listItemVariants = {
  hidden: { opacity: 0, x: -12 },
  visible: {
    opacity: 1, x: 0,
    transition: { type: 'spring', stiffness: 400, damping: 28 },
  },
};
```

### 10.2 Page Transitions

**Category Grid ↔ Type List** (in BulkQRForgeApp):
```typescript
<motion.div
  key={step}
  initial={{ opacity: 0, y: 12 }}
  animate={{ opacity: 1, y: 0 }}
  exit={{ opacity: 0, y: -12 }}
  transition={{ duration: 0.3, ease: 'easeOut' }}
>
```

**Search ↔ Grid** (in BulkCategoryGrid):
```typescript
<AnimatePresence mode="wait">
  {debouncedSearch.trim() ? (
    <motion.div key="search" initial={{ opacity: 0, y: 8 }} ... />
  ) : (
    <motion.div key="categories" initial={{ opacity: 0, y: 8 }} ... />
  )}
</AnimatePresence>
```

**Category → Type List** (in BulkTypeList):
```typescript
<motion.div
  key={`category-${category.id}`}
  initial={{ opacity: 0, x: 20 }}    // Slide from right
  animate={{ opacity: 1, x: 0 }}
  exit={{ opacity: 0, x: -20 }}       // Slide out left
  transition={{ duration: 0.25, type: 'spring', stiffness: 300, damping: 30 }}
>
```

### 10.3 Micro-Interactions

| Element | Interaction | CSS/Animation |
|---------|------------|---------------|
| Category Card | Hover | `hover:border-emerald-400 hover:bg-emerald-50` |
| Category Card | Press | `active:scale-[0.97]` |
| Category Icon | Hover | `group-hover:scale-110` |
| Popular Pill | Hover | `hover:border-emerald-400 hover:bg-emerald-50` |
| Popular Pill | Press | `active:scale-95` |
| Type Card | Hover | `hover:border-emerald-400 hover:bg-emerald-50` |
| Type Card | Press | `active:scale-[0.98]` |
| Type Icon | Hover | `group-hover:scale-110` |
| Chevron | Hover | `group-hover:translate-x-0.5 group-hover:text-emerald-500` |
| Search Clear | Hover | `hover:text-foreground` |
| Active Dot | Static | `bg-emerald-500` pulsing dot |

---

## 11. Search Architecture

### 11.1 Search Fields

Search matches against 4 fields of each `QRType`:

| Field | Example | Priority |
|-------|---------|----------|
| `name` | "WhatsApp", "WiFi Network" | Primary |
| `description` | "Start a WhatsApp chat" | Secondary |
| `filenamePrefix` | "whatsapp", "wifi-network" | Tertiary |
| `subcategory` | "Messaging", "Contact Sharing" | Quaternary |

### 11.2 Search Flow

```
User types "wifi"
  │
  ├── searchQuery = "wifi" (immediate, in store)
  │
  ├── useDebouncedValue waits 250ms
  │
  ├── debouncedSearch = "wifi"
  │
  ├── BulkCategoryGrid.searchResults recomputes:
  │   getQRTypes() → filter: name/desc/prefix/sub includes "wifi"
  │   → [{ id: 16, name: "WiFi Network", ... }]
  │
  ├── BulkCategoryGrid.filteredCategories recomputes:
  │   CATEGORIES → filter: name/desc includes "wifi"
  │   → [] (no category named "wifi")
  │
  └── Render decision:
      searchResults.length > 0 → Show SearchResultItem list
      else if filteredCategories.length > 0 → Show category cards
      else → Show empty state
```

### 11.3 Search in BulkTypeList

BulkTypeList also has its own `searchResults` useMemo that:
- Uses the **same store `searchQuery`** (shared state)
- Uses `searchQuery` directly (not debounced) — the debounce is already applied in BulkCategoryGrid
- Searches across ALL categories, not just the selected one
- This allows searching while viewing a specific category's types

### 11.4 Clear Search

```typescript
const clearSearch = useCallback(() => {
  setSearchQuery('');
}, [setSearchQuery]);
```

- Triggered by the X button in the search bar
- Resets `searchQuery` in the store
- Both BulkCategoryGrid and BulkTypeList react to the change

---

## 12. Full Code — Data Layer

### 12.1 `src/lib/qr-categories.ts` (Complete)

```typescript
/**
 * QRForge PRO - QR Category & Type Definitions (Lightweight)
 *
 * This file contains ONLY the types, categories array, and helper functions
 * that do NOT depend on the massive QR_TYPES array.
 * Import this when you only need category metadata or types — avoids loading
 * the full 1469-type dataset.
 */

// ─── TYPES ──────────────────────────────────────────────────────────────────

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

// ─── CATEGORIES ──────────────────────────────────────────────────────────────

export const CATEGORIES: QRCategory[] = [
  { id: 1, name: 'Communication', icon: '💬', description: 'SMS, Call, Email, Contact, vCard, WhatsApp, Telegram, Zoom, Calendly, Meeting Invite', typeCount: 24, color: 'blue', active: true},
  { id: 2, name: 'Social Media', icon: '📱', description: 'Instagram, Facebook, YouTube, LinkedIn, TikTok', typeCount: 22, color: 'pink', active: true},
  { id: 3, name: 'Payment', icon: '💳', description: 'UPI, PayPal, Razorpay, Bank Transfer', typeCount: 25, color: 'green', active: true},
  { id: 4, name: 'Business & Marketing', icon: '🏢', description: 'Google Maps, Reviews, App Links, Shopify, Menu, Booking', typeCount: 28, color: 'violet', active: true},
  { id: 5, name: 'Networking & Identity', icon: '👤', description: 'vCard, Business Card, Employee Badge, Student ID, Pet ID, Link in Bio', typeCount: 25, color: 'amber', active: true},
  { id: 6, name: 'Events & Venues', icon: '📅', description: 'Calendar, Tickets, RSVP, Venue Maps, Museum', typeCount: 17, color: 'orange', active: true},
  { id: 7, name: 'Education', icon: '🎓', description: 'Courses, Assignments, Attendance, Library, Exams', typeCount: 25, color: 'teal', active: true},
  { id: 8, name: 'Healthcare & Wellness', icon: '🏥', description: 'Appointments, Telemedicine, Fitness, Mental Health, Organ Donor', typeCount: 25, color: 'red', active: true},
  { id: 9, name: 'Food & Restaurant QR', icon: '🍽️', description: 'Menu, Ordering, Delivery, Kitchen, Reviews, Loyalty, Marketing, Staff, Cloud Kitchen, Franchise, Food Packaging, Analytics', typeCount: 162, color: 'yellow', active: true},
  { id: 10, name: 'Smart Packaging & Product QR', icon: '📦', description: 'Electronics, Product Lifecycle, Packaging, FMCG, Fashion, Cosmetics, Warranty, Authenticity, GS1, Size Guide', typeCount: 107, color: 'indigo', active: true},
  { id: 11, name: 'Government & Public Services', icon: '🏛️', description: 'Forms, Transport, Emergency, Recycling, Community', typeCount: 24, color: 'slate', active: true},
  { id: 12, name: 'Real Estate QR', icon: '🏠', description: 'Property, Rental, Smart Home, Building Access, Navigation, Property Management, Marketing, Documents, Virtual Tour, Floor Plan', typeCount: 96, color: 'emerald', active: true},
  { id: 13, name: 'Automotive QR', icon: '🚗', description: 'Vehicle, EV Charging, Parking, Fleet, Service, Insurance, Logistics, Transport, Dealership, Tracking', typeCount: 102, color: 'sky', active: true},
  { id: 14, name: 'Legal & Compliance', icon: '⚖️', description: 'Contracts, NDA, Compliance, Copyright, GDPR', typeCount: 22, color: 'stone', active: true},
  { id: 15, name: 'Environment & Sustainability', icon: '🌿', description: 'Carbon, Recycling, EV Charging, Solar, Water Dashboard', typeCount: 24, color: 'lime', active: true},
  { id: 16, name: 'Personal & Lifestyle', icon: '✨', description: 'Portfolio, Resume, Blog, Gift Registry, Finance Tracker', typeCount: 17, color: 'sky', active: true},
  { id: 17, name: 'Creative & Design QR', icon: '🎨', description: 'Design Platforms, Portfolio, Showcase, Client Workflow, Design Files, Assets, Creative Marketing, AI Creative, Automation', typeCount: 69, color: 'fuchsia', active: true},
  { id: 18, name: 'Security & Verification', icon: '🔐', description: '2FA, Digital Signature, Authenticity, Access Control, Visitor Check-in', typeCount: 22, color: 'rose', active: true},
  { id: 19, name: 'Gaming & Esports QR', icon: '🎮', description: 'Gaming Platforms, Gamer Identity, Esports, Tournaments, Game Downloads, Streaming, Creator Economy, Community, Marketing, Analytics', typeCount: 77, color: 'cyan', active: true},
  { id: 20, name: 'Travel & Tourism', icon: '✈️', description: 'Boarding Pass, Hotel, Audio Guide, Walking Tour, Visa, Train Ticket', typeCount: 22, color: 'grape', active: true},
  { id: 21, name: 'E-Commerce', icon: '🛒', description: 'Amazon, Shopify, WooCommerce, Etsy, eBay, Flipkart, Meesho, Alibaba, Product, Checkout, Cart, Affiliate, Store, Flash Sale, Coupon, Discount, Catalog, Pre-order, Deals, Invoice, Receipt, Shipping, Alerts, Seller, Return', typeCount: 41, color: 'orange', active: true},
  { id: 22, name: 'Calendar & Scheduling', icon: '📆', description: 'Apple Calendar, Meeting Scheduler, Booking, Shift Roster, Countdown', typeCount: 18, color: 'teal', active: true},
  { id: 23, name: 'Office & Productivity', icon: '📊', description: 'Google Sheets, Excel, Forms, Docs, Slides, Notion, Trello, Figma', typeCount: 25, color: 'blue', active: true},
  { id: 24, name: 'Brand & Logo', icon: '🏷️', description: 'Brand Guidelines, Logo Download, Style Guide, Color Palette, Typography', typeCount: 25, color: 'purple', active: true},
  { id: 25, name: 'Music & Audio', icon: '🎵', description: 'YouTube Music, Amazon Music, Bandcamp, Sheet Music, Lyrics, Audiobook', typeCount: 17, color: 'violet', active: true},
  { id: 26, name: 'PDF & Documents', icon: '📄', description: 'PDF Brochure, Whitepaper, Invoice, Catalog, Manual, Price List', typeCount: 25, color: 'gray', active: true},
  { id: 27, name: 'Resume & Career', icon: '💼', description: 'Interactive Resume, Video Resume, Cover Letter, Skills, Certifications', typeCount: 17, color: 'emerald', active: true},
  { id: 28, name: 'AI & Automation QR', icon: '🤖', description: 'ChatGPT, Gemini, Claude, Perplexity, Copilot, Midjourney, Runway, Suno, ElevenLabs, Notion AI, AI Agents, Prompt Library, Automation Workflows', typeCount: 31, color: 'cyan', active: true},
  { id: 29, name: 'Marketing & Analytics QR', icon: '📈', description: 'Campaigns, Analytics, SEO, Dynamic QR, Lead Capture, UTM, Conversion, AI Marketing, Automation, A/B Testing, Tracking', typeCount: 86, color: 'amber', active: true},
  { id: 30, name: 'Website & Landing Pages', icon: '🖥️', description: 'Homepage, Coming Soon, Pricing, SaaS Dashboard, Blog, FAQ, Thank You Page', typeCount: 21, color: 'blue', active: true},
  { id: 31, name: 'Creator & Content Economy', icon: '🎬', description: 'YouTube, TikTok, Reels, Patreon, Ko-fi, Buy Me a Coffee, Merch, Fan Community', typeCount: 22, color: 'pink', active: true},
  { id: 32, name: 'Finance & Investment', icon: '💹', description: 'Stock Market, Mutual Fund, SIP, EMI Calculator, Tax, Insurance, FD, Demat', typeCount: 18, color: 'green', active: true},
  { id: 33, name: 'URL & Website', icon: '🌐', description: 'URL QR, Dynamic URL, Deep Link, Geo Redirect, UTM, Campaign, CTA, Retargeting, Conversion QR', typeCount: 20, color: 'sky', active: true},
  { id: 34, name: 'Cloud Kitchen & Delivery QR', icon: '☁️', description: 'Cloud Kitchen, Delivery Platforms, Operations, Marketing, Analytics, Smart Ordering, Delivery Workflow', typeCount: 30, color: 'sky', active: true},
  { id: 35, name: 'Google Ecosystem QR', icon: '🔍', description: 'Gmail, Drive, Docs, Sheets, Slides, Meet, Calendar, Maps, Forms, Classroom, Photos, Reviews, Business Profile, Play, YouTube, Gemini', typeCount: 21, color: 'blue', active: true},
  { id: 36, name: 'Microsoft Ecosystem QR', icon: '🪟', description: 'Outlook, Teams, OneDrive, Excel, Word, PowerPoint, Forms, Azure, Xbox', typeCount: 22, color: 'blue', active: true},
  { id: 37, name: 'Apple Ecosystem QR', icon: '🍎', description: 'Apple Maps, FaceTime, Apple Music, App Store, Apple Wallet, Apple Calendar', typeCount: 20, color: 'gray', active: true},
  { id: 38, name: 'Productivity App QR', icon: '⚡', description: 'Notion, Trello, Slack, Zoom, Calendly, ClickUp, Asana, Monday, Airtable, Canva, Figma, Todoist, Jira, Basecamp, Linear, Miro, Evernote, Obsidian, Roam Research, Bear Notes, Loom, Grammarly, 1Password, Things, Height', typeCount: 25, color: 'teal', active: true},
  { id: 39, name: 'Customize QR', icon: '🎨', description: 'Custom Colors, Gradients, Shapes, Logos, Frames, Effects, Templates, Styles, Patterns, Sticker, Print, Export Format', typeCount: 50, color: 'fuchsia', active: true},
];

export const POPULAR_TYPE_IDS = [1, 2, 3, 5, 16, 33, 49, 50, 83, 203];

// ─── POPULAR TYPES (Inline — no QR_TYPES dependency) ────────────────────────

export const POPULAR_TYPES: QRType[] = [
  {
    id: 1, name: 'Website URL', description: 'Link to any website or web page', icon: '🔗',
    categoryId: 1, popular: true, filenamePrefix: 'website-url',
    formFields: [
      { name: 'url', label: 'Website URL', type: 'url', placeholder: 'https://example.com', required: true, helperText: 'Enter the full URL including https://', autoComplete: 'url' },
    ],
    encodeData: (d) => d.url?.startsWith('http') ? d.url : 'https://' + d.url,
  },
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
  {
    id: 3, name: 'Phone Number', description: 'Dial a phone number instantly', icon: '📞',
    categoryId: 1, popular: true, filenamePrefix: 'phone-number',
    formFields: [
      { name: 'phone', label: 'Phone Number', type: 'tel', placeholder: '+1 555 123 4567', required: true, helperText: 'Include country code (e.g., +1, +91)', autoComplete: 'tel' },
    ],
    encodeData: (d) => 'tel:' + d.phone?.replace(/[\s()-]/g, ''),
  },
  {
    id: 5, name: 'WhatsApp', description: 'Start a WhatsApp chat with pre-filled message', icon: '💚',
    categoryId: 1, popular: true, filenamePrefix: 'whatsapp',
    formFields: [
      { name: 'phone', label: 'Phone Number', type: 'tel', placeholder: '+91 98765 43210', required: true, helperText: 'Include country code' },
      { name: 'message', label: 'Pre-filled Message', type: 'textarea', placeholder: 'Hello! I found you via QR code...', maxLength: 1000 },
    ],
    encodeData: (d) => { const p = d.phone?.replace(/[^0-9]/g, ''); return buildUrl('https://wa.me/' + p, { text: d.message }); },
  },
  {
    id: 16, name: 'WiFi Network', description: 'Connect to a WiFi network instantly', icon: '📶',
    categoryId: 1, popular: true, filenamePrefix: 'wifi-network',
    formFields: [
      { name: 'ssid', label: 'Network Name (SSID)', type: 'text', placeholder: 'MyWiFiNetwork', required: true },
      { name: 'password', label: 'Password', type: 'password', placeholder: 'Enter WiFi password' },
      { name: 'encryption', label: 'Encryption', type: 'select', defaultValue: 'WPA', options: [{ label: 'WPA/WPA2', value: 'WPA' }, { label: 'WEP', value: 'WEP' }, { label: 'None', value: 'nopass' }] },
      { name: 'hidden', label: 'Hidden Network', type: 'checkbox', defaultValue: 'false' },
    ],
    encodeData: (d) => `WIFI:T:${d.encryption || 'WPA'};S:${d.ssid};P:${d.password || ''};H:${d.hidden === 'true' ? 'true' : 'false'};;`,
  },
  {
    id: 33, name: 'vCard Contact', description: 'Share contact information via vCard', icon: '👤',
    categoryId: 5, popular: true, filenamePrefix: 'vcard-contact',
    formFields: [
      { name: 'firstName', label: 'First Name', type: 'text', placeholder: 'John', required: true },
      { name: 'lastName', label: 'Last Name', type: 'text', placeholder: 'Doe' },
      { name: 'phone', label: 'Phone', type: 'tel', placeholder: '+1 555 123 4567' },
      { name: 'email', label: 'Email', type: 'email', placeholder: 'john@example.com' },
      { name: 'organization', label: 'Organization', type: 'text', placeholder: 'Company Inc.' },
      { name: 'url', label: 'Website', type: 'url', placeholder: 'https://example.com' },
    ],
    encodeData: (d) => {
      const lines = ['BEGIN:VCARD', 'VERSION:3.0'];
      lines.push('FN:' + escapeVCard((d.firstName || '') + ' ' + (d.lastName || '')));
      if (d.lastName || d.firstName) lines.push('N:' + escapeVCard(d.lastName || '') + ';' + escapeVCard(d.firstName || '') + ';;;');
      if (d.phone) lines.push('TEL:' + escapeVCard(d.phone));
      if (d.email) lines.push('EMAIL:' + escapeVCard(d.email));
      if (d.organization) lines.push('ORG:' + escapeVCard(d.organization));
      if (d.url) lines.push('URL:' + escapeVCard(d.url));
      lines.push('END:VCARD');
      return lines.join('\n');
    },
  },
  {
    id: 49, name: 'Google Maps Location', description: 'Share a location on Google Maps', icon: '📍',
    categoryId: 4, popular: true, filenamePrefix: 'google-maps',
    formFields: [
      { name: 'query', label: 'Location', type: 'text', placeholder: 'Statue of Liberty', required: true, helperText: 'Enter a place name or address' },
    ],
    encodeData: (d) => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(d.query || ''),
  },
  {
    id: 50, name: 'Google Review Link', description: 'Direct link to leave a Google review', icon: '⭐',
    categoryId: 4, popular: true, filenamePrefix: 'google-review',
    formFields: [
      { name: 'placeId', label: 'Google Place ID', type: 'text', placeholder: 'ChIJN1t_tDeuEmsRUsoyG83frY4', required: true, helperText: 'Find your Place ID at google.com/maps' },
    ],
    encodeData: (d) => 'https://search.google.com/local/writereview?placeid=' + encodeURIComponent(d.placeId || ''),
  },
  {
    id: 83, name: 'UPI Payment', description: 'Receive payments via UPI', icon: '💳',
    categoryId: 3, popular: true, filenamePrefix: 'upi-payment',
    formFields: [
      { name: 'upiId', label: 'UPI ID', type: 'text', placeholder: 'merchant@upi', required: true, helperText: 'Enter your UPI ID (e.g., name@bank)' },
      { name: 'name', label: 'Payee Name', type: 'text', placeholder: 'Merchant Name' },
      { name: 'amount', label: 'Amount (₹)', type: 'number', placeholder: '100', min: 1 },
      { name: 'note', label: 'Transaction Note', type: 'text', placeholder: 'Payment for...' },
    ],
    encodeData: (d) => buildUrl('upi://pay', { pa: d.upiId, pn: d.name, am: d.amount, tn: d.note }),
  },
  {
    id: 203, name: 'App Store Link', description: 'Link to your app on App Store or Google Play', icon: '📱',
    categoryId: 4, popular: true, filenamePrefix: 'app-store',
    formFields: [
      { name: 'url', label: 'App Store URL', type: 'url', placeholder: 'https://apps.apple.com/app/...', required: true },
    ],
    encodeData: (d) => d.url?.startsWith('http') ? d.url : 'https://' + d.url,
  },
];

// ─── HELPERS ──────────────────────────────────────────────────────────────────

export function buildUrl(base: string, params: Record<string, string>): string {
  const filtered = Object.entries(params).filter(([, v]) => v && v.trim());
  if (filtered.length === 0) return base;
  return base + '?' + filtered.map(([k, v]) => k + '=' + encodeURIComponent(v)).join('&');
}

export function escapeVCard(s: string): string {
  if (!s) return '';
  return s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/:/g, '\\:').replace(/\n/g, '\\n');
}

export function isCategoryActive(categoryId: number): boolean {
  const cat = CATEGORIES.find(c => c.id === categoryId);
  return cat?.active ?? false;
}

export function getActiveCategories(): QRCategory[] {
  return CATEGORIES.filter(c => c.active);
}
```

### 12.2 `src/lib/qr-types.ts` (Lazy Loading Shell)

```typescript
/**
 * QRForge PRO - QR Type Definitions
 * 39 Categories · 1469 Types · Complete Form Specifications
 */

// Re-export everything from the lightweight categories module
export {
  type FieldType, type FormField, type QRType, type QRCategory,
  CATEGORIES, POPULAR_TYPE_IDS, POPULAR_TYPES,
  buildUrl, escapeVCard, isCategoryActive, getActiveCategories,
} from './qr-categories';

import {
  POPULAR_TYPE_IDS as _POPULAR_TYPE_IDS,
  POPULAR_TYPES as _POPULAR_TYPES,
  isCategoryActive as _isCategoryActive,
  buildUrl, escapeVCard,
} from './qr-categories';
import type { QRType, QRCategory } from './qr-categories';

// ─── ALL 1469 QR TYPES (Lazy-loaded) ────────────────────────────────────────

let _QR_TYPES: QRType[] | null = null;

export function getQRTypes(): QRType[] {
  if (!_QR_TYPES) {
    _QR_TYPES = [
      // ... 14,000+ lines of QR type definitions ...
      // Each type follows the QRType interface with:
      //   id, name, description, icon, categoryId, formFields, encodeData, popular?, filenamePrefix, subcategory?
    ];
  }
  return _QR_TYPES;
}

export function getTypeById(id: number): QRType | undefined {
  return getQRTypes().find(t => t.id === id);
}
```

---

## 13. Full Code — BulkCategoryGrid

```typescript
'use client';

import { useMemo, useCallback, useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { useBulkStore } from '@/lib/bulk-store';
import {
  CATEGORIES,
  isCategoryActive,
  type QRType,
  type QRCategory,
} from '@/lib/qr-categories';
import { getQRTypes, POPULAR_TYPE_IDS } from '@/lib/qr-types';

// ─── Animation Variants ─────────────────────────────────────────────────────

const gridContainerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.03 },
  },
};

const gridItemVariants = {
  hidden: { opacity: 0, y: 12, scale: 0.95 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { type: 'spring', stiffness: 400, damping: 25 },
  },
};

const searchResultVariants = {
  hidden: { opacity: 0, x: -8 },
  visible: (i: number) => ({
    opacity: 1,
    x: 0,
    transition: { delay: i * 0.03, type: 'spring', stiffness: 400, damping: 30 },
  }),
};

// ─── Debounce Hook ──────────────────────────────────────────────────────────

function useDebouncedValue<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debouncedValue;
}

// ─── Popular Type Pill ──────────────────────────────────────────────────────

function PopularTypePill({
  type,
  onClick,
}: {
  type: QRType;
  onClick: (type: QRType) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onClick(type)}
      className="flex items-center gap-1.5 whitespace-nowrap rounded-full border bg-background px-3 py-2 text-sm font-medium shadow-xs transition-all hover:border-emerald-400 hover:bg-emerald-50 hover:text-emerald-700 active:scale-95 dark:hover:bg-emerald-950 dark:hover:text-emerald-300"
    >
      <span className="text-base leading-none">{type.icon}</span>
      <span className="text-xs sm:text-sm">{type.name}</span>
    </button>
  );
}

// ─── Category Card ──────────────────────────────────────────────────────────

function CategoryCard({
  category,
  onClick,
}: {
  category: (typeof CATEGORIES)[number];
  onClick: (id: number) => void;
}) {
  const isActive = category.active;

  return (
    <motion.div
      variants={gridItemVariants}
      className={!isActive ? 'opacity-60' : ''}
    >
      <button
        type="button"
        onClick={() => isActive && onClick(category.id)}
        className={!isActive ? 'cursor-default' : 'cursor-pointer group w-full'}
      >
        <div
          className={
            'flex items-center gap-2.5 sm:gap-3 rounded-xl border bg-[#F8FAFC] p-2.5 sm:p-3 text-left shadow-xs transition-all min-h-[44px] ' +
            (isActive
              ? 'hover:border-emerald-400 hover:bg-emerald-50 active:scale-[0.97] dark:bg-slate-800/40 dark:hover:bg-emerald-950/40'
              : 'dark:bg-slate-800/20')
          }
        >
          <span className={'text-[22px] sm:text-[28px] leading-none shrink-0 ' + (isActive ? 'transition-transform group-hover:scale-110' : '')}>
            {category.icon}
          </span>
          <div className="min-w-0 flex-1 overflow-hidden">
            <div className="flex items-center gap-1">
              <span className="truncate text-xs sm:text-sm font-semibold text-foreground leading-tight">
                {category.name}
              </span>
              {isActive ? (
                <span className="inline-flex size-1.5 sm:size-2 shrink-0 rounded-full bg-emerald-500" title="Active" />
              ) : null}
            </div>
            <div className="mt-0.5 flex items-center gap-1">
              <Badge
                variant="secondary"
                className="text-[9px] sm:text-[10px] font-medium tabular-nums px-1 sm:px-1.5 py-0"
              >
                {category.typeCount}
              </Badge>
              {!isActive && (
                <Badge
                  className="bg-amber-100 text-amber-700 text-[8px] sm:text-[9px] px-1 py-0 dark:bg-amber-900/50 dark:text-amber-300"
                >
                  Soon
                </Badge>
              )}
            </div>
          </div>
        </div>
      </button>
    </motion.div>
  );
}

// ─── Search Result Item ─────────────────────────────────────────────────────

function SearchResultItem({
  type,
  index,
  onClick,
}: {
  type: QRType;
  index: number;
  onClick: (type: QRType) => void;
}) {
  const category = CATEGORIES.find((c) => c.id === type.categoryId);

  return (
    <motion.button
      type="button"
      custom={index}
      variants={searchResultVariants}
      onClick={() => onClick(type)}
      className="group flex w-full items-center gap-2.5 sm:gap-3 rounded-lg border bg-background p-2.5 sm:p-3 text-left shadow-xs transition-all hover:border-emerald-400 hover:bg-emerald-50 active:scale-[0.98] dark:hover:bg-emerald-950/40"
    >
      <span className="text-xl sm:text-2xl leading-none shrink-0">{type.icon}</span>
      <div className="min-w-0 flex-1 overflow-hidden">
        <div className="flex items-center gap-1.5 sm:gap-2">
          <span className="truncate text-xs sm:text-sm font-semibold text-foreground">
            {type.name}
          </span>
          {category && (
            <Badge variant="outline" className="shrink-0 text-[9px] sm:text-[10px] px-1 py-0">
              {category.name}
            </Badge>
          )}
        </div>
        <p className="mt-0.5 truncate text-[10px] sm:text-xs text-muted-foreground">
          {type.description}
        </p>
      </div>
    </motion.button>
  );
}

// ─── Main Component ─────────────────────────────────────────────────────────

export default function BulkCategoryGrid() {
  const searchQuery = useBulkStore((s) => s.searchQuery);
  const setSearchQuery = useBulkStore((s) => s.setSearchQuery);
  const setSelectedCategory = useBulkStore((s) => s.setSelectedCategory);
  const setSelectedType = useBulkStore((s) => s.setSelectedType);
  const setStep = useBulkStore((s) => s.setStep);

  const debouncedSearch = useDebouncedValue(searchQuery, 250);

  const popularTypes = useMemo(() => {
    const types = getQRTypes();
    return types.filter(t => t.popular && isCategoryActive(t.categoryId));
  }, []);

  const searchResults = useMemo(() => {
    if (!debouncedSearch.trim()) return [];
    const types = getQRTypes();
    const q = debouncedSearch.toLowerCase().trim();
    return types.filter(t =>
      isCategoryActive(t.categoryId) && (
        t.name.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.filenamePrefix.toLowerCase().includes(q) ||
        t.subcategory?.toLowerCase().includes(q)
      )
    );
  }, [debouncedSearch]);

  const filteredCategories = useMemo(() => {
    if (!debouncedSearch.trim()) return CATEGORIES;
    const q = debouncedSearch.toLowerCase().trim();
    return CATEGORIES.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q)
    );
  }, [debouncedSearch]);

  const handleCategoryClick = useCallback(
    (id: number) => {
      setSelectedCategory(id);
    },
    [setSelectedCategory]
  );

  const handleTypeClick = useCallback(
    (type: QRType) => {
      setSelectedType(type.id);
      setStep('bulk-data');
    },
    [setSelectedType, setStep]
  );

  const clearSearch = useCallback(() => {
    setSearchQuery('');
  }, [setSearchQuery]);

  return (
    <div className="flex flex-col gap-3 sm:gap-4">
      {/* Sticky Search Bar + Popular Types */}
      <div className="sticky top-0 z-10 -mx-4 sm:-mx-6 px-4 sm:px-6 pb-2.5 sm:pb-3 bg-background/95 backdrop-blur-xl border-b border-border/30">
        <div className="pt-1">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search QR type for bulk... (wifi, vcard, upi)"
              className="h-10 w-full rounded-full pl-10 pr-9 text-sm"
              data-search-input
              aria-label="Search QR types for bulk generation"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={clearSearch}
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-muted-foreground transition-colors hover:text-foreground"
                aria-label="Clear search"
              >
                <X className="size-4" />
              </button>
            )}
          </div>
        </div>

        {/* Popular Types Row */}
        {!searchQuery && (
          <div className="mt-2.5 sm:mt-3">
            <h3 className="mb-1.5 sm:mb-2 text-[10px] sm:text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Popular Types
            </h3>
            <ScrollArea className="w-full">
              <div className="flex gap-1.5 sm:gap-2 pb-1">
                {popularTypes.map((type) => (
                  <PopularTypePill
                    key={type.id}
                    type={type}
                    onClick={handleTypeClick}
                  />
                ))}
              </div>
              <ScrollBar orientation="horizontal" />
            </ScrollArea>
          </div>
        )}
      </div>

      {/* Content: Search Results or Category Grid */}
      <AnimatePresence mode="wait">
        {debouncedSearch.trim() ? (
          <motion.div
            key="search"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
          >
            {searchResults.length > 0 ? (
              <motion.div
                initial="hidden"
                animate="visible"
                className="flex flex-col gap-1.5 sm:gap-2"
              >
                <p className="mb-0.5 sm:mb-1 text-[10px] sm:text-xs text-muted-foreground">
                  {searchResults.length} result{searchResults.length !== 1 ? 's' : ''} found
                </p>
                {searchResults.map((type, i) => (
                  <SearchResultItem
                    key={type.id}
                    type={type}
                    index={i}
                    onClick={handleTypeClick}
                  />
                ))}
              </motion.div>
            ) : filteredCategories.length > 0 ? (
              <motion.div
                variants={gridContainerVariants}
                initial="hidden"
                animate="visible"
                className="grid grid-cols-2 gap-2 sm:gap-2.5 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5"
              >
                {filteredCategories.map((cat) => (
                  <CategoryCard
                    key={cat.id}
                    category={cat}
                    onClick={handleCategoryClick}
                  />
                ))}
              </motion.div>
            ) : (
              <div className="flex flex-col items-center justify-center py-10 sm:py-12 text-center">
                <span className="text-3xl sm:text-4xl">🔍</span>
                <p className="mt-2 sm:mt-3 text-sm font-medium text-foreground">
                  No results found
                </p>
                <p className="mt-0.5 sm:mt-1 text-xs text-muted-foreground">
                  Try a different search term
                </p>
              </div>
            )}
          </motion.div>
        ) : (
          <motion.div
            key="categories"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
          >
            <h3 className="mb-1.5 sm:mb-2 text-[10px] sm:text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              All Categories
            </h3>
            <motion.div
              variants={gridContainerVariants}
              initial="hidden"
              animate="visible"
              className="grid grid-cols-2 gap-2 sm:gap-2.5 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5"
            >
              {CATEGORIES.map((cat) => (
                <CategoryCard
                  key={cat.id}
                  category={cat}
                  onClick={handleCategoryClick}
                />
              ))}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
```

---

## 14. Full Code — BulkTypeList

```typescript
'use client';

import { useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronRight, ArrowLeft } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useBulkStore } from '@/lib/bulk-store';
import {
  CATEGORIES,
  isCategoryActive,
  type QRType,
} from '@/lib/qr-categories';
import { getQRTypes } from '@/lib/qr-types';

// ─── Animation Variants ─────────────────────────────────────────────────────

const listContainerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.04 },
  },
};

const listItemVariants = {
  hidden: { opacity: 0, x: -12 },
  visible: {
    opacity: 1,
    x: 0,
    transition: { type: 'spring', stiffness: 400, damping: 28 },
  },
};

const searchResultVariants = {
  hidden: { opacity: 0, x: -8 },
  visible: (i: number) => ({
    opacity: 1,
    x: 0,
    transition: { delay: i * 0.03, type: 'spring', stiffness: 400, damping: 30 },
  }),
};

// ─── Type Card ──────────────────────────────────────────────────────────────

function TypeCard({
  type,
  onClick,
}: {
  type: QRType;
  onClick: (type: QRType) => void;
}) {
  return (
    <motion.button
      type="button"
      variants={listItemVariants}
      onClick={() => onClick(type)}
      className="group flex w-full items-center gap-2 sm:gap-3 rounded-lg border bg-background p-2.5 sm:p-3 text-left shadow-xs transition-all min-h-[48px] sm:min-h-[56px] hover:border-emerald-400 hover:bg-emerald-50 active:scale-[0.98] dark:hover:bg-emerald-950/40"
    >
      <span className="text-xl sm:text-2xl leading-none shrink-0 transition-transform group-hover:scale-110">
        {type.icon}
      </span>
      <div className="min-w-0 flex-1 overflow-hidden">
        <div className="flex items-center gap-1 sm:gap-2">
          <span className="truncate text-xs sm:text-sm font-semibold text-foreground">
            {type.name}
          </span>
          {type.popular && (
            <Badge className="shrink-0 bg-emerald-100 text-emerald-700 text-[8px] sm:text-[9px] px-1 sm:px-1.5 py-0 dark:bg-emerald-900 dark:text-emerald-300">
              Popular
            </Badge>
          )}
        </div>
        <p className="mt-0.5 truncate text-[10px] sm:text-xs text-muted-foreground">
          {type.description}
        </p>
      </div>
      <ChevronRight className="size-3.5 sm:size-4 shrink-0 text-muted-foreground/50 transition-transform group-hover:translate-x-0.5 group-hover:text-emerald-500" />
    </motion.button>
  );
}

// ─── Search Result Item ─────────────────────────────────────────────────────

function SearchResultItem({
  type,
  index,
  onClick,
}: {
  type: QRType;
  index: number;
  onClick: (type: QRType) => void;
}) {
  const category = CATEGORIES.find((c) => c.id === type.categoryId);

  return (
    <motion.button
      type="button"
      custom={index}
      variants={searchResultVariants}
      onClick={() => onClick(type)}
      className="group flex w-full items-center gap-2 sm:gap-3 rounded-lg border bg-background p-2.5 sm:p-3 text-left shadow-xs transition-all hover:border-emerald-400 hover:bg-emerald-50 active:scale-[0.98] dark:hover:bg-emerald-950/40"
    >
      <span className="text-xl sm:text-2xl leading-none shrink-0">{type.icon}</span>
      <div className="min-w-0 flex-1 overflow-hidden">
        <div className="flex items-center gap-1 sm:gap-2">
          <span className="truncate text-xs sm:text-sm font-semibold text-foreground">
            {type.name}
          </span>
          {category && (
            <Badge variant="outline" className="shrink-0 text-[9px] sm:text-[10px] px-1 py-0">
              {category.icon} {category.name}
            </Badge>
          )}
        </div>
        <p className="mt-0.5 truncate text-[10px] sm:text-xs text-muted-foreground">
          {type.description}
        </p>
      </div>
      <ChevronRight className="size-3.5 sm:size-4 shrink-0 text-muted-foreground/50 transition-transform group-hover:translate-x-0.5 group-hover:text-emerald-500" />
    </motion.button>
  );
}

// ─── Main Component ─────────────────────────────────────────────────────────

export default function BulkTypeList() {
  const selectedCategoryId = useBulkStore((s) => s.selectedCategoryId);
  const searchQuery = useBulkStore((s) => s.searchQuery);
  const setSelectedType = useBulkStore((s) => s.setSelectedType);
  const setStep = useBulkStore((s) => s.setStep);
  const goBack = useBulkStore((s) => s.goBack);

  const category = useMemo(
    () => CATEGORIES.find((c) => c.id === selectedCategoryId),
    [selectedCategoryId]
  );

  const types = useMemo(
    () => (selectedCategoryId ? getQRTypes().filter(t => t.categoryId === selectedCategoryId) : []),
    [selectedCategoryId]
  );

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

  const searchResults = useMemo(() => {
    if (!searchQuery.trim()) return [];
    const allTypes = getQRTypes();
    const q = searchQuery.toLowerCase().trim();
    return allTypes.filter(t =>
      isCategoryActive(t.categoryId) && (
        t.name.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.filenamePrefix.toLowerCase().includes(q) ||
        t.subcategory?.toLowerCase().includes(q)
      )
    );
  }, [searchQuery]);

  const handleTypeClick = useCallback(
    (type: QRType) => {
      setSelectedType(type.id);
      setStep('bulk-data');
    },
    [setSelectedType, setStep]
  );

  if (!category) return null;

  const isActive = isCategoryActive(category.id);

  // ── Inactive Category: Coming Soon Panel ────────────────────────────────
  if (!isActive && !searchQuery.trim()) {
    return (
      <AnimatePresence mode="wait">
        <motion.div
          key={`coming-soon-${category.id}`}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -20 }}
          transition={{ duration: 0.25, type: 'spring', stiffness: 300, damping: 30 }}
          className="flex flex-col gap-3"
        >
          <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-amber-300 bg-amber-50/50 p-5 sm:p-6 text-center dark:border-amber-700 dark:bg-amber-950/20">
            <span className="text-3xl sm:text-4xl">🚧</span>
            <h3 className="text-base sm:text-lg font-bold text-foreground">Coming Soon</h3>
            <p className="text-xs text-muted-foreground">
              <span className="font-semibold text-foreground">{category.typeCount}</span> QR types will be available here
            </p>
          </div>
        </motion.div>
      </AnimatePresence>
    );
  }

  // ── Search Mode ───────────────────────────────────────────────────────
  if (searchQuery.trim()) {
    return (
      <AnimatePresence mode="wait">
        <motion.div
          key="type-search"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.2 }}
          className="flex flex-col gap-2 sm:gap-3"
        >
          {searchResults.length > 0 ? (
            <motion.div
              initial="hidden"
              animate="visible"
              className="flex flex-col gap-1.5 sm:gap-2"
            >
              <p className="text-[10px] sm:text-xs text-muted-foreground">
                {searchResults.length} result{searchResults.length !== 1 ? 's' : ''} across all categories
              </p>
              {searchResults.map((type, i) => (
                <SearchResultItem
                  key={type.id}
                  type={type}
                  index={i}
                  onClick={handleTypeClick}
                />
              ))}
            </motion.div>
          ) : (
            <div className="flex flex-col items-center justify-center py-10 sm:py-12 text-center">
              <span className="text-3xl sm:text-4xl">🔍</span>
              <p className="mt-2 sm:mt-3 text-sm font-medium text-foreground">
                No results found
              </p>
              <p className="mt-0.5 sm:mt-1 text-xs text-muted-foreground">
                Try a different search term
              </p>
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    );
  }

  // ── Normal Mode (Category Types) ──────────────────────────────────────
  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={`category-${category.id}`}
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: -20 }}
        transition={{ duration: 0.25, type: 'spring', stiffness: 300, damping: 30 }}
        className="flex flex-col gap-2 sm:gap-2.5"
      >
        <Button
          variant="ghost"
          size="sm"
          onClick={goBack}
          className="w-fit gap-1 sm:gap-1.5 text-muted-foreground hover:text-foreground -ml-2 h-9 text-xs sm:text-sm"
        >
          <ArrowLeft className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          All Categories
        </Button>

        <div className="flex items-center justify-between">
          <p className="text-[10px] sm:text-xs text-muted-foreground line-clamp-1">
            {category.description}
          </p>
          <Badge variant="secondary" className="shrink-0 text-[9px] sm:text-[10px] px-1.5 py-0 ml-2">
            {types.length} types
          </Badge>
        </div>

        <div className="flex flex-col gap-4">
          {groupedTypes.map((group) => (
            <div key={group.subcategory ?? '__all__'}>
              {group.subcategory && (
                <div className="flex items-center gap-2 mb-2">
                  <h4 className="text-xs sm:text-sm font-semibold text-foreground/80 uppercase tracking-wider">
                    {group.subcategory}
                  </h4>
                  <div className="flex-1 h-px bg-border" />
                  <span className="text-[10px] sm:text-xs text-muted-foreground">
                    {group.types.length} type{group.types.length !== 1 ? 's' : ''}
                  </span>
                </div>
              )}
              <motion.div
                variants={listContainerVariants}
                initial="hidden"
                animate="visible"
                className="grid grid-cols-1 gap-1.5 sm:gap-2 md:grid-cols-2 lg:grid-cols-3"
              >
                {group.types.map((type) => (
                  <TypeCard key={type.id} type={type} onClick={handleTypeClick} />
                ))}
              </motion.div>
            </div>
          ))}
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
```

---

## 15. Full Code — Wizard Shell (Relevant Sections)

```typescript
'use client';

import { useCallback, useEffect, useRef, useState, Component, type ReactNode, type ErrorInfo } from 'react';
import dynamic from 'next/dynamic';
import { motion, AnimatePresence } from 'framer-motion';
import { Shield, AlertTriangle, RotateCcw } from 'lucide-react';
import { useBulkStore, type BulkRow } from '@/lib/bulk-store';
import { Button } from '@/components/ui/button';
import { get, set, del } from 'idb-keyval';
import { toast } from 'sonner';

import BulkCategoryGrid from '@/components/qr/BulkCategoryGrid';

// ✅ Lazy-load BulkTypeList — prevents 800KB bundle on initial page load
const BulkTypeList = dynamic(() => import('@/components/qr/BulkTypeList'), {
  ssr: false,
  loading: () => (
    <div className="flex flex-col items-center justify-center py-12 gap-3">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-muted-foreground/20 border-t-emerald-500" />
      <p className="text-xs text-muted-foreground">Loading types…</p>
    </div>
  ),
});

import BulkDataEntry from '@/components/qr/BulkDataEntry';
import BulkQRPreview from '@/components/qr/BulkQRPreview';
import BulkDownloadPanel from '@/components/qr/BulkDownloadPanel';

// ... Error Boundary class omitted for brevity ...

// ─── Step Content (Category/Type routing) ────────────────────────────────────

function BulkStepContent() {
  const { step, selectedCategoryId } = useBulkStore();

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={step}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -12 }}
        transition={{ duration: 0.3, ease: 'easeOut' }}
        className={step === 'choose-type' ? '' : 'flex-1 min-h-0 overflow-hidden'}
      >
        {step === 'choose-type' && (
          <div className="mx-auto max-w-7xl px-3 sm:px-6 py-2 sm:py-5">
            {selectedCategoryId === null && (
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.2 }}
                className="mb-2 sm:mb-4 flex justify-center"
              >
                <div className="inline-flex items-center gap-1.5 sm:gap-2 rounded-full border border-border/50 bg-muted/30 px-2.5 sm:px-4 py-1 sm:py-1.5 text-[9px] sm:text-xs text-muted-foreground/70">
                  <Shield className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-emerald-500/70" />
                  <span>100% Browser-Based · Zero Data on Servers · No Tracking</span>
                </div>
              </motion.div>
            )}
            {selectedCategoryId === null ? (
              <div>
                <BulkCategoryGrid />
                <BulkSEOContent />
              </div>
            ) : (
              <BulkTypeList />
            )}
          </div>
        )}

        {step === 'bulk-data' && <BulkDataEntry />}
        {step === 'download' && <BulkQRPreview />}
      </motion.div>
    </AnimatePresence>
  );
}
```

---

## 16. Full Code — Store (Category/Type Sections)

```typescript
// From src/lib/bulk-store.ts — only the category/type-relevant sections

export type BulkStep = 'choose-type' | 'bulk-data' | 'download';

interface BulkQRState {
  // Step
  step: BulkStep;
  setStep: (step: BulkStep) => void;

  // Category
  selectedCategoryId: number | null;
  setSelectedCategory: (id: number | null) => void;

  // Type
  selectedTypeId: number | null;
  setSelectedType: (id: number | null) => void;

  // Search
  searchQuery: string;
  setSearchQuery: (query: string) => void;

  // Navigation
  goBack: () => void;
  resetAll: () => void;
}

const initialBulkState = {
  step: 'choose-type' as BulkStep,
  selectedCategoryId: null as number | null,
  selectedTypeId: null as number | null,
  searchQuery: '',
  // ... other fields
};

export const useBulkStore = create<BulkQRState>((set, get) => ({
  ...initialBulkState,

  setStep: (step) => set({ step }),

  setSelectedCategory: (id) => set({
    selectedCategoryId: id,
    selectedTypeId: null,
  }),

  setSelectedType: (id) => {
    if (id === null) {
      set({
        selectedTypeId: null,
        selectedCategoryId: null,
        rows: [],
        selectedRowIds: new Set<string>(),
      });
      return;
    }
    const typeData = getTypeById(id);
    const categoryId = typeData ? typeData.categoryId : null;
    set({
      selectedTypeId: id,
      selectedCategoryId: categoryId ?? get().selectedCategoryId,
      rows: id !== get().selectedTypeId ? [] : get().rows,
      selectedRowIds: new Set<string>(),
    });
  },

  setSearchQuery: (query) => set({ searchQuery: query }),

  goBack: () => {
    const { step, selectedCategoryId } = get();
    if (step === 'download') {
      set({
        step: 'choose-type',
        selectedCategoryId: null,
        selectedTypeId: null,
        rows: [],
        searchQuery: '',
        selectedRowIds: new Set<string>(),
        isGenerating: false,
        generatedCount: 0,
        generationProgress: 0,
        generationCancelled: false,
        isPaused: false,
        undoStack: [],
        redoStack: [],
      });
    } else if (step === 'bulk-data') {
      set({
        step: 'choose-type',
        selectedCategoryId: null,
        selectedTypeId: null,
        rows: [],
        searchQuery: '',
        selectedRowIds: new Set<string>(),
      });
    } else if (step === 'choose-type' && selectedCategoryId !== null) {
      set({ selectedCategoryId: null, selectedTypeId: null });
    }
  },

  resetAll: () => set(initialBulkState),
}));
```

---

## 17. Add a New Category — Step by Step

To add a new category (e.g., "Sports QR"):

### Step 1: Add to `CATEGORIES` array in `qr-categories.ts`

```typescript
// Find the last ID (currently 39) and increment
{ id: 40, name: 'Sports QR', icon: '⚽', description: 'Football, Cricket, NBA, FIFA, Olympics, Stadium', typeCount: 0, color: 'green', active: false },
```

> Set `active: false` until types are added. Set `typeCount: 0` until types exist.

### Step 2: Add QR types in `qr-types.ts`

Add type objects to the `_QR_TYPES` array inside `getQRTypes()`:

```typescript
{
  id: 1500,  // Next available ID
  name: 'Football Match Ticket',
  description: 'QR code for football match entry',
  icon: '⚽',
  categoryId: 40,  // Points to the new category
  formFields: [
    { name: 'match', label: 'Match', type: 'text', placeholder: 'Real Madrid vs Barcelona', required: true },
    { name: 'date', label: 'Date', type: 'date', required: true },
    { name: 'seat', label: 'Seat', type: 'text', placeholder: 'A-12' },
  ],
  encodeData: (d) => `SPORT:TICKET;MATCH:${d.match};DATE:${d.date};SEAT:${d.seat};`,
  popular: false,
  filenamePrefix: 'football-ticket',
  subcategory: 'Tickets',
},
```

### Step 3: Update `typeCount` in `CATEGORIES`

```typescript
{ id: 40, name: 'Sports QR', icon: '⚽', ..., typeCount: 5, active: true },
```

### Step 4: Optionally add to `POPULAR_TYPE_IDS`

```typescript
export const POPULAR_TYPE_IDS = [1, 2, 3, 5, 16, 33, 49, 50, 83, 203, 1500];
```

And add the full type object to `POPULAR_TYPES` array.

### Step 5: No other changes needed!

- `BulkCategoryGrid` automatically reads from `CATEGORIES`
- `BulkTypeList` automatically filters by `categoryId`
- Search automatically includes the new types
- Store has no hardcoded category IDs

---

## 18. Add a New QR Type — Step by Step

To add a new type to an existing category (e.g., "Telegram" to Communication):

### Step 1: Add type object in `qr-types.ts` inside `getQRTypes()`

```typescript
{
  id: 1470,  // Next available ID after 1469
  name: 'Telegram',
  description: 'Start a Telegram chat or group',
  icon: '✈️',
  categoryId: 1,  // Communication category
  formFields: [
    { name: 'username', label: 'Telegram Username', type: 'text', placeholder: '@username', required: true },
  ],
  encodeData: (d) => 'https://t.me/' + d.username?.replace('@', ''),
  popular: true,  // Show in popular pills
  filenamePrefix: 'telegram',
  subcategory: 'Messaging',
},
```

### Step 2: Update `typeCount` in `CATEGORIES` (qr-categories.ts)

```typescript
// Communication: typeCount: 24 → 25
{ id: 1, name: 'Communication', ..., typeCount: 25, ... },
```

### Step 3: If `popular: true`, update `POPULAR_TYPE_IDS` and `POPULAR_TYPES`

```typescript
export const POPULAR_TYPE_IDS = [1, 2, 3, 5, 16, 33, 49, 50, 83, 203, 1470];
```

And add the full type object to `POPULAR_TYPES` array in `qr-categories.ts`.

### Step 4: No other changes needed!

---

## 19. Design Decisions & Rationale

### Why two separate files (qr-categories vs qr-types)?

| Concern | `qr-categories.ts` | `qr-types.ts` |
|---------|---------------------|----------------|
| Size | ~5KB | ~800KB |
| Load time | <5ms | ~200ms parse |
| When loaded | Immediately on page load | Only when user clicks category or searches |
| Contains | Types, CATEGORIES, POPULAR_TYPES, helpers | Full 1469-type array, getTypeById |

Without this split, the initial page load would include 800KB of type definitions even though the user only needs 39 category cards.

### Why `getQRTypes()` instead of a static export?

A static `export const QR_TYPES = [...]` would be tree-shaken into any file that imports from `qr-types.ts`, even if it only uses `getTypeById`. The lazy getter pattern ensures the 14,000-line array is only parsed when explicitly called.

### Why `next/dynamic` for BulkTypeList?

`BulkTypeList` calls `getQRTypes()` inside `useMemo`. Even with the lazy getter, the component's module graph still references `qr-types.ts`. Using `next/dynamic` with `ssr: false` ensures:
1. The 800KB chunk is in a separate JS bundle
2. It only downloads when the user clicks a category
3. SSR doesn't waste server CPU parsing 1469 types

### Why is search shared between BulkCategoryGrid and BulkTypeList?

Both components read from the same `searchQuery` in the Zustand store. This means:
- User can start typing on the category grid → see results
- Click a category → still see the same search results (now in BulkTypeList)
- Clear search → see the category's types
- No state duplication, no sync issues

### Why 250ms debounce?

- `< 200ms`: Too aggressive, still causes jank on slow devices with 1469 types
- `> 400ms`: Feels sluggish, user notices the lag
- `250ms`: Sweet spot — fast enough to feel instant, slow enough to avoid layout thrashing

### Why `AnimatePresence mode="wait"`?

The `mode="wait"` ensures the exiting animation completes before the entering animation starts. Without it, both the old and new content render simultaneously, causing layout jumps. This is especially important when switching between search results and category grid.

### Why auto-sync `selectedCategoryId` in `setSelectedType`?

When a user clicks a popular type pill (e.g., "WhatsApp" from categoryId=1), they skip the `setSelectedCategory` step. The store's `setSelectedType` auto-detects the type's `categoryId` and sets it, ensuring `selectedCategoryId` is always consistent with `selectedTypeId`. This prevents bugs where the wizard shell renders the wrong sub-view.

### Why subcategory grouping in BulkTypeList?

Categories like "Food & Restaurant QR" (162 types) would be overwhelming as a flat list. Subcategory grouping (`subcategory` field on QRType) creates visual sections with headers and dividers, making large lists scannable. Types without a `subcategory` are grouped under `__all__` (no header).

---

*End of Bulk QR Category/Type Selection System Architecture*
