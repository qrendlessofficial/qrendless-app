# Business Card QR Studio — A-to-Z Code Architecture

> **Complete reference** for the Smart Digital Business Card & Bio-Link QR Studio feature.  
> Every file, function, constant, data flow, algorithm, and integration point documented.  
> Last updated: 2025-06-26 | Component: 1,253 lines | Store: 81 lines | Route: 37 lines

---

## Table of Contents

1. [Feature Overview](#1-feature-overview)
2. [File Map (Complete)](#2-file-map-complete)
3. [Data Model — BCardData](#3-data-model--bcarddata)
4. [State Store — bcard-store.ts](#4-state-store--bcard-storets)
5. [Component — BCardLandingPage.tsx](#5-component--bcardlandingpagetsx)
6. [Constants Reference](#6-constants-reference)
7. [Functions Reference](#7-functions-reference)
8. [HTML Template Engine](#8-html-template-engine)
9. [vCard Generator (RFC 2426)](#9-vcard-generator-rfc-2426)
10. [QR Code Pipeline](#10-qr-code-pipeline)
11. [Security Controls](#11-security-controls)
12. [Contrast Validation (WCAG 2.1)](#12-contrast-validation-wcag-21)
13. [UI Layout — Section-by-Section](#13-ui-layout--section-by-section)
14. [Routing & SEO Integration](#14-routing--seo-integration)
15. [Persistence & Auto-Save](#15-persistence--auto-save)
16. [Dependencies & Imports](#16-dependencies--imports)
17. [Data Flow Diagrams](#17-data-flow-diagrams)
18. [Capacity & Limits](#18-capacity--limits)
19. [Integration Points](#19-integration-points)
20. [Known Gaps & Future Work](#20-known-gaps--future-work)

---

## 1. Feature Overview

| Aspect | Value |
|---|---|
| **Name** | Smart Digital Business Card & Bio-Link QR Studio |
| **Mode** | `bcard` |
| **Route** | `/qr-business-card/` |
| **Canonical URL** | `https://qrendless.pro/qr-business-card` |
| **Component** | `BCardLandingPage.tsx` (1,253 lines) |
| **Store** | `bcard-store.ts` (81 lines) |
| **Route Page** | `qr-business-card/page.tsx` (37 lines) |
| **QR Library** | `qrcode-generator` (lightweight, not the main `qrcode` lib) |
| **Core Idea** | Encode an entire HTML digital business card as a `data:text/html;charset=utf-8;base64,...` URI into a QR code. Self-contained, works offline forever, no server needed. |
| **Export Formats** | PNG (1024px download), vCard (.vcf), Clipboard (PNG image or data URI text) |
| **Themes** | 4: Modern, Gradient, Minimal, Dark |
| **Accent Colors** | 10 presets + custom color picker |
| **Social Platforms** | 7: LinkedIn, X/Twitter, GitHub, Instagram, Facebook, YouTube, Website |
| **Max Social Links** | 5 (enforced by UI `disabled` prop) |
| **Bio Limit** | 120 characters (enforced by `<Textarea maxLength={120}>`) |

---

## 2. File Map (Complete)

All files that belong to or directly integrate with the Business Card feature:

```
src/
├── app/
│   └── qr-business-card/
│       └── page.tsx                 # SEO route page (37 lines)
│
├── components/
│   └── qr/
│       └── BCardLandingPage.tsx     # Main component (1,253 lines)
│
├── lib/
│   ├── bcard-store.ts               # Zustand store (81 lines)
│   ├── scroll-root-context.tsx      # Framer Motion viewport hook (70 lines)
│   └── animation-variants.ts        # Shared animation variants (52 lines)
│
├── components/shared/
│   ├── SectionWrapper.tsx           # Animated section wrapper (42 lines)
│   ├── RelatedToolsSection.tsx      # Cross-promotion (has bcard entry)
│   └── PremiumFooter.tsx            # Footer (has bcard in TOOLS_LIST)
│
└── app/
    └── page.tsx                     # SPA shell (lazy-loads BCardLandingPage,
                                     #  has bcard in TOOL_META, TOOL_NAV_ITEMS,
                                     #  MODE_CANONICAL, MODE_PATH, TOOL_SEO)
```

### 2.1 Lines of Code

| File | Lines | Role |
|---|---|---|
| `BCardLandingPage.tsx` | 1,253 | Main component — all UI + logic |
| `bcard-store.ts` | 81 | State management |
| `qr-business-card/page.tsx` | 37 | SEO route page |
| **Total (feature-specific)** | **1,371** | |

---

## 3. Data Model — BCardData

```ts
interface SocialLink {
  platform: string;   // e.g. 'linkedin', 'twitter', 'github', etc.
  url: string;        // e.g. 'https://linkedin.com/in/janedoe'
}

interface BCardData {
  fullName: string;           // e.g. 'Jane Doe'
  jobTitle: string;           // e.g. 'Product Designer'
  company: string;            // e.g. 'Acme Inc.'
  phone: string;              // e.g. '+1 555-123-4567'
  email: string;              // e.g. 'jane@acme.com'
  website: string;            // e.g. 'https://janedoe.com'
  bio: string;                // Max 120 chars. e.g. 'Designing products that people love...'
  photoUrl: string;           // Direct image URL. e.g. 'https://example.com/photo.jpg'
  socialLinks: SocialLink[];  // Max 5 entries
  theme: 'modern' | 'gradient' | 'minimal' | 'dark';
  accentColor: string;        // Hex color. Default '#2224d4'
}
```

### 3.1 Default Values

```ts
const defaultCard: BCardData = {
  fullName: '',
  jobTitle: '',
  company: '',
  phone: '',
  email: '',
  website: '',
  bio: '',
  photoUrl: '',
  socialLinks: [{ platform: 'linkedin', url: '' }],
  theme: 'modern',
  accentColor: '#2224d4',
};
```

### 3.2 Field Usage Map

| Field | Used In | HTML Card | vCard | QR Data URI |
|---|---|---|---|---|
| `fullName` | Form input, preview, QR | ✅ (escaped) | ✅ FN + N | ✅ via HTML |
| `jobTitle` | Form input, preview | ✅ (escaped) | ✅ TITLE | ✅ via HTML |
| `company` | Form input, preview | ✅ (escaped) | ✅ ORG | ✅ via HTML |
| `phone` | Form input, preview | ✅ (tel: link) | ✅ TEL;TYPE=CELL | ✅ via HTML |
| `email` | Form input, preview | ✅ (mailto: link) | ✅ EMAIL;TYPE=INTERNET | ✅ via HTML |
| `website` | Form input, preview | ✅ (hyperlink) | ✅ URL | ✅ via HTML |
| `bio` | Form input (maxLength 120) | ✅ (escaped) | ✅ NOTE | ✅ via HTML |
| `photoUrl` | Form input | ✅ (<img src>) | ✅ PHOTO;VALUE=URI | ✅ via HTML |
| `socialLinks` | Form (max 5) | ✅ (icon links) | ✅ X-SOCIALPROFILE | ✅ via HTML |
| `theme` | Theme selector | ✅ (switch template) | ❌ | ✅ via HTML |
| `accentColor` | Color picker | ✅ (CSS variable) | ❌ | ✅ via HTML |

---

## 4. State Store — bcard-store.ts

### 4.1 Store Interface

```ts
interface BCardState {
  cardData: BCardData;
  setCardData: (data: Partial<BCardData>) => void;     // Shallow merge
  addSocialLink: () => void;                             // Adds { platform: 'website', url: '' }
  removeSocialLink: (index: number) => void;             // Removes by index
  updateSocialLink: (index: number, link: Partial<SocialLink>) => void;  // Partial merge by index
  resetCard: () => void;                                 // Resets to defaultCard
}
```

### 4.2 Store Actions

| Action | Implementation | Notes |
|---|---|---|
| `setCardData(data)` | `set(state => ({ cardData: { ...state.cardData, ...data } }))` | Shallow merge — cannot update nested `socialLinks[i]` directly |
| `addSocialLink()` | Appends `{ platform: 'website', url: '' }` to `socialLinks` | UI limits to max 5 |
| `removeSocialLink(idx)` | Filters out `socialLinks[idx]` | UI disables remove when `length <= 1` |
| `updateSocialLink(idx, link)` | Maps `socialLinks`, merges at `idx` | Partial merge — can update just `platform` or `url` |
| `resetCard()` | `set({ cardData: defaultCard })` | Full reset to empty form |

### 4.3 Auto-Save

```ts
createAutoSave(useBCardStore, 'qrendless-autosave-bcard');
```

- **Key**: `qrendless-autosave-bcard`
- **Storage**: IndexedDB (primary) + localStorage (fallback)
- **Debounce**: 500ms
- **Max size**: 4MB
- **No excluded fields** — all `BCardData` fields are serializable

---

## 5. Component — BCardLandingPage.tsx

### 5.1 Component Structure (Top-Level)

```
BCardLandingPage()
├── JsonLdSchemas()                          # FAQPage structured data
├── SectionWrapper: Hero Section             # Badge + h1 + description + 2 CTA buttons
├── SectionWrapper: Main Content
│   └── Tabs (3 tabs)
│       ├── "Card Details" (form)            # 4 cards: Personal, Contact, Social, Theme
│       ├── "Live Preview" (preview)         # iframe + Quick Edit
│       └── "QR Code" (qr)                   # Canvas QR + download/copy + inline preview
├── SectionWrapper: How It Works             # 3-step cards
├── SectionWrapper: Features Grid            # 6 feature cards
├── SectionWrapper: FAQ                      # 8 Accordion items
├── <RelatedToolsSection currentMode="bcard" />
└── <PremiumFooter />
```

### 5.2 Local State

```ts
const [qrGenerated, setQrGenerated] = useState(false);     // Has QR been drawn on canvas?
const [copySuccess, setCopySuccess] = useState(false);      // Clipboard copy feedback (2s timeout)
const [activeTab, setActiveTab] = useState<string>('form');  // Which tab is active
```

### 5.3 Refs

```ts
const qrCanvasRef = useRef<HTMLCanvasElement>(null);         // 256px display canvas
const qrDownloadCanvasRef = useRef<HTMLCanvasElement>(null); // 1024px hidden download canvas
```

### 5.4 Derived Values (useMemo)

```ts
const htmlContent = useMemo(() => generateCompactHTML(cardData), [cardData]);
// → Full HTML string for the digital business card

const dataUri = useMemo(() => {
  const base64 = btoa(unescape(encodeURIComponent(htmlContent)));
  return DATA_URI_PREFIX + base64;  // 'data:text/html;charset=utf-8;base64,...'
}, [htmlContent]);

const dataUriSize = dataUri.length;           // Total bytes of data URI
const dataTooLarge = dataUriSize > QR_MAX_BYTES || !dataUri;  // Boolean: exceeds capacity?
```

### 5.5 Callbacks

```ts
const generateQR = useCallback(() => {
  // Draws QR on 256px display canvas + 1024px download canvas
  // Uses qrcode-generator library, ECC level M, margin 2/4
}, [dataUri, dataTooLarge]);

const downloadQR = useCallback(() => {
  // Gets 1024px canvas → toDataURL('image/png') → trigger download
  // Filename: bcard-{fullName}.png
}, [cardData.fullName]);

const copyQR = useCallback(async () => {
  // 1. Try: canvas.toBlob() → navigator.clipboard.write([ClipboardItem])
  // 2. Fallback: navigator.clipboard.writeText(dataUri)
  // Sets copySuccess=true for 2 seconds
}, [dataUri]);
```

### 5.6 Effects

```ts
// Auto-generate QR when data changes (debounced 500ms)
useEffect(() => {
  const timer = setTimeout(() => {
    if (!dataTooLarge && dataUri) generateQR();
    else setQrGenerated(false);
  }, 500);
  return () => clearTimeout(timer);
}, [dataUri, dataTooLarge, generateQR]);
```

---

## 6. Constants Reference

### 6.1 QR Constants

| Name | Value | Purpose |
|---|---|---|
| `QR_MAX_BYTES` | `2953` | Maximum data URI size for QR version 40, ECC level M |
| `DATA_URI_PREFIX` | `'data:text/html;charset=utf-8;base64,'` | Prefix for the data URI encoding |

### 6.2 THEMES (4)

```ts
const THEMES = [
  { id: 'modern',   label: 'Modern',   desc: 'Clean white with accent header' },
  { id: 'gradient', label: 'Gradient', desc: 'Gradient bg, white text' },
  { id: 'minimal',  label: 'Minimal',  desc: 'Black on white, thin accent line' },
  { id: 'dark',     label: 'Dark',     desc: 'Dark bg, light text, accent pops' },
];
```

### 6.3 ACCENT_COLORS (10)

```ts
const ACCENT_COLORS = [
  '#2224d4',  // Primary Indigo (FIRST = default)
  '#6366f1',  // Indigo 500
  '#3b82f6',  // Blue 500
  '#8b5cf6',  // Violet 500
  '#ec4899',  // Pink 500
  '#f59e0b',  // Amber 500
  '#ef4444',  // Red 500
  '#06b6d4',  // Cyan 500
  '#f97316',  // Orange 500
  '#84cc16',  // Lime 500
];
```

### 6.4 PLATFORMS (7)

| Value | Label | Icon Component |
|---|---|---|
| `'linkedin'` | LinkedIn | `Linkedin` |
| `'twitter'` | X / Twitter | `Twitter` |
| `'github'` | GitHub | `Github` |
| `'instagram'` | Instagram | `Instagram` |
| `'facebook'` | Facebook | `Facebook` |
| `'youtube'` | YouTube | `Youtube` |
| `'website'` | Website | `Globe` |

### 6.5 CARD_ICONS (10 Unicode emoji)

| Key | Emoji | Bytes | Replaces SVG (~bytes saved) |
|---|---|---|---|
| `phone` | 📞 | ~4 | ~150 |
| `email` | ✉️ | ~4 | ~120 |
| `web` | 🌐 | ~4 | ~180 |
| `linkedin` | 💼 | ~4 | ~160 |
| `twitter` | 🐦 | ~4 | ~140 |
| `github` | 💻 | ~4 | ~130 |
| `instagram` | 📷 | ~4 | ~150 |
| `facebook` | 📘 | ~4 | ~130 |
| `youtube` | ▶️ | ~4 | ~110 |
| `website` | 🔗 | ~4 | ~120 |

**Total saved vs SVG icons: ~2,400 bytes** — critical for staying within the 2,953-byte QR limit.

---

## 7. Functions Reference

### 7.1 escapeHtml(s: string): string

**Location**: Line 182  
**Purpose**: HTML-entity-escape user input for safe insertion into HTML content and attributes.  
**Algorithm**: Sequential `.replace()` chain — each character replaced exactly once.

| Input char | Replacement | Reason |
|---|---|---|
| `&` | `&amp;` | Prevents double-decoding of existing entities |
| `<` | `&lt;` | Prevents tag injection |
| `>` | `&gt;` | Prevents tag closure |
| `"` | `&quot;` | Prevents attribute breakout |
| `'` | `&#39;` | Prevents single-quote attribute breakout (XSS vector) |

**Key invariant**: Applied **exactly once** per field. Raw values are stored in the store; escaping happens at render time in `generateCompactHTML()`.

### 7.2 sanitizeUrl(url: string): string

**Location**: Line 187  
**Purpose**: Block dangerous URL schemes to prevent XSS when URLs are inserted into `href` attributes.

```
sanitizeUrl(url):
  1. trimmed = url.trim().toLowerCase()
  2. IF trimmed starts with 'javascript:' → return '#'
  3. IF trimmed starts with 'data:' → return '#'
  4. ELSE → return escapeHtml(url)
```

**Blocked schemes**: `javascript:`, `data:`  
**Note**: Does NOT block `vbscript:` or `file:` (potential gap — see §20).  
**Applies `escapeHtml`** to safe URLs to prevent attribute injection.

### 7.3 luminance(hex: string): number

**Location**: Line 194  
**Purpose**: Calculate WCAG 2.1 relative luminance of a hex color.  
**Algorithm**:
```
For each R, G, B channel:
  v = parseInt(hex.slice(i, i+2), 16) / 255
  linear = v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ^ 2.4
L = 0.2126 * R + 0.7152 * G + 0.0722 * B
```

### 7.4 contrastRatio(hex1: string, hex2: string): number

**Location**: Line 203  
**Purpose**: WCAG 2.1 contrast ratio between two colors.  
**Formula**: `(max(L1, L2) + 0.05) / (min(L1, L2) + 0.05)`

### 7.5 hasLowContrast(theme, accentColor): boolean

**Location**: Line 212  
**Purpose**: Detect if accent color produces unreadable text on a given theme background.  
**Logic**:

| Theme | Check | Threshold |
|---|---|---|
| `dark` | `contrastRatio(accentColor, '#151730') < 3` | 3:1 (WCAG AA large text) |
| `modern` | `contrastRatio(accentColor, '#ffffff') < 3` | 3:1 (white text on accent bg) |
| `gradient` | No check (always white on gradient) | N/A |
| `minimal` | No check (accent is border, text is #111/#666) | N/A |

**Returns `false`** if accentColor is not a valid 6-char hex (`/^#[0-9a-fA-F]{6}$/`).

### 7.6 generateCompactHTML(data: BCardData): string

**Location**: Line 225  
**Purpose**: Generate a complete, self-contained HTML page for the digital business card.  
**This is the core function** — its output is what gets encoded into the QR code.

**Algorithm**:
```
1. Destructure all fields from data
2. Escape each text field EXACTLY ONCE via escapeHtml()
   - n = escapeHtml(fullName)
   - p = escapeHtml(phone)
   - e = escapeHtml(email)
   - w = escapeHtml(website)
   - b = escapeHtml(bio)
3. Build photo HTML: <img src="${sanitizeUrl(photoUrl)}" ...> (if photoUrl exists)
4. Build contact links:
   - phone → <a href="tel:${p}"> with 📞 icon
   - email → <a href="mailto:${e}"> with ✉️ icon
   - website → <a href="${sanitizeUrl(website)}" target="_blank"> with 🌐 icon
5. Build social links:
   - For each socialLink with url:
     <a href="${sanitizeUrl(url)}" target="_blank">${emoji}</a>
6. Build title line: escapeHtml(jobTitle · company)
7. Build bio HTML (if exists)
8. Switch on theme → return complete HTML string
```

**See §8 for the 4 theme templates.**

### 7.7 escapeVCard(s: string): string

**Location**: Line 93  
**Purpose**: Escape values for vCard 3.0 format per RFC 2426.  
**Order matters** — backslash must be escaped first.

| Input | Replacement | RFC 2426 § |
|---|---|---|
| `\` | `\\` | §2 — backslash escaping |
| `;` | `\;` | §2 — component delimiter |
| `,` | `\,` | §2 — list delimiter |
| `\n` | `\\n` | §2 — line fold |

### 7.8 generateVCard(data: BCardData): string

**Location**: Line 101  
**Purpose**: Generate a vCard 3.0 string from card data.  
**See §9 for full specification.**

### 7.9 downloadVCard(data: BCardData): void

**Location**: Line 129  
**Purpose**: Generate and download a .vcf file.  
**Algorithm**:
```
1. vcf = generateVCard(data)
2. blob = new Blob([vcf], { type: 'text/vcard;charset=utf-8' })
3. url = URL.createObjectURL(blob)
4. Create <a> element, set download = "{fullName}.vcf"
   - Filename sanitizes non-Unicode-chars via /[^\p{L}\p{N}-]/gu → '_'
5. Trigger click, cleanup
```

### 7.10 generateQRCanvas(text, canvas, options): boolean

**Location**: Line 280  
**Purpose**: Render a QR code onto an HTML canvas element.  
**Uses**: `qrcode-generator` library (NOT the `qrcode` library used by other tools).  
**Algorithm**:
```
1. IF !text → return false
2. Create QR: QRCode(0, ecLevel) — auto-detect version
3. qr.addData(text); qr.make()
4. Calculate cell size: floor((size - margin*2) / moduleCount)
5. Set canvas dimensions
6. Fill background, then draw dark modules as filled rectangles
7. Return true on success, false on error
```

**Options**:

| Param | Default | Display Canvas | Download Canvas |
|---|---|---|---|
| `size` | 256 | 256 | 1024 |
| `margin` | 2 | 2 | 4 |
| `ecLevel` | 'M' | 'M' | 'M' |
| `fgColor` | '#000000' | — | — |
| `bgColor` | '#ffffff' | — | — |

### 7.11 SectionHeader({ badge, title, description, badgeColor })

**Location**: Line 316  
**Purpose**: Reusable section heading with Badge + h2 + description.  
**Used by**: How It Works, Features, FAQ section headers.

### 7.12 PlatformIcon({ platform, className })

**Location**: Line 344  
**Purpose**: Render the Lucide icon for a given platform string.  
**Fallback**: `<Globe>` if platform not found in `PLATFORMS` array.

### 7.13 JsonLdSchemas()

**Location**: Line 355  
**Purpose**: Render FAQPage structured data for SEO.  
**Output**: `<script type="application/ld+json">` with 6 Question/Answer pairs.

### 7.14 ThemeMiniPreview({ theme, accentColor })

**Location**: Line 1221  
**Purpose**: Render a scaled-down preview of a theme for the theme selector.  
**Algorithm**:
```
1. Create sample BCardData with { fullName: 'Jane Doe', jobTitle: 'Designer', company: 'Acme' }
2. Generate HTML via generateCompactHTML(sampleData)
3. Render in <iframe srcDoc={html}> with scale(0.6) transform
```

---

## 8. HTML Template Engine

### 8.1 Shared HTML Structure (all themes)

```
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <style>
    * { margin:0; padding:0; box-sizing:border-box }
    body { font-family:system-ui,sans-serif; ... }
    a { transition:opacity .2s }
    a:hover { opacity:.7 }
  </style>
</head>
<body>
  [THEME-SPECIFIC CARD HTML]
</body>
</html>
```

### 8.2 Theme: Modern

```
┌─────────────────────────────┐
│  background: {accentColor}  │  ← Accent-colored header
│  ┌───────────────────────┐  │
│  │      [Photo 72px]     │  │
│  │     {Full Name}       │  │  ← White text, 18px, bold
│  │   {Title · Company}   │  │  ← White text, 13px, 90% opacity
│  └───────────────────────┘  │
│  background: #fff           │  ← White body
│  ┌───────────────────────┐  │
│  │  📞 {phone}           │  │  ← Inherit color, 13px
│  │  ✉️ {email}           │  │
│  │  🌐 {website}         │  │
│  │  {bio}                │  │  ← 12px, 70% opacity
│  │  💼 🐦 💻 📷 📘 ▶️ 🔗 │  │  ← Social icons row
│  └───────────────────────┘  │
└─────────────────────────────┘
Card: border-radius:12px, box-shadow, max-width:320px
Body background: #f8f9ff (light indigo)
```

### 8.3 Theme: Gradient

```
┌─────────────────────────────┐
│  bg: linear-gradient(       │  ← 135deg, accentColor → #4338ca
│    135deg, {ac}, #4338ca)   │
│  ┌───────────────────────┐  │
│  │      [Photo 72px]     │  │
│  │     {Full Name}       │  │  ← White, 18px, bold
│  │   {Title · Company}   │  │  ← White, 13px, 85% opacity
│  │  {bio}                │  │  ← White, 12px, 70% opacity
│  │  ─────────────────    │  │  ← border-top: 1px solid rgba(255,255,255,.2)
│  │  📞 ✉️ 🌐             │  │  ← Contact links
│  │  💼 🐦 💻 ...         │  │  ← Social icons
│  └───────────────────────┘  │
└─────────────────────────────┘
Card: border-radius:12px, color:#fff, padding:24px, max-width:320px
```

### 8.4 Theme: Minimal (smallest HTML — best for QR capacity)

```
┌─────────────────────────────┐
│  border-top: 3px solid {ac} │  ← Accent top border only
│  ┌───────────────────────┐  │
│  │      [Photo 72px]     │  │
│  │     {Full Name}       │  │  ← #111, 18px, bold
│  │   {Title · Company}   │  │  ← #666, 13px
│  │  {bio}                │  │  ← 12px, 70% opacity
│  │  📞 ✉️ 🌐             │  │
│  │  💼 🐦 💻 ...         │  │
│  └───────────────────────┘  │
└─────────────────────────────┘
No box-shadow, no border-radius, no background color
Body background: #fff
```

### 8.5 Theme: Dark

```
┌─────────────────────────────┐
│  body background: #0d0f22   │  ← Deep navy
│  card background: #151730   │  ← Slightly lighter
│  ┌───────────────────────┐  │
│  │      [Photo 72px]     │  │
│  │     {Full Name}       │  │  ← color:{accentColor}, 18px, bold ⚠️
│  │   {Title · Company}   │  │  ← #e0e0e0, 13px, 75% opacity
│  │  {bio}                │  │  ← 12px, 70% opacity
│  │  ─────────────────    │  │  ← border-top: 1px solid rgba(255,255,255,.1)
│  │  📞 ✉️ 🌐             │  │  ← color:inherit (#e0e0e0)
│  │  💼 🐦 💻 ...         │  │
│  └───────────────────────┘  │
└─────────────────────────────┘
⚠️ Name color = accentColor → low contrast warning if ratio < 3:1 vs #151730
```

### 8.6 HTML Size Comparison (approximate)

| Theme | Base HTML | Per-field overhead | Full card estimate |
|---|---|---|---|
| Minimal | ~380 bytes | ~30-60 bytes/field | ~600-900 bytes |
| Modern | ~500 bytes | ~30-60 bytes/field | ~750-1,100 bytes |
| Gradient | ~520 bytes | ~30-60 bytes/field | ~770-1,120 bytes |
| Dark | ~530 bytes | ~30-60 bytes/field | ~780-1,130 bytes |

After base64 encoding: size increases by ~33%. So a 900-byte HTML → ~1,200-byte data URI.

---

## 9. vCard Generator (RFC 2426)

### 9.1 Output Format

```
BEGIN:VCARD
VERSION:3.0
FN:{escapeVCard(fullName || 'Unknown')}
N:{escapeVCard(lastName)};{escapeVCard(firstName)};;;
TITLE:{escapeVCard(jobTitle)}
ORG:{escapeVCard(company)}
TEL;TYPE=CELL:{escapeVCard(phone)}
EMAIL;TYPE=INTERNET:{escapeVCard(email)}
URL:{escapeVCard(website)}
NOTE:{escapeVCard(bio)}
PHOTO;VALUE=URI:{escapeVCard(photoUrl)}
X-SOCIALPROFILE;TYPE={PLATFORM}:{escapeVCard(url)}
END:VCARD
```

### 9.2 Field Rules

| Field | vCard Property | Required? | Conditional? |
|---|---|---|---|
| `fullName` | `FN:` + `N:` | **Yes** — `FN` always emitted (RFC §3.1.1). Uses `'Unknown'` if empty. | `N:` only emitted if fullName is non-empty |
| `jobTitle` | `TITLE:` | No | Only if non-empty |
| `company` | `ORG:` | No | Only if non-empty |
| `phone` | `TEL;TYPE=CELL:` | No | Only if non-empty |
| `email` | `EMAIL;TYPE=INTERNET:` | No | Only if non-empty |
| `website` | `URL:` | No | Only if non-empty |
| `bio` | `NOTE:` | No | Only if non-empty |
| `photoUrl` | `PHOTO;VALUE=URI:` | No | Only if non-empty |
| `socialLinks[i]` | `X-SOCIALPROFILE;TYPE={platform}:` | No | Only if `url` is non-empty |

### 9.3 Name Splitting (N: property)

```
Input: "Jane Marie Doe"
parts = ["Jane", "Marie", "Doe"]
firstName = "Jane"
lastName = "Marie Doe"
N: Doe Marie;Jane;;;

Input: "Madonna"
parts = ["Madonna"]
firstName = "Madonna"
lastName = ""
N: ;Madonna;;;
```

### 9.4 Filename

```ts
a.download = `${(data.fullName || 'contact').replace(/[^\p{L}\p{N}-]/gu, '_')}.vcf`;
// "Jane Doe" → "Jane_Doe.vcf"
// "José García" → "José_García.vcf"
// "" → "contact.vcf"
```

---

## 10. QR Code Pipeline

### 10.1 End-to-End Flow

```
User types in form
       │
       ▼
setCardData({ field: value })     ← Zustand store update
       │
       ▼
generateCompactHTML(cardData)     ← useMemo, recompute on cardData change
       │                          ← Escapes all fields ONCE
       │                          ← Builds theme-specific HTML
       ▼
btoa(unescape(encodeURIComponent(html)))  ← Base64 encode (handles Unicode)
       │
       ▼
DATA_URI_PREFIX + base64          ← 'data:text/html;charset=utf-8;base64,...'
       │
       ▼
dataUriSize = dataUri.length      ← Byte count
dataTooLarge = dataUriSize > 2953 ← Capacity check
       │
       ▼
useEffect (debounced 500ms)       ← Auto-generate QR when dataUri changes
       │
       ▼
generateQRCanvas(dataUri, canvas) ← qrcode-generator library
       │                          ← Auto version detection
       │                          ← ECC level M
       │                          ← Renders on TWO canvases:
       │                            • 256px display (qrCanvasRef)
       │                            • 1024px download (qrDownloadCanvasRef)
       ▼
Canvas shows QR code              ← Black modules on white background
```

### 10.2 QR Library Choice

| Aspect | Business Card | Other Tools |
|---|---|---|
| **Library** | `qrcode-generator` | `qrcode` (node-qrcode) |
| **Why** | Lighter weight, synchronous API, canvas-only | Full-featured, async, PNG/SVG/PDF export |
| **Import** | `import * as QRCode from 'qrcode-generator'` | `import QRCodeLib from 'qrcode'` |
| **API** | `QRCode(0, 'M')` → `addData()` → `make()` → `isDark(row, col)` | `QRCodeLib.toDataURL()` / `toString()` |

---

## 11. Security Controls

### 11.1 Input Sanitization

| Function | Protects Against | Applied To |
|---|---|---|
| `escapeHtml()` | XSS via HTML injection | All text fields in `generateCompactHTML()` |
| `sanitizeUrl()` | `javascript:` and `data:` protocol XSS | `photoUrl`, `website`, all `socialLinks[].url` |

### 11.2 Escape Order (prevents double-escaping)

```
Store (raw values)
  → escapeHtml() called ONCE in generateCompactHTML()
  → Result inserted into HTML template
  → Never escaped again
```

### 11.3 URL Scheme Blocking

```ts
sanitizeUrl(url):
  'javascript:alert(1)' → '#'     // Blocked
  'data:text/html,...'   → '#'     // Blocked
  'https://example.com'  → 'https&#x3A;&#x2F;&#x2F;example.com'  // Passed through escapeHtml
```

**Note**: `escapeHtml` on URLs encodes `:` as-is (not an HTML special char), so `https://` remains valid in `href` attributes.

### 11.4 iframe Sandboxing

Both preview iframes use `sandbox="allow-same-origin"`:
```html
<iframe srcDoc={htmlContent} sandbox="allow-same-origin" />
```

This prevents:
- Script execution (`allow-scripts` NOT set)
- Form submission (`allow-forms` NOT set)
- Top-level navigation (`allow-top-navigation` NOT set)
- Popups (`allow-popups` NOT set)

---

## 12. Contrast Validation (WCAG 2.1)

### 12.1 When Warnings Appear

| Theme + Accent | Warning? | Example |
|---|---|---|
| Dark + `#000000` | ✅ **Yes** — ratio 0.77:1 vs #151730 | "Accent color is too dark..." |
| Dark + `#2224d4` | ❌ No — ratio 5.4:1 | — |
| Dark + `#ef4444` | ❌ No — ratio 4.2:1 | — |
| Modern + `#f59e0b` | ✅ **Yes** — ratio 1.86:1 vs #ffffff | "Accent color is too dark..." |
| Modern + `#2224d4` | ❌ No — ratio 4.6:1 | — |
| Gradient + any | ❌ No — no check | — |
| Minimal + any | ❌ No — no check | — |

### 12.2 Warning UI

```html
<div class="bg-destructive/10 border border-destructive/30">
  <AlertTriangle />
  <p>Accent color is too dark for this theme. The card text may be
     unreadable. Please choose a lighter color.</p>
</div>
```

**Style**: Destructive red (not amber/warning) — signals a real usability problem.

---

## 13. UI Layout — Section-by-Section

### 13.1 Hero Section (lines 522–551)

```
┌─────────────────────────────────────────────────┐
│  🪧 Smart Digital Business Card                 │  ← Badge (primary bg)
│                                                  │
│  Business Card & Bio-Link                       │
│  QR Studio                                      │  ← h1, "QR Studio" in primary
│                                                  │
│  Create a* stunning digital business card,     │  ← Description
│  encode it into a QR code, and share it          │
│  instantly. When scanned, your card opens        │
│  beautifully in any mobile browser — no app      │
│  needed.                                         │
│                                                  │
│  [👤 Start Building]  [👁 Live Preview]          │  ← CTA buttons
└─────────────────────────────────────────────────┘
```

### 13.2 Tabs (lines 555–1037)

**Tab Bar**: `Card Details` | `Live Preview` | `QR Code`

#### Tab 1: Card Details (lines 572–847)

**4 Cards**:

1. **Personal Information** (User icon)
   - Full Name (Input, placeholder "Jane Doe")
   - Job Title (Input, placeholder "Product Designer")
   - Company (Input, placeholder "Acme Inc.")
   - Photo URL (Camera icon, Input, placeholder "https://example.com/photo.jpg (direct image URL)")
   - Layout: `grid-cols-1 sm:grid-cols-2`

2. **Contact Information** (Phone icon)
   - Phone (Input, placeholder "+1 555-123-4567")
   - Email (Input type="email", placeholder "jane@acme.com")
   - Website (Input, placeholder "https://janedoe.com") — full width
   - Bio / Tagline (Textarea, maxLength=120, char counter "{length}/120 chars — keep it short to fit in QR")
   - Layout: `grid-cols-1 sm:grid-cols-2`

3. **Social Links** (Link2 icon)
   - Header + [Add] button (disabled when >= 5 links)
   - "Max 5 links to keep QR scannable" hint
   - Each link row:
     - Platform (Select dropdown, 7 options with icons)
     - URL (Input, placeholder "https://...")
     - [Trash2] remove button (disabled when <= 1 link)
   - Default: 1 link (LinkedIn)

4. **Theme & Colors** (Palette icon)
   - Theme selector: 2×2 grid (sm: 4-column)
     - Each: mini preview iframe + label + description + CheckCircle2 if selected
   - Accent color: 10 preset circles + custom color picker (`<Input type="color">`) + hex display
   - Contrast warning (destructive style) if `hasLowContrast()` returns true

   **Action buttons**: [Preview Card] [Generate QR (disabled if too large)] [Reset]

#### Tab 2: Live Preview (lines 850–904)

- **Live Preview** card:
  - Theme badge (e.g. "modern theme")
  - iframe (srcDoc=htmlContent, 400px height, pointerEvents:none, sandbox)
  - [Generate QR Code] button (disabled if too large)

- **Quick Edit** card:
  - Name + Title inline inputs (for quick changes without going back to form)

#### Tab 3: QR Code (lines 907–1036)

- **QR Display** card:
  - Data-too-large warning (destructive red) if `dataTooLarge`
    - Shows exact byte count: "Your card HTML is X bytes (max 2,953)"
    - Suggestions: shorten bio, remove links, use Minimal theme
  - 256px QR canvas (white bg, pixelated rendering)
  - Loading overlay: "Generating QR..." (if not yet generated)
  - Empty overlay: QrCode icon (if too large)
  - Hidden 1024px download canvas
  - Size info badges:
    - "{bytes} / 2,953 bytes"
    - "{percent}% capacity"
    - "⚠ Near limit" (amber) if > 80% capacity
  - Action buttons:
    - [Download PNG] (disabled if !qrGenerated) — primary style
    - [Download vCard (.vcf)] — outline style, always enabled
    - [Copy to Clipboard] (disabled if !qrGenerated) — outline, shows "Copied!" for 2s
    - [Edit Card] — ghost style, switches to form tab

- **Card Preview** card (below QR):
  - Smaller iframe preview (320px height)

### 13.3 How It Works (lines 1041–1091)

3-step grid (`grid-cols-1 sm:grid-cols-3`):

| Step | Icon | Title | Description |
|---|---|---|---|
| 1 | User | Fill Your Details | Enter name, title, contacts, bio, social links. Pick theme and accent. |
| 2 | Eye | Preview Live | See your digital business card rendered in real-time. Switch themes instantly. |
| 3 | Share2 | Share via QR | Download QR or copy it. Anyone who scans sees your card in their browser. |

### 13.4 Features Grid (lines 1094–1127)

6 cards (`grid-cols-1 sm:grid-cols-2 lg:grid-cols-3`):

| Feature | Icon | Description |
|---|---|---|
| No App Needed | Smartphone | Scanned QR opens in any mobile browser. Zero friction. |
| 4 Beautiful Themes | Palette | Modern, Gradient, Minimal, Dark — each with 10 accent colors. |
| Instant Updates | Zap | Edit and see changes live in real-time preview. |
| 100% Private | Shield | All data stays in browser. Nothing sent to any server. |
| Social Links | Layers | LinkedIn, X, GitHub, Instagram, Facebook, YouTube, and more. |
| Export Anywhere | Download | Download high-res PNG or copy QR to clipboard. |

### 13.5 FAQ Section (lines 1130–1208)

8 Accordion items:

1. What is a digital business card QR code?
2. How does the QR code contain a full business card?
3. What social media platforms are supported?
4. Why does my QR code show a "data too large" warning?
5. Can I customize the look of my digital business card?
6. Is my data stored on a server?
7. What happens when someone scans my QR code?
8. Can I update my card after creating the QR?

### 13.6 Bottom Sections (lines 1210–1216)

- `<RelatedToolsSection currentMode="bcard" />` — shows other 6 tools
- `<PremiumFooter />` — full site footer

---

## 14. Routing & SEO Integration

### 14.1 Route Page (`qr-business-card/page.tsx`)

```ts
export const metadata: Metadata = {
  title: 'Smart Digital Business Card & Bio-Link QR Studio: Create Free Digital Cards',
  description: 'Create smart, serverless digital business cards encoded directly into QR codes. Scan to open instantly. 100% free, works offline forever.',
  keywords: ['business card QR code', 'digital business card', 'bio link QR', ...],
  alternates: { canonical: 'https://qrendless.pro/qr-business-card' },
  openGraph: { title, description, url, siteName, type },
  twitter: { card: 'summary_large_image', title, description },
};

export default function BusinessCardPage() {
  return <AppPage initialMode="bcard" />;
}
```

### 14.2 SPA Shell Integration (`page.tsx`)

| Integration Point | Value |
|---|---|
| **Lazy import** | `const BCardLandingPage = dynamic(() => import('./qr/BCardLandingPage'), { ssr: false })` |
| **TOOL_META** | `bcard: { label: 'Business Card', icon: CreditCard, color: 'text-primary', ... }` |
| **TOOL_NAV_ITEMS** | Includes `'bcard'` as 7th item |
| **ToolContentRouter** | `mode === 'bcard' → <PersistentTool store={useBCardStore} autoSaveKey="qrendless-autosave-bcard" toolKey="bcard"><BCardLandingPage /></PersistentTool>` |
| **MODE_CANONICAL** | `bcard: 'https://qrendless.pro/qr-business-card'` |
| **MODE_PATH** | `bcard: '/qr-business-card'` |
| **TOOL_SEO** | `bcard: { title, description, keywords }` (full SEO config) |

### 14.3 RelatedToolsSection

```ts
// In ALL_TOOLS array:
{ mode: 'bcard', ... }  // Entry exists
// currentMode="bcard" → filters out self, shows other 6 tools
```

### 14.4 PremiumFooter

```ts
// In TOOLS_LIST:
{ icon: CreditCard, label: 'Business Card', mode: 'bcard' }
```

### 14.5 JSON-LD Structured Data

The component renders a `<script type="application/ld+json">` with a FAQPage schema containing 6 Question/Answer pairs (matching the first 6 of the 8 FAQ accordion items).

---

## 15. Persistence & Auto-Save

### 15.1 Auto-Save Flow

```
User modifies cardData
       │
       ▼
useBCardStore.setCardData({ field: value })
       │
       ▼
createAutoSave subscriber (debounced 500ms)
       │
       ▼
Envelope: { v: 1, ts: Date.now(), state: cardData }
       │
       ▼
IndexedDB.setItem('qrendless-autosave-bcard', JSON.stringify(envelope))
       │
       └── Fallback: localStorage.setItem(...)
```

### 15.2 Restore Flow

On component mount, `useAutoSaveRestore` (from `ToolPersistenceUI` wrapper in `page.tsx`):

```
1. Check URL for ?d= or ?s= share link → apply if present
2. Peek IndexedDB for 'qrendless-autosave-bcard' draft
3. If draft exists → show "Restore draft from {time}?" banner
4. On "Restore" → store.setState(savedState)
5. On "Dismiss" → arm auto-save for future changes
6. On "Start Fresh" → clearAutoSave() + resetCard()
```

### 15.3 My Designs / History Integration

The `PersistentTool` wrapper in `page.tsx` connects `useBCardStore` to the global persistence system:
- **My Designs**: Save current card state to localStorage (max 30 designs)
- **History**: Auto-record on generation (max 50 entries)
- **Share Link**: LZ-String compressed URL or server-stored short link

---

## 16. Dependencies & Imports

### 16.1 External Libraries

| Package | Import | Purpose |
|---|---|---|
| `react` | `useState, useCallback, useRef, useEffect, useMemo` | React hooks |
| `framer-motion` | `motion` | AnimatePresence, whileInView animations |
| `qrcode-generator` | `* as QRCode` | QR matrix generation + canvas rendering |
| `zustand` | (via `useBCardStore`) | State management |
| `lucide-react` | 18 icons | UI icon components |

### 16.2 shadcn/ui Components Used

| Component | Usage |
|---|---|
| `Button` | CTA, form actions, download, copy, reset |
| `Card` + `CardContent` | All form sections, preview, QR display |
| `Input` | Text, email, URL, color inputs |
| `Label` | Form field labels |
| `Select` + `SelectContent/Item/Trigger/Value` | Platform dropdown |
| `Tabs` + `TabsContent/List/Trigger` | Main 3-tab navigation |
| `Textarea` | Bio field |
| `Badge` | Status badges, section badges |
| `Accordion` + `AccordionItem/Trigger/Content` | FAQ section |

### 16.3 Shared Components Used

| Component | Import Path | Purpose |
|---|---|---|
| `SectionWrapper` | `@/components/shared/SectionWrapper` | Framer Motion animated section wrapper |
| `RelatedToolsSection` | `@/components/shared/RelatedToolsSection` | Cross-promotion to other 6 tools |
| `PremiumFooter` | `@/components/shared/PremiumFooter` | Full site footer |

### 16.4 Library Imports

| Import | Path | Purpose |
|---|---|---|
| `useBCardStore`, `BCardData` | `@/lib/bcard-store` | State store + data type |
| `useInViewViewport` | `@/lib/scroll-root-context` | Framer Motion viewport config for whileInView |
| `fadeUp`, `staggerContainer`, `staggerChild` | `@/lib/animation-variants` | Animation presets |

---

## 17. Data Flow Diagrams

### 17.1 Form → QR Pipeline

```
┌──────────┐    setCardData()    ┌──────────────┐
│  User     │ ──────────────────▶ │  bcard-store │
│  Input    │                    │  cardData    │
└──────────┘                    └──────┬───────┘
                                       │ (Zustand subscription)
                                       ▼
                               ┌───────────────────┐
                               │ generateCompactHTML│  ← useMemo
                               │ (cardData)         │
                               └──────┬────────────┘
                                      │
                                      ▼ htmlContent
                               ┌───────────────────┐
                               │  btoa(unescape(   │  ← useMemo
                               │  encodeURIComponent│
                               │  (htmlContent)))  │
                               └──────┬────────────┘
                                      │
                                      ▼ dataUri
                               ┌───────────────────┐
                               │  Capacity Check   │
                               │  size > 2953?     │
                               └──┬─────────────┬──┘
                                  │             │
                             within limit   too large
                                  │             │
                                  ▼             ▼
                           ┌──────────┐   ┌──────────────┐
                           │ QR Canvas │   │ Red warning  │
                           │ 256+1024  │   │ + no QR code │
                           └──────────┘   └──────────────┘
```

### 17.2 Download Paths

```
                    ┌─── Download PNG ──────▶ canvas.toDataURL('image/png') → <a click>
                    │
QR Canvas (1024px) ─┼─── Copy to Clipboard ─▶ canvas.toBlob() → ClipboardItem → clipboard.write()
                    │                             fallback: clipboard.writeText(dataUri)
                    │
                    └─── (display only) ─────▶ 256px canvas → visible QR
```

```
cardData ──── downloadVCard() ────▶ generateVCard() → Blob → URL.createObjectURL → <a click>
```

### 17.3 Preview Update

```
cardData ──▶ generateCompactHTML() ──▶ htmlContent ──▶ <iframe srcDoc={htmlContent}>
                                                              ↑
                                                        Live preview (tab 2)
                                                        Inline preview (tab 3)
                                                        Theme mini preview (theme selector)
```

---

## 18. Capacity & Limits

### 18.1 QR Capacity

| ECC Level | Max Data Bytes | Used By Business Card |
|---|---|---|
| L | 2,953 | ✅ Default limit (QR_MAX_BYTES = 2953) |
| M | 2,331 | Not used (would be too restrictive) |
| Q | 1,663 | Not used |
| H | 1,273 | Not used |

**Note**: The QR is generated at ECC level M, but the capacity check uses the L-level limit (2,953 bytes) as the maximum. This is generous — ECC M with 2,953 bytes of data would fail at generation time. The effective limit at ECC M is 2,331 bytes.

### 18.2 UI Limits

| Limit | Value | Enforced By |
|---|---|---|
| Max social links | 5 | `disabled={cardData.socialLinks.length >= 5}` on Add button |
| Min social links | 1 | `disabled={cardData.socialLinks.length <= 1}` on Remove button |
| Bio max length | 120 | `<Textarea maxLength={120}>` + char counter |
| Near-capacity threshold | 80% of QR_MAX_BYTES | Amber "⚠ Near limit" badge |

### 18.3 Size Badges (QR Tab)

```
[1,247 / 2,953 bytes] [42% capacity]              ← Normal
[2,500 / 2,953 bytes] [85% capacity] [⚠ Near limit]  ← > 80%
[3,150 / 2,953 bytes]                             ← Too large (red warning shown)
```

---

## 19. Integration Points

### 19.1 Upstream (BCard depends on these)

| Dependency | Type | Used For |
|---|---|---|
| `bcard-store.ts` | Store | All state management |
| `qrcode-generator` | NPM package | QR code generation |
| `framer-motion` | NPM package | Animations |
| `SectionWrapper` | Component | Animated section wrapper |
| `RelatedToolsSection` | Component | Cross-tool navigation |
| `PremiumFooter` | Component | Site footer |
| `useInViewViewport` | Hook | Framer Motion viewport |
| `animation-variants` | Lib | fadeUp, staggerContainer, staggerChild |
| shadcn/ui (8 components) | UI | Button, Card, Input, Label, Select, Tabs, Textarea, Badge, Accordion |

### 19.2 Downstream (these depend on BCard)

| Consumer | What It Uses |
|---|---|
| `page.tsx` | `useBCardStore`, `BCardLandingPage` (lazy import), `TOOL_META.bcard`, `MODE_PATH.bcard`, `TOOL_SEO.bcard` |
| `qr-business-card/page.tsx` | `<AppPage initialMode="bcard">` |
| `RelatedToolsSection.tsx` | `ALL_TOOLS` includes `{ mode: 'bcard', ... }` |
| `PremiumFooter.tsx` | `TOOLS_LIST` includes `{ label: 'Business Card', mode: 'bcard' }` |
| `route-config.ts` | **MISSING** — `bcard` is NOT in `TOOL_ROUTES` (see §20) |

---

## 20. Known Gaps & Future Work

### 20.1 route-config.ts Missing Entry

**Issue**: `TOOL_ROUTES` in `route-config.ts` does NOT include the bcard mode:
```ts
export const TOOL_ROUTES: ToolRoute[] = [
  { mode: 'single',    path: '/qr-generator',     priority: 0.9 },
  { mode: 'bulk',      path: '/bulk-qr',          priority: 0.9 },
  { mode: 'customize', path: '/qr-customize',     priority: 0.9 },
  { mode: 'scanner',   path: '/qr-scanner',       priority: 0.9 },
  { mode: 'converter', path: '/qr-enhancer',      priority: 0.9 },
  { mode: 'decoder',   path: '/qr-decoder',       priority: 0.9 },
  // ❌ { mode: 'bcard', path: '/qr-business-card', priority: 0.9 } — MISSING
];
```

**Impact**: `/qr-business-card` is NOT included in auto-generated `sitemap.xml`.

### 20.2 sanitizeUrl() Does Not Block All Dangerous Schemes

**Current**: Blocks `javascript:` and `data:` only.  
**Missing**: `vbscript:`, `file:` schemes.  
**Risk**: Low (modern browsers don't execute `vbscript:`), but defense-in-depth would block them.

### 20.3 QR Capacity Check Uses Wrong ECC Level

**Current**: `QR_MAX_BYTES = 2953` (ECC L limit), but QR is generated at ECC M (limit 2,331).  
**Impact**: Cards between 2,331–2,953 bytes will pass the UI check but **fail at QR generation time**.  
**Fix**: Either use `QR_MAX_BYTES = 2331` or generate at ECC L.

### 20.4 No SVG Export

**Current**: Only PNG download.  
**Missing**: SVG download option (available in all other QR tools).

### 20.5 No PDF Export

**Current**: No PDF generation.  
**Missing**: PDF with QR code + vCard text (available in other tools).

### 20.6 Web NFC Not Implemented

**Explicitly documented** as not implemented (line 11–12 comment). The vCard (.vcf) export serves as the alternative for NFC tag writers.

### 20.7 No Multi-Card / Linktree Mode

**Explicitly documented** as single-card only (line 7–8 comment). Not a Linktree-style multi-link page.

### 20.8 No Server-Side Storage

The QR encodes the full card as a data URI — this means:
- ✅ Works offline forever
- ✅ No server needed
- ❌ Cannot update the card after printing the QR
- ❌ Large cards may exceed QR capacity

A future "server link" mode (QR → short URL → server-hosted card) would solve both issues.

---

*End of Business Card QR Studio A-to-Z Architecture*
