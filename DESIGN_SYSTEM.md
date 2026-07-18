# QREndless Pro — Design System Reference

> **Purpose:** This document is the single source of truth for adding a new tool to QREndless Pro with **zero design/colour mismatch**. Follow every section precisely and your new tool will be visually indistinguishable from the existing 8 tools.

---

## Table of Contents

1. [Design Token System](#1-design-token-system)
2. [Component-Driven Development](#2-component-driven-development)
3. [Landing Page Template](#3-landing-page-template)
4. [Shell Layout Pattern](#4-shell-layout-pattern)
5. [Color Usage Rules](#5-color-usage-rules)
6. [Typography](#6-typography)
7. [Store Pattern](#7-store-pattern)
8. [New Tool Checklist](#8-new-tool-checklist)

---

## 1. Design Token System

All colours are defined as CSS custom properties using the **oklch** colour space. This provides perceptual uniformity and automatic dark-mode adaptation. Tokens live in `src/app/globals.css`.

### Core Tokens

These are the foundational semantic tokens used across the entire app:

| Token | Light Mode | Dark Mode | Purpose |
|---|---|---|---|
| `--background` | `oklch(0.995 0.002 269)` | `oklch(0.13 0.015 269)` | Page background |
| `--foreground` | `oklch(0.14 0.015 269)` | `oklch(0.96 0.01 269)` | Primary text colour |
| `--card` | `oklch(1 0 0)` | `oklch(0.18 0.02 269)` | Card/panel background |
| `--card-foreground` | `oklch(0.14 0.015 269)` | `oklch(0.96 0.01 269)` | Card text |
| `--popover` | `oklch(1 0 0)` | `oklch(0.18 0.02 269)` | Dropdown/popover bg |
| `--popover-foreground` | `oklch(0.14 0.015 269)` | `oklch(0.96 0.01 269)` | Dropdown text |
| `--primary` | `oklch(0.42 0.251 269)` | `oklch(0.65 0.20 269)` | Brand indigo — buttons, active states |
| `--primary-foreground` | `oklch(0.99 0 0)` | `oklch(0.13 0.015 269)` | Text on primary bg |
| `--primary-gradient-from` | `oklch(0.42 0.251 269)` | `oklch(0.42 0.251 269)` | Hero/CTA gradient start (stays dark in both modes) |
| `--primary-gradient-via` | `oklch(0.42 0.251 269)` | `oklch(0.42 0.251 269)` | Hero/CTA gradient mid |
| `--primary-gradient-to` | `oklch(0.42 0.251 269)` | `oklch(0.42 0.251 269)` | Hero/CTA gradient end |
| `--secondary` | `oklch(0.965 0.01 269)` | `oklch(0.24 0.02 269)` | Secondary button bg |
| `--secondary-foreground` | `oklch(0.20 0.02 269)` | `oklch(0.96 0.01 269)` | Secondary button text |
| `--muted` | `oklch(0.965 0.008 269)` | `oklch(0.24 0.02 269)` | Muted backgrounds |
| `--muted-foreground` | `oklch(0.45 0.03 269)` | `oklch(0.70 0.02 269)` | Subdued text |
| `--accent` | `oklch(0.955 0.02 269)` | `oklch(0.26 0.03 269)` | Hover/focus backgrounds |
| `--accent-foreground` | `oklch(0.20 0.02 269)` | `oklch(0.96 0.01 269)` | Text on accent bg |
| `--destructive` | `oklch(0.577 0.245 27.325)` | `oklch(0.704 0.191 22.216)` | Error/destructive actions |
| `--border` | `oklch(0.915 0.012 269)` | `oklch(1 0 0 / 10%)` | Borders |
| `--input` | `oklch(0.915 0.012 269)` | `oklch(1 0 0 / 15%)` | Input borders |
| `--ring` | `oklch(0.42 0.251 269)` | `oklch(0.65 0.20 269)` | Focus ring colour |

**Key rule:** The `--primary-gradient-*` tokens stay **dark in both modes**. This ensures hero sections and CTA blocks always use white text (`text-white`) on a dark indigo gradient, regardless of theme.

### Semantic Tokens (Status Colours)

Four semantic colour families with full shade scales. Each maps 1:1 to a Tailwind colour for backward compatibility:

| Token | Light Tailwind | Dark Tailwind | Light oklch | Dark oklch |
|---|---|---|---|---|
| `--success` | emerald-600 | emerald-400 | `oklch(0.596 0.145 163.225)` | `oklch(0.765 0.163 163.225)` |
| `--success-foreground` | white | dark bg | `oklch(0.99 0 0)` | `oklch(0.13 0.015 269)` |
| `--warning` | amber-500 | amber-400 | `oklch(0.769 0.159 79.874)` | `oklch(0.85 0.159 79.874)` |
| `--warning-foreground` | dark text | dark bg | `oklch(0.14 0.015 269)` | `oklch(0.13 0.015 269)` |
| `--error` | red-500 | red-400 | `oklch(0.637 0.237 25.331)` | `oklch(0.704 0.191 22.216)` |
| `--error-foreground` | white | dark bg | `oklch(0.99 0 0)` | `oklch(0.13 0.015 269)` |
| `--info` | sky-500 | sky-400 | `oklch(0.693 0.167 233.138)` | `oklch(0.746 0.167 233.138)` |
| `--info-foreground` | white | dark bg | `oklch(0.99 0 0)` | `oklch(0.13 0.015 269)` |

### Semantic Shade Scales (50–950)

Each semantic family provides 11 shades for granular control:

```
--success-50  through --success-950   (Emerald shades)
--warning-50  through --warning-950   (Amber shades)
--error-50    through --error-950     (Red shades)
--info-50     through --info-950      (Sky shades)
```

**In light mode**, these map to standard Tailwind shades (e.g. `--success-600` ≈ `emerald-600`).
**In dark mode**, the scale is **inverted**: 50/100 are darkest, 400/500 are lightest — so `bg-success-50` gives a dark emerald surface in dark mode.

Usage in Tailwind: `text-success-600`, `bg-error-50`, `border-warning-200`, etc.

### Layout Tokens

| Token | Value | Purpose |
|---|---|---|
| `--header-height` | `57px` | h-14 (56px) + 1px border-b |
| `--header-bg` | `oklch(0.995 0.002 269)` (light) / `oklch(0.13 0.015 269)` (dark) | Header background |
| `--header-border` | `oklch(0.915 0.012 269)` (light) / `oklch(1 0 0 / 10%)` (dark) | Header bottom border |

### Light/Dark Mode oklch System

- **Light mode:** Primary is deep indigo (`oklch(0.42 0.251 269)` ≈ `#2224d4`). Backgrounds are near-white. Semantic colours use the standard shade (emerald-600, amber-500, etc.).
- **Dark mode:** Primary shifts to lighter indigo (`oklch(0.65 0.20 269)` ≈ `#818cf8`) for visibility on dark backgrounds. Semantic colours shift one shade lighter (emerald-400, amber-400, etc.). Backgrounds are very dark indigo-tinted greys. Borders use `oklch(1 0 0 / 10%)` — semi-transparent white.
- **Gradient tokens** (`--primary-gradient-from/via/to`) **never change** between modes — they always stay at the deep indigo value, so hero/CTA sections with `text-white` remain readable in both themes.
- Dark mode is activated via the `.dark` class (managed by `next-themes` with `attribute="class"`).

### Checker Tokens (Transparent Preview)

| Token | Light | Dark | Purpose |
|---|---|---|---|
| `--checker-light` | `oklch(0.915 0.002 269)` | `oklch(0.30 0.01 269)` | Light checker square |
| `--checker-dark` | `oklch(0.30 0.01 269)` | `oklch(0.20 0.01 269)` | Dark checker square |

Used by the `.bg-checkered` utility class for transparent PNG previews.

### Border Radius Tokens

| Token | Value |
|---|---|
| `--radius` | `0.625rem` (10px) |
| `--radius-sm` | `calc(var(--radius) - 4px)` = 6px |
| `--radius-md` | `calc(var(--radius) - 2px)` = 8px |
| `--radius-lg` | `var(--radius)` = 10px |
| `--radius-xl` | `calc(var(--radius) + 4px)` = 14px |

---

## 2. Component-Driven Development

### SectionWrapper

**File:** `src/components/shared/SectionWrapper.tsx`

Provides consistent section padding, max-width, and scroll-triggered fade-up animation for landing page sections.

```tsx
import { SectionWrapper } from '@/components/shared/SectionWrapper';

<SectionWrapper className="bg-background" id="how-it-works">
  {/* section content */}
</SectionWrapper>
```

**Props:**

| Prop | Type | Default | Description |
|---|---|---|---|
| `children` | `ReactNode` | required | Section content |
| `className` | `string` | `''` | Additional classes (e.g. `bg-background`, `bg-muted/30`) |
| `id` | `string` | — | HTML id for anchor links |
| `as` | `'section' \| 'div'` | `'section'` | HTML element type |
| `maxWidth` | `string` | `'max-w-7xl'` | Tailwind max-width class |

**Built-in styles:** `py-16 sm:py-20 lg:py-24 px-4 sm:px-6` with inner `<div className="mx-auto max-w-7xl">`.

**Alternating section backgrounds:** Use `bg-background` and `bg-muted/30` in alternating sections to create visual rhythm:

```tsx
<SectionWrapper className="bg-background">         {/* even sections */}
<SectionWrapper className="bg-muted/30">           {/* odd sections — subtle contrast */}
```

### PremiumFooter

**File:** `src/components/shared/PremiumFooter.tsx`

Rich, AdSense-approval-ready footer used on **all pages** (landing pages, legal pages). Renders:

- Brand + About column with trust badges (Zero-Upload, Client-Side, Works Offline)
- Tools navigation (7 tools linking to their modes)
- QR Categories (8 popular categories + "All 38 Categories" link)
- Blog & Resources (5 articles)
- Legal links (Privacy, Terms, Cookies, Disclaimer — rendered as full-screen overlay via `LegalPageOverlay`)
- Share bar (social platforms)
- Bottom bar (copyright, legal links, language switcher)
- Built-in `LegalPageOverlay` component for legal page rendering

**Usage:** Place at the bottom of every landing page after SEO content:

```tsx
<PremiumFooter />
```

The footer automatically includes `pb-[max(1.5rem,env(safe-area-inset-bottom))]` for safe area insets.

### AppPage Shell Pattern

**File:** `src/app/page.tsx`

The single SPA shell that hosts all tools. Key structure:

```tsx
<div className="h-[100dvh] overflow-hidden flex flex-col bg-background text-foreground">
  <a href="#main-content" className="sr-only focus:not-sr-only ...">Skip to main content</a>
  <DynamicSEO />
  <AppHeaderMemo />          {/* Fixed header — 57px */}
  <div id="main-content" className="flex-1 min-h-0 flex flex-col">
    <ToolContentRouter />     {/* Renders active tool based on mode */}
  </div>
  <GlobalPersistenceUI />    {/* My Designs / History drawers */}
  <CookieConsentBanner />    {/* GDPR consent */}
</div>
```

**Route pages** (e.g. `src/app/qr-enhancer/page.tsx`) are thin Server Components that:

1. Export `metadata` (SEO title, description, keywords, canonical, OG, Twitter)
2. Render `<AppPage initialMode="converter" />` to set the correct mode synchronously

### DynamicForm

**File:** `src/components/qr/DynamicForm.tsx`

Generic form renderer for QR type configuration. Driven by the `FormField[]` schema from `qr-types.ts`. Features:

- Field types: `text`, `email`, `url`, `tel`, `textarea`, `select`, `number`, `checkbox`
- Built-in validation (required, email format, URL format, phone format, min/max length)
- Password show/hide toggle
- Collapsible advanced fields
- Live QR preview as user types
- Error display with `text-error-500` styling

Used by the QR Generator (`single` mode) when a specific QR type is selected.

### shadcn/ui Component Set

Available in `src/components/ui/`:

| Component | File | Key Usage |
|---|---|---|
| Accordion | `accordion.tsx` | FAQ sections on landing pages |
| Alert Dialog | `alert-dialog.tsx` | Confirmation dialogs |
| Badge | `badge.tsx` | Section labels, status indicators |
| Button | `button.tsx` | All interactive buttons |
| Card | `card.tsx` | Feature cards, step cards |
| Checkbox | `checkbox.tsx` | Form toggles |
| Collapsible | `collapsible.tsx` | Advanced form fields |
| Dialog | `dialog.tsx` | Modal overlays |
| Dropdown Menu | `dropdown-menu.tsx` | Tool selector, theme toggle |
| Input | `input.tsx` | Text/URL/email inputs |
| Label | `label.tsx` | Form field labels |
| Popover | `popover.tsx` | Colour pickers, tooltips |
| Progress | `progress.tsx` | Batch processing bars |
| Scroll Area | `scroll-area.tsx` | Custom scroll containers |
| Select | `select.tsx` | Dropdown selections |
| Separator | `separator.tsx` | Visual dividers (`bg-border/30`) |
| Sheet | `sheet.tsx` | Mobile slide-over panels |
| Slider | `slider.tsx` | Range controls |
| Sonner | `sonner.tsx` | Toast notifications |
| Switch | `switch.tsx` | Toggle controls |
| Tabs | `tabs.tsx` | Tabbed interfaces |
| Textarea | `textarea.tsx` | Multi-line inputs |
| Toast | `toast.tsx` | Notification system |
| Tooltip | `tooltip.tsx` | Hover info |

---

## 3. Landing Page Template

Every tool has a landing page component in `src/components/qr/` that follows this exact structure:

### Full Page Structure

```
ToolLandingPage
├── Tool App Component (e.g. QualityConverterApp, QREndlessApp)
│   ├── Initial state: natural height (tool visible + scroll for SEO)
│   └── Active state: h-[calc(100dvh-var(--header-height))] (full viewport)
├── {isInitialState && (
│   ├── JsonLdSchemas()                  ← SEO structured data
│   ├── Hero Section (H1)                ← py-8 sm:py-12, gradient, max-w-7xl text-center
│   ├── SectionWrapper: How It Works     ← bg-background
│   ├── SectionWrapper: Features         ← bg-muted/30
│   ├── SectionWrapper: More Content     ← bg-background  (alternating)
│   ├── ... (8-10 content sections)
│   ├── SectionWrapper: FAQ Section      ← bg-background, Accordion with ~20 items
│   ├── FinalCTASection                  ← Primary gradient bg, text-white
│   )}
└── PremiumFooter                        ← Always at bottom when initial state
```

### Hero Section Pattern

```tsx
<section className="py-8 sm:py-12 px-4 sm:px-6 bg-gradient-to-b from-background to-muted/30">
  <div className="mx-auto max-w-7xl text-center">
    <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-foreground mb-3">
      Tool Name
    </h1>
    <p className="text-muted-foreground max-w-2xl mx-auto text-sm sm:text-base leading-relaxed">
      Description text for SEO and user comprehension.
    </p>
  </div>
</section>
```

### SectionHeader Component (internal to each landing page)

```tsx
function SectionHeader({ badge, title, description, badgeColor }: {
  badge: string;
  title: string;
  description: string;
  badgeColor?: string;  // default: 'bg-primary/5 text-primary dark:bg-primary/10 dark:text-foreground'
}) {
  return (
    <div className="text-center mb-12 sm:mb-16">
      <Badge variant="outline" className={`mb-4 px-3 py-1 text-xs font-medium border-0 ${badgeColor}`}>
        {badge}
      </Badge>
      <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-foreground mb-3">
        {title}
      </h2>
      <p className="text-muted-foreground max-w-2xl mx-auto text-sm sm:text-base leading-relaxed">
        {description}
      </p>
    </div>
  );
}
```

### JSON-LD Schema Pattern

Every landing page includes two JSON-LD schemas:

**1. FAQPage schema** — One entry per FAQ item:
```tsx
const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: 'Question text?',
      acceptedAnswer: { '@type': 'Answer', text: 'Answer text...' },
    },
    // ... ~20 items
  ],
};
```

**2. SoftwareApplication schema:**
```tsx
const softwareSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'QREndless QR Code [Tool Name]',
  applicationCategory: 'UtilitiesApplication',
  operatingSystem: 'Web',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: 'Detailed description for search engines...',
  featureList: [
    'Feature 1',
    'Feature 2',
    // ... 15-20 features
  ],
};
```

Rendered with:
```tsx
<script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
<script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(softwareSchema) }} />
```

### FAQ Section Pattern

```tsx
function FAQSection() {
  const faqs = [
    { q: 'Question text?', a: 'Answer text...' },
    // ... ~20 items
  ];

  return (
    <SectionWrapper className="bg-background" id="faq">
      <SectionHeader badge="FAQ" title="Frequently Asked Questions" description="..." />
      <motion.div variants={staggerContainer} initial="visible" whileInView="visible" viewport={vp}>
        <Accordion type="single" collapsible className="space-y-3">
          {faqs.map((faq, idx) => (
            <AccordionItem
              key={idx}
              value={`faq-${idx}`}
              className="bg-card border-0 rounded-xl shadow-sm px-6 data-[state=open]:shadow-md transition-shadow"
            >
              <AccordionTrigger className="text-left text-sm sm:text-base font-medium text-foreground hover:no-underline py-4">
                {faq.q}
              </AccordionTrigger>
              <AccordionContent className="text-sm text-muted-foreground leading-relaxed pb-4">
                {faq.a}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </motion.div>
    </SectionWrapper>
  );
}
```

### FinalCTASection Pattern

```tsx
function FinalCTASection() {
  const badges = [
    { icon: Lock, text: 'Zero Data Uploads' },
    { icon: Globe, text: 'Works Offline' },
    { icon: Zap, text: 'No Sign-Up Needed' },
    // ... 4-7 trust badges
  ];

  return (
    <section id="cta" className="py-16 sm:py-20 lg:py-24 px-4 sm:px-6 bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to text-white">
      <div className="mx-auto max-w-4xl text-center space-y-8">
        <div className="space-y-4">
          <Badge variant="outline" className="mb-2 px-3 py-1 text-xs font-medium border-0 bg-white/20 text-white">
            Action Label
          </Badge>
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-white">
            Ready to [Do the Thing]?
          </h2>
          <p className="text-emerald-300 text-sm sm:text-base max-w-xl mx-auto leading-relaxed">
            Description with key features highlighted.
          </p>
        </div>
        <div className="flex flex-wrap justify-center gap-3">
          {badges.map((badge) => {
            const Icon = badge.icon;
            return (
              <div key={badge.text} className="flex items-center gap-2 px-4 py-2 rounded-full bg-white/15 backdrop-blur-sm">
                <Icon className="h-4 w-4 text-emerald-300" />
                <span className="text-xs sm:text-sm font-medium text-white">{badge.text}</span>
              </div>
            );
          })}
        </div>
        <p className="text-emerald-300/60 text-xs">
          QREndless PRO · 100% Browser-Based · No Server Processing · Your Data Never Leaves Your Device
        </p>
      </div>
    </section>
  );
}
```

**Key colour rules for CTA:**
- Background: `from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to` (stays dark in both modes)
- All text: `text-white`
- Accent text: `text-emerald-300` (for highlight paragraphs)
- Badge bg: `bg-white/20` or `bg-white/15` with `text-white`
- Trust badge icons: `text-emerald-300`

### Step/Feature Card Pattern

```tsx
<Card className="h-full border-0 shadow-md hover:shadow-lg transition-shadow bg-card">
  <CardContent className="p-6 flex flex-col items-start gap-4">
    <div className="flex items-center gap-3 w-full">
      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-primary-gradient-from to-primary-gradient-to text-white font-bold text-sm shrink-0 shadow-md">
        {step.num}
      </div>
      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-primary-gradient-from/10 to-primary-gradient-to/10 dark:from-primary-gradient-from/20 dark:to-primary-gradient-to/20 shrink-0">
        <Icon className="h-5 w-5 text-primary dark:text-foreground" />
      </div>
    </div>
    <h3 className="text-base font-semibold text-foreground leading-snug">{title}</h3>
    <p className="text-sm text-muted-foreground leading-relaxed">{description}</p>
    <ul className="space-y-1.5 w-full">
      {details.map((detail) => (
        <li key={detail} className="flex items-center gap-2 text-sm text-muted-foreground">
          <CheckCircle2 className="h-3.5 w-3.5 text-primary dark:text-foreground shrink-0" />
          {detail}
        </li>
      ))}
    </ul>
  </CardContent>
</Card>
```

---

## 4. Shell Layout Pattern

### Root Container

The AppPage shell uses **`h-[100dvh]`** (NOT `h-screen`) to handle mobile viewport correctly:

```tsx
<div className="h-[100dvh] overflow-hidden flex flex-col bg-background text-foreground">
```

Why `100dvh`? `100vh` doesn't account for mobile browser chrome (address bar), causing content to extend below the visible area. `100dvh` (dynamic viewport height) adapts to the actual visible area.

### Header

```tsx
<header className="shrink-0 w-full bg-background/95 border-b border-border/40 z-50"
        style={{ contain: 'layout style paint' }}>
  <div className="mx-auto flex h-14 sm:h-14 max-w-7xl items-center px-2 sm:px-4 gap-1 sm:gap-3">
    {/* ... */}
  </div>
</header>
```

- **Height:** `h-14` = 56px content + 1px `border-b` = **57px total** (= `var(--header-height)`)
- **Background:** `bg-background/95` with `backdrop-blur` effect
- **Border:** `border-border/40` — subtle bottom border
- **Contain:** `contain: layout style paint` for GPU optimisation (note: mobile drawer must be rendered OUTSIDE this header to avoid clipping)

### Tool Content Area

```tsx
<div id="main-content" className="flex-1 min-h-0 flex flex-col">
  <ToolContentRouter />
</div>
```

### Landing Page Tool Container

When the tool is in its active state (user has data), the landing page gives the tool component full viewport:

```tsx
<div className={isInitialState
  ? 'shrink-0 flex flex-col'                          // Natural height, tool visible
  : 'h-[calc(100dvh-var(--header-height))] shrink-0 flex flex-col'  // Full viewport
}>
  <ToolApp />
</div>
```

### QR Display Area Heights

| Tool Type | QR Area Height | Used By |
|---|---|---|
| QR Generators (single, bulk, customize) | `42vh` | QREndlessApp, BulkQREndlessApp, BulkQRForgeApp, QRForgeApp, CustomizeQRApp |
| Converters / Restyle | `40vh` | QualityConverterApp, RestyleApp |

```tsx
// QR generators:
<div className="shrink-0 bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to relative overflow-hidden"
     style={{ height: '42vh' }}>

// Converters / restyle:
<div className="shrink-0 bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to relative overflow-hidden"
     style={{ height: '40vh' }}>
```

### Scrollable Content Area (Below QR)

```tsx
<div className="px-4 sm:px-5 pt-4 sm:pt-5 pb-[max(7rem,env(safe-area-inset-bottom)+6rem)]">
  {/* Settings and controls */}
</div>
```

### Fixed Bottom Bar (Mobile)

```tsx
<div className="fixed bottom-0 left-0 right-0 z-40 border-t border-border/40 bg-background/95 backdrop-blur-lg pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:hidden">
  {/* Mobile action buttons */}
</div>
```

### Legal / Content Pages (Scrollable Full-Height)

Legal pages rendered in the overlay use:

```tsx
<div className="h-full flex flex-col">
  <header className="shrink-0 border-b border-border/40 bg-background/95 backdrop-blur-md">
    <div className="mx-auto max-w-4xl flex items-center gap-3 px-4 sm:px-6 h-14 sm:h-16">
      {/* Back button + title */}
    </div>
  </header>
  <div className="flex-1 min-h-0 overflow-y-auto scroll-smooth overscroll-contain"
       style={{ WebkitOverflowScrolling: 'touch' }}>
    <div className="mx-auto max-w-3xl px-4 sm:px-6 py-6 sm:py-10 pb-[max(2rem,env(safe-area-inset-bottom)+2rem)]">
      {/* Content */}
    </div>
  </div>
</div>
```

### Safe Area Insets

| Context | Pattern | Purpose |
|---|---|---|
| Footer | `pb-[max(1.5rem,env(safe-area-inset-bottom))]` | Footer bottom padding |
| Scrollable content | `pb-[max(7rem,env(safe-area-inset-bottom)+6rem)]` | Scroll content bottom padding |
| Legal pages | `pb-[max(2rem,env(safe-area-inset-bottom)+2rem)]` | Legal content bottom padding |
| Fixed bottom bar | `pb-[max(0.75rem,env(safe-area-inset-bottom))]` | Mobile action bar |
| Body (global) | `padding-bottom: env(safe-area-inset-bottom)` | Applied via CSS `@supports` |

---

## 5. Color Usage Rules

### Primary Brand

| Context | Light Mode Class | Dark Mode Class | Notes |
|---|---|---|---|
| Brand text | `text-primary` | `text-primary` (auto lighter) | Headings, active nav, icons |
| Brand background | `bg-primary` | `bg-primary` (auto lighter) | Buttons, badges, step numbers |
| On-primary text | `text-primary-foreground` | `text-primary-foreground` (auto dark) | Text on primary bg |
| Subtle primary bg | `bg-primary/5` or `bg-primary/10` | `dark:bg-primary/10` or `dark:bg-primary/15` | Section badges, icon containers |
| Primary border | `border-primary/20` | `dark:border-primary/10` | Subtle branded borders |

### Status Colours

**Always use semantic tokens.** They map 1:1 to Tailwind colours but adapt to dark mode:

| State | Text Token | Text Tailwind (legacy) | Background | Badge/Chip |
|---|---|---|---|---|
| **Success** | `text-success` or `text-success-600` | `text-emerald-600` dark:`text-emerald-400` | `bg-success-50` / `bg-emerald-50` dark:`bg-emerald-950/50` | `border-emerald-200/50` dark:`border-emerald-800/50` |
| **Warning** | `text-warning` or `text-warning-500` | `text-amber-500` dark:`text-amber-400` | `bg-warning-50` / `bg-amber-50` dark:`bg-amber-950/50` | `border-amber-200/50` dark:`border-amber-800/50` |
| **Error** | `text-error` or `text-error-500` | `text-red-500` dark:`text-red-400` | `bg-error-50` / `bg-red-50` dark:`bg-red-950/50` | `border-red-200/50` dark:`border-red-800/50` |
| **Info** | `text-info` or `text-info-500` | `text-sky-500` dark:`text-sky-400` | `bg-info-50` / `bg-sky-50` dark:`bg-sky-950/50` | `border-sky-200/50` dark:`border-sky-800/50` |

### Background Colours

| Context | Class | Notes |
|---|---|---|
| Page background | `bg-background` | Auto-adapts to theme |
| Card background | `bg-card` | Slightly elevated from bg |
| Alternating section | `bg-muted/30` | Subtle contrast for every-other section |
| Footer background | `bg-muted/40` | Slightly more contrast than alternating sections |
| Muted/chip bg | `bg-muted/60` | Buttons, chips |
| Popover/dropdown | `bg-popover` | Elevated surface |

### Border Colours

| Context | Class | Notes |
|---|---|---|
| Standard border | `border-border` | Default element borders |
| Subtle border | `border-border/30` or `border-border/40` | Headers, dividers, subtle separators |
| Very subtle | `border-border/50` | Barely visible separators |
| Divider in footer | `bg-border/30` | `<Separator>` components |
| Input border | `border-input` | Form inputs |
| Primary accent border | `border-primary/20` dark:`border-primary/10` | Branded containers |

### Text Colour Hierarchy

| Level | Class | Usage |
|---|---|---|
| Primary text | `text-foreground` | Headings, important labels |
| Secondary text | `text-muted-foreground` | Descriptions, body text |
| Very subtle text | `text-muted-foreground/70` | Timestamps, hints |
| Disabled text | `text-muted-foreground/50` | Disabled states |
| Inverted text (on dark bg) | `text-white` | CTA sections, gradient overlays |
| CTA accent text | `text-emerald-300` | Highlight text on gradient CTA |
| CTA subtle text | `text-emerald-300/60` | Footer text on gradient CTA |

---

## 6. Typography

### Heading Scale

| Level | Classes | Used For |
|---|---|---|
| **H1** (hero) | `text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-foreground` | Landing page hero heading |
| **H2** (section) | `text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-foreground` | Section titles via SectionHeader |
| **H3** (subsection) | `text-base sm:text-lg font-semibold text-foreground` | Card titles, feature names |
| **H4** (label) | `text-[11px] sm:text-xs font-bold uppercase tracking-wider text-foreground` | Footer column headers |

### Body Text Scale

| Level | Classes | Used For |
|---|---|---|
| **Body** | `text-sm text-muted-foreground leading-relaxed` | Descriptions, paragraphs |
| **Body large** | `text-sm sm:text-base text-muted-foreground leading-relaxed` | Hero descriptions, section headers |
| **Small** | `text-xs text-muted-foreground` | Metadata, timestamps |
| **Extra small** | `text-[10px] sm:text-[11px] text-muted-foreground` | Footer links, badges |
| **Tiny** | `text-[10px] text-muted-foreground` | Labels, subtext |

### Font Families

| Token | Variable | Font |
|---|---|---|
| Sans | `--font-geist-sans` | Geist Sans (primary) |
| Mono | `--font-geist-mono` | Geist Mono (code) |

### Text Colour on Gradient Backgrounds

When text sits on `from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to`:

- **Primary heading:** `text-white`
- **Description:** `text-emerald-300`
- **Subtle footer:** `text-emerald-300/60`
- **Badge:** `bg-white/20 text-white`
- **Trust badge:** `bg-white/15 text-white` with `text-emerald-300` icon

---

## 7. Store Pattern

### createAutoSave

**File:** `src/lib/auto-save.ts`

Every tool store uses `createAutoSave` for automatic draft persistence:

```tsx
import { create } from 'zustand';
import { createAutoSave } from '@/lib/auto-save';

interface MyToolState {
  // ... state fields
  // ... setter functions
}

export const useMyToolStore = create<MyToolState>((set) => ({
  // ... initial state + setters
}));

createAutoSave(useMyToolStore, 'qrendless-autosave-mytool');
```

### Store Key Format

**Mandatory pattern:** `qrendless-autosave-{toolname}`

Existing keys:
| Store | Key |
|---|---|
| mode-store | `qrendless-autosave-mode` |
| qr-store | `qrendless-autosave-qr` |
| bulk-store | `qrendless-autosave-bulk` |
| customize-store | `qrendless-autosave-customize` |
| converter-store | `qrendless-autosave-enhance` |
| scanner-store | `qrendless-autosave-scanner` |
| decoder-store | `qrendless-autosave-decoder` |
| restyle-store | `qrendless-autosave-restyle` |
| qr-protect-store | `qrendless-autosave-protect` |

### Required: Explicit TypeScript Interface

Every store **must** have an explicit TypeScript interface — no `any`, no implicit types:

```tsx
interface ConverterState {
  // State fields (serializable data only)
  items: ConverterItem[];
  quality: QualityLevel;
  format: OutputFormat;
  // ... more state

  // Setter functions
  setQuality: (q: QualityLevel) => void;
  setFormat: (f: OutputFormat) => void;
  // ... more setters
}
```

### Auto-Save Exclude Option

Exclude non-serializable or large fields from persistence:

```tsx
createAutoSave(useMyToolStore, 'qrendless-autosave-mytool', {
  exclude: ['items', 'processingState'],  // Don't persist large/ephemeral data
});
```

### Restoring Drafts in Components

Use the `useAutoSaveRestore` hook via the `PersistentTool` wrapper:

```tsx
import { useAutoSaveRestore } from '@/hooks/use-auto-save-restore';

// In AppPage.tsx, tools are wrapped:
<PersistentTool
  store={useMyToolStore}
  autoSaveKey="qrendless-autosave-mytool"
  toolKey="mytool"
  scrollable
>
  <MyToolLandingPage />
</PersistentTool>
```

### Mode Store

**File:** `src/lib/mode-store.ts`

The central mode store tracks which tool is active:

```tsx
export type AppMode = 'home' | 'single' | 'bulk' | 'customize' | 'scanner' | 'renamer' | 'decoder' | 'converter' | 'protect' | 'restyle';
```

**Adding a new tool mode:** Add your mode string to the `AppMode` union type.

### Selector Compliance

Use granular Zustand selectors to avoid unnecessary re-renders:

```tsx
// CORRECT — only subscribes to items.length
const itemCount = useConverterStore((s) => s.items.length);

// CORRECT — subscribes to specific fields
const quality = useConverterStore((s) => s.quality);
const setQuality = useConverterStore((s) => s.setQuality);

// AVOID — subscribes to entire store
const store = useConverterStore();
```

---

## 8. New Tool Checklist

Follow these steps in order. Each step references the exact file and pattern to use.

### Step 1: Create Store

**File:** `src/lib/{tool-name}-store.ts`

```tsx
import { create } from 'zustand';
import { createAutoSave } from '@/lib/auto-save';

interface MyToolState {
  // State
  someField: string;
  // Setters
  setSomeField: (value: string) => void;
}

export const useMyToolStore = create<MyToolState>((set) => ({
  someField: '',
  setSomeField: (value) => set({ someField: value }),
}));

createAutoSave(useMyToolStore, 'qrendless-autosave-{toolname}', {
  exclude: ['largeOrEphemeralFields'],  // if needed
});
```

### Step 2: Create Tool Component

**File:** `src/components/qr/MyToolApp.tsx`

Build the main tool UI following the shell layout patterns:
- Use `h-[calc(100dvh-var(--header-height))]` for full-viewport mode
- QR display area: `42vh` for generators, `40vh` for converters/restyle
- Scrollable settings area with `pb-[max(7rem,env(safe-area-inset-bottom)+6rem)]`
- Use design tokens: `bg-background`, `text-foreground`, `text-muted-foreground`, etc.
- Use `text-primary dark:text-foreground` for icons on light primary backgrounds

### Step 3: Create Landing Page

**File:** `src/components/qr/MyToolLandingPage.tsx`

Follow the landing page template exactly:
1. Import `SectionWrapper`, `PremiumFooter`, animation variants
2. Create internal `SectionHeader`, `JsonLdSchemas`, section components
3. Build the page structure: Tool App → Hero → Sections → FAQ → CTA → Footer
4. Dual-state rendering: `isInitialState` controls SEO content visibility
5. Include JSON-LD schemas (FAQPage + SoftwareApplication)
6. Include ~20 FAQ items in Accordion
7. FinalCTASection with `from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to text-white`
8. `<PremiumFooter />` at the bottom

### Step 4: Add Mode to Mode Store

**File:** `src/lib/mode-store.ts`

Add your new mode to the `AppMode` union type:

```tsx
export type AppMode = 'home' | 'single' | 'bulk' | 'customize' | 'scanner' | 'renamer' | 'decoder' | 'converter' | 'protect' | 'restyle' | 'mytool';
```

### Step 5: Add Route Page

**File:** `src/app/{tool-slug}/page.tsx`

```tsx
import type { Metadata } from 'next';
import AppPage from '../page';

export const metadata: Metadata = {
  title: 'Tool Title — Subtitle | QREndless',
  description: 'Description for search engines...',
  keywords: ['keyword1', 'keyword2', ...],
  alternates: { canonical: 'https://qrendless.pro/{tool-slug}' },
  openGraph: {
    title: '...',
    description: '...',
    url: 'https://qrendless.pro/{tool-slug}',
    siteName: 'QREndless',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: '...',
    description: '...',
  },
};

export default function MyToolPage() {
  return <AppPage initialMode="mytool" />;
}
```

### Step 6: Register Tool in AppPage

**File:** `src/app/page.tsx`

1. Add dynamic import at the top:
```tsx
const MyToolLandingPage = dynamic(() => import('@/components/qr/MyToolLandingPage'));
```

2. Add to `TOOL_META`:
```tsx
const TOOL_META: Record<AppMode, { label: string; icon: React.ElementType; color: string; gradient: string }> = {
  // ... existing entries
  mytool: { label: 'My Tool', icon: MyToolIcon, color: 'text-primary', gradient: '' },
};
```

3. Add to `TOOL_NAV_ITEMS`:
```tsx
const TOOL_NAV_ITEMS: AppMode[] = ['single', 'bulk', 'customize', 'scanner', 'converter', 'decoder', 'restyle', 'protect', 'mytool'];
```

4. Add to `MODE_CANONICAL`:
```tsx
const MODE_CANONICAL: Record<AppMode, string> = {
  // ... existing entries
  mytool: 'https://qrendless.pro/{tool-slug}',
};
```

5. Add to `TOWL_SEO`:
```tsx
const TOOL_SEO: Record<AppMode, { title: string; description: string; keywords: string }> = {
  // ... existing entries
  mytool: {
    title: 'Tool Title — Subtitle | QREndless',
    description: '...',
    keywords: 'keyword1, keyword2, ...',
  },
};
```

6. Add to `ToolContentRouter`:
```tsx
if (mode === 'mytool') {
  return (
    <PersistentTool
      store={useMyToolStore}
      autoSaveKey="qrendless-autosave-{toolname}"
      toolKey="mytool"
      scrollable
    >
      <MyToolLandingPage />
    </PersistentTool>
  );
}
```

7. Import the store:
```tsx
import { useMyToolStore } from '@/lib/{tool-name}-store';
```

### Step 7: Add to Sitemap

**File:** `src/app/sitemap.ts`

Add an entry to the `tools` array:

```tsx
const tools = [
  // ... existing entries
  { path: '/{tool-slug}', changefreq: 'weekly', priority: 0.8 },
];
```

### Step 8: Add to Header Navigation

**File:** `src/app/page.tsx`

The header already uses `TOOL_NAV_ITEMS` for navigation. Since you added your mode in Step 6, it will automatically appear in:
- The "Tools" dropdown menu on desktop
- The mobile navigation drawer

Optionally, if your tool is a top-3 most-used tool, add it to `QUICK_TOOLS`:
```tsx
const QUICK_TOOLS: AppMode[] = ['single', 'customize', 'bulk']; // Add 'mytool' if appropriate
```

### Step 9: Add to PremiumFooter Tools List

**File:** `src/components/shared/PremiumFooter.tsx`

Add your tool to the `TOOLS_LIST` array:

```tsx
const TOOLS_LIST = [
  { icon: QrCode, label: 'QR Generator', mode: 'single' as const },
  { icon: Layers, label: 'Bulk QR', mode: 'bulk' as const },
  { icon: Palette, label: 'Customize', mode: 'customize' as const },
  { icon: ScanLine, label: 'Scanner', mode: 'scanner' as const },
  { icon: Sparkles, label: 'Enhancer', mode: 'converter' as const },
  { icon: Code2, label: 'Decoder', mode: 'decoder' as const },
  { icon: Lock, label: 'Password Protect', mode: 'protect' as const },
  // Add your tool here:
  { icon: MyToolIcon, label: 'My Tool Name', mode: 'mytool' as const },
];
```

### Step 10: Test Light/Dark Mode

Verify these scenarios in both light and dark themes:

1. **Tool loads in initial state** — SEO content + tool visible, scrollable
2. **Tool has data** — Full viewport, no SEO content, no footer
3. **Hero section** — Gradient background visible, white text readable
4. **CTA section** — Dark gradient with white/emerald text
5. **Cards** — `bg-card` properly distinguishes from `bg-background`
6. **Muted sections** — `bg-muted/30` provides subtle contrast
7. **Icons on primary backgrounds** — Use `text-primary dark:text-foreground`
8. **Status colours** — `text-emerald-600`/`text-emerald-400`, etc. visible in both modes
9. **Borders** — `border-border/40` visible but subtle in both modes
10. **Form inputs** — Proper background contrast, placeholder text visible
11. **Safe area insets** — No content hidden behind home indicator on iOS
12. **Scrollbars** — Hidden by default (iOS-style overlay)

---

## Quick Reference: Don'ts

| Don't | Do Instead |
|---|---|
| `h-screen` | `h-[100dvh]` |
| Hardcoded hex colours (`#3b82f6`) | Design tokens (`bg-primary`, `text-foreground`) |
| `text-gray-500` | `text-muted-foreground` |
| `bg-gray-100` | `bg-muted` or `bg-muted/30` |
| `border-gray-200` | `border-border` or `border-border/40` |
| `bg-white` | `bg-background` or `bg-card` |
| `text-black` | `text-foreground` |
| `bg-indigo-600` | `bg-primary` |
| `text-white` on non-gradient bg | `text-primary-foreground` (only use `text-white` on gradient CTA) |
| Full store subscription | Granular selectors: `useStore((s) => s.field)` |
| Forgetting `PremiumFooter` | Always add at bottom of landing pages |
| `px` height values for QR area | `42vh` (generators) or `40vh` (converters) via inline style |
| `h-screen` for tool container | `h-[calc(100dvh-var(--header-height))]` |
| Skipping JSON-LD | Always include FAQPage + SoftwareApplication schemas |
