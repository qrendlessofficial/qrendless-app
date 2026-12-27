// ─── Scroll & Overlay System — Barrel Exports ────────────────────────────────
// This is the ONLY sanctioned import path for scroll-related utilities.
// All overlay components should use useScrollLock / useScrollLockOn for
// custom overlays, and the wrappers in components/ui/overlays/ for Radix-based
// overlays (DropdownMenu, Select, Dialog, etc.).

export { ScrollContainerProvider, useScrollContainer, useResolveScrollEl } from './scroll-container-context';
export { useScrollLock, useScrollLockOn } from './use-scroll-lock';
export { scrollToSection } from './scroll-to-section';
export { useScrollRestoration, saveScrollPosition, getScrollPosition } from './use-scroll-restoration';
export { isNestedScrollBlocker, setupBlockerCacheInvalidation, invalidateBlockerCache } from './is-nested-scroll-blocker';
