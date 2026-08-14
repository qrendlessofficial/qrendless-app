## Description

<!-- What does this PR do? -->

## Checklist

- [ ] New dropdown/select/modal/drawer? Confirm it's built with `@/components/ui/*` wrappers, not raw Radix (`@radix-ui/react-*`). ESLint should catch this, but double-check.
- [ ] New custom overlay (motion.div, custom drawer)? Confirm it uses `useScrollLock` from `@/lib/scroll` to lock the inner scroll container.
- [ ] Touching scroll behavior? Confirm you're targeting the inner `.overflow-y-auto` container (via `useScrollContainer`), not `window` or `document.body`.
- [ ] Changes to `src/lib/scroll/*` or `src/components/ui/dropdown-menu.tsx`, `select.tsx`, `dialog.tsx`, `sheet.tsx`, `alert-dialog.tsx`, `popover.tsx`? These are **scroll-critical files** — tag the scroll architecture owner for review.

## Screenshots

<!-- If applicable -->

## Testing

- [ ] Desktop: scroll works while dropdowns/selects are open
- [ ] Mobile (375px): touch scroll works while dropdowns/selects are open
- [ ] Dialog/Sheet: scroll is locked while open, restored on close
- [ ] Browser back/forward: scroll position restores correctly
