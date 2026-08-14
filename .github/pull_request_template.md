## Scroll Architecture Checklist

> **Before merging, confirm ALL of the following for any PR that touches overlays or scroll.**

- [ ] **No raw Radix imports** — I did not import from `@radix-ui/react-*` directly. ESLint `no-restricted-imports` would catch this, but double-check.
- [ ] **No `document.body.style.overflow` mutations** — I used `useScrollLock()` from `@/lib/scroll` instead. ESLint `no-restricted-syntax` would catch this.
- [ ] **New overlay uses `useScrollLock()`** — If I added a custom overlay (motion.div, custom drawer), it locks the inner scroll container on open and unlocks on close.
- [ ] **No `window.scrollTo()` or `window.scrollY`** — These don't work because the root has `overflow:hidden`. I used `useScrollContainer()` or the scroll ref instead.
- [ ] **Modal overlay `modal` prop is correct** — Dialog/Sheet/AlertDialog use `modal=true` (default). DropdownMenu/Select/Popover use `modal=false` (default).
- [ ] **Tested on mobile** — Touch scrolling works inside the scroll container while overlays are open.
- [ ] **Read [docs/scroll-overlay-standard.md](docs/scroll-overlay-standard.md)** — I understand the architecture.
