# Task 1: Fix scroll issue and rewrite all SEO content

## Agent: full-stack-developer

## Work Completed

### Scroll Fix
- Changed outer wrapper from `min-h-screen flex flex-col` to `flex flex-col`
- Changed QRForgeApp wrapper from `flex-1 min-h-0 flex flex-col` to `flex flex-col min-h-[70vh]`
- Wrapped PremiumFooter in `<div className="mt-auto">`

### Content Rewrite
All text content in QRGeneratorLandingPage.tsx simplified:
- 25 FAQs: removed jargon (debounce, requestAnimationFrame, DOM mutation, ISO/IEC 18004, PostScript, BoundingBox, WCAG, alpha-blended, composited)
- 6 downloadPanelFeatures: simplified descriptions and detail lists
- 6 qrPreviewFeatures: simplified (WCAG Contrast Validation → Color Contrast Check, Drag-to-Resize at 60fps → Drag-to-Resize)
- 6 formDataFeatures: simplified
- 6 historySessionFeatures: simplified (Session Persistence → Session Save, Haptic feedback → Vibration feedback)
- 8 popularTypes, 12 categoryHighlights, 4 howItWorksSteps, 8 problemsSolved: all simplified
- JSON-LD schemas: simplified description and featureList
- Sr-only headings: simplified
- JSX section headings and inline text: simplified

### Lint: 0 errors, 2 pre-existing warnings
