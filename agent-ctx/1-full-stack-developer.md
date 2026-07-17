---
Task ID: 1
Agent: full-stack-developer
Task: Optimize header & hamburger menu for mobile smoothness

Work Log:
- Created `AnimatedHamburger` component with pure CSS/transform-based 3-line → X animation using `transform`, `opacity` only (GPU-composited, no layout thrashing)
- Line 1: rotates 45deg + translateY to center
- Line 2: fades out (opacity 0) + scaleX to 0
- Line 3: rotates -45deg + translateY to center
- All transitions use 200ms cubic-bezier(0.4, 0, 0.2, 1) for buttery smoothness
- Added `will-change`, `backface-visibility: hidden` on animated spans
- Replaced static `<Menu>` lucide icon with AnimatedHamburger
- Hamburger now toggles menu (open/close) instead of only opening
- Added 180ms debounce on hamburger click to prevent double-tap jank
- Added `touch-action: manipulation` and `WebkitTapHighlightColor: transparent` to hamburger button
- Removed `backdrop-blur-md` from header (replaced with `bg-background/95` only)
- Added `contain: layout style paint` to header via inline style for GPU isolation
- Replaced all `active:scale-95` and `active:scale-[0.98]` with `active:scale-[0.97]` + `transition-transform duration-100` (transform-only, no layout thrashing)
- Changed `transition-all` to `transition-transform duration-100` on all interactive buttons
- Added `touch-manipulation` class to mobile nav buttons in Sheet
- Optimized Sheet component: reduced open duration from 200ms to 150ms for snappier feel
- Both overlay and content now use 150ms for both open and close
- Wrapped AppHeader in `React.memo` as `AppHeaderMemo`
- Updated AppPage to render `<AppHeaderMemo />` instead of `<AppHeader />`
- Removed unused `Menu` import from lucide-react

Stage Summary:
- Custom animated hamburger with GPU-composited CSS transforms replaces static Menu icon
- Header no longer uses backdrop-blur (major mobile GPU savings)
- All interactive elements use transform-only transitions (no layout thrashing)
- Sheet animations are 150ms for snappier mobile feel
- AppHeader is memoized to prevent unnecessary re-renders
- Debounced hamburger clicks prevent double-tap jank
- touch-action: manipulation eliminates 300ms tap delay
- All existing navigation items, tools, brand/logo, and desktop nav preserved exactly as-is
- App compiles and serves 200 OK successfully
