# Scroll & Overlay Standard

> **This document is the single source of truth for scroll behavior and overlay
> components in this codebase.** Every engineer (and AI agent) must read this
> before adding any dropdown, select, dialog, drawer, or custom overlay.

## Architecture

This app uses a **non-standard scroll architecture**:

```
<body>                                  ← NO scroll
  <div data-scroll-root overflow-hidden> ← NO scroll (root shell)
    <header>                             ← Fixed header
    <main>
      <div overflow-y-auto>             ← THE REAL SCROLL CONTAINER
        {page content}
      </div>
    </main>
  </div>
</body>
```

**The scroll container is the inner `overflow-y-auto` div, NOT `window` or
`document.body`.** This is critical because:

1. `window.scrollY` is always `0` — it does not reflect scroll position
2. `document.body.style.overflow` mutations are meaningless for scroll control
3. `react-remove-scroll` (used by Radix overlays) locks `body`, but the real
   scroll container is unaffected — this causes **scroll freeze bugs** when
   Radix overlays with `modal=true` open

## The Fix (already applied)

All Radix overlay wrappers in `src/components/ui/` have **correct `modal`
defaults**:

| Component | `modal` default | Why |
|---|---|---|
| DropdownMenu | `false` | Nav menus/theme toggles should NOT lock scroll |
| Select | `false` | Form fields should NOT lock scroll |
| Popover | `false` | Lightweight popovers should NOT lock scroll |
| Dialog | `true` | True modals SHOULD lock scroll + trap focus |
| AlertDialog | `true` | Confirmation modals SHOULD lock scroll |
| Sheet | `true` | Drawers SHOULD lock scroll |

## Sanctioned Imports

### For overlay components:

```tsx
// ✅ PREFERRED — import from the overlays barrel (App* wrappers enforce modal defaults)
import { AppDropdownMenu, AppSelect, AppDialog } from '@/components/ui/overlays';

// ✅ ALSO CORRECT — import from shadcn/ui wrappers (modal defaults already set)
import { DropdownMenu } from '@/components/ui/dropdown-menu';
import { Select } from '@/components/ui/select';
import { Dialog } from '@/components/ui/dialog';

// ❌ BLOCKED — ESLint will error
import * as DM from '@radix-ui/react-dropdown-menu';
import * as S from '@radix-ui/react-select';
```

### For scroll lock in custom overlays:

```tsx
// ✅ CORRECT — use the reference-counted scroll lock hook
import { useScrollLock } from '@/lib/scroll';

function MyCustomDrawer({ isOpen }) {
  const { lock, unlock } = useScrollLock();
  useEffect(() => {
    if (isOpen) lock();
    return () => { if (isOpen) unlock(); };
  }, [isOpen, lock, unlock]);
}

// ❌ BLOCKED — ESLint will error
document.body.style.overflow = 'hidden';
document.documentElement.style.overflow = 'hidden';
```

### For scroll position (e.g., "scroll to top" on navigation):

```tsx
// ✅ CORRECT — use the scroll container context
import { useScrollContainer } from '@/lib/scroll';

function MyComponent() {
  const { getScrollEl } = useScrollContainer();
  const scrollToTop = () => {
    const el = getScrollEl();
    if (el) el.scrollTop = 0;
  };
}

// ❌ WRONG — window.scrollTo does nothing (root has overflow:hidden)
window.scrollTo(0, 0);
```

## Adding a New Overlay

### If it's a Radix-based overlay (dropdown, select, dialog, etc.):

1. Import from `@/components/ui/<component>` — **never** from `@radix-ui/react-*`
2. The wrapper already has the correct `modal` default
3. If you need to override `modal` (rare), pass it explicitly:
   ```tsx
   <DropdownMenu modal={false}>  {/* usually not needed — false is default */}
   ```

### If it's a custom overlay (motion.div, custom drawer, etc.):

1. Import `useScrollLock` from `@/lib/scroll`
2. Call `lock()` when the overlay opens, `unlock()` when it closes
3. The lock is **reference-counted** — safe for nested overlays
4. It targets the inner scroll container (not body)

### If you need to know "what scrolls":

1. Import `useScrollContainer` from `@/lib/scroll`
2. Use `getScrollEl()` to get the current scrollable element
3. Read/write `.scrollTop` on it

## ESLint Guardrails

| Rule | What it blocks | Why |
|---|---|---|
| `no-restricted-imports` | `@radix-ui/react-dropdown-menu`, `@radix-ui/react-select`, `@radix-ui/react-dialog`, `@radix-ui/react-alert-dialog`, `@radix-ui/react-popover` | Forces use of shadcn/ui wrappers with correct modal defaults |
| `no-restricted-syntax` | `document.body.style.overflow = ...`, `document.documentElement.style.overflow = ...` | Prevents ad-hoc body overflow mutations that conflict with the scroll architecture |

Both rules have **escape hatches** for the shadcn/ui wrapper files themselves
(which need to import from `@radix-ui/react-*` to re-export).

## Scroll Restoration

The app uses `useScrollRestoration(currentPath)` in `AppPageShell` to:
- Save scroll position before forward navigation
- Scroll to top on forward navigation
- Restore scroll position on browser back/forward

This targets the inner scroll container, not `window.scrollY`.

## File Map

| Path | Purpose |
|---|---|
| `src/lib/scroll/index.ts` | Barrel exports for all scroll utilities |
| `src/lib/scroll/scroll-container-context.tsx` | `ScrollContainerProvider`, `useScrollContainer`, `useResolveScrollEl` |
| `src/lib/scroll/use-scroll-lock.ts` | `useScrollLock`, `useScrollLockOn` (reference-counted) |
| `src/lib/scroll/use-scroll-restoration.ts` | `useScrollRestoration` (route-change scroll position) |
| `src/components/ui/overlays/index.ts` | Barrel re-export of all App* overlay primitives |
| `src/components/ui/overlays/app-dropdown-menu.tsx` | AppDropdownMenu — enforces modal={false} |
| `src/components/ui/overlays/app-select.tsx` | AppSelect — enforces modal={false} |
| `src/components/ui/overlays/app-popover.tsx` | AppPopover — enforces modal={false} |
| `src/components/ui/overlays/app-dialog.tsx` | AppDialog — Dialog with scroll-lock integration |
| `src/components/ui/overlays/app-sheet.tsx` | AppSheet — Sheet with scroll-lock integration |
| `src/components/ui/overlays/app-alert-dialog.tsx` | AppAlertDialog — AlertDialog with scroll-lock integration |
| `src/components/ui/dropdown-menu.tsx` | DropdownMenu with `modal=false` default |
| `src/components/ui/select.tsx` | Select with `modal=false` default |
| `src/components/ui/popover.tsx` | Popover with `modal=false` default |
| `src/components/ui/dialog.tsx` | Dialog with `modal=true` (correct for true modals) |
| `src/components/ui/alert-dialog.tsx` | AlertDialog with `modal=true` |
| `src/components/ui/sheet.tsx` | Sheet with `modal=true` |
