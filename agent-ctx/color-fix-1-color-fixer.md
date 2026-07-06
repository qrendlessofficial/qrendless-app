# Task: color-fix-1 — Fix Hardcoded indigo/violet/purple Colors

## Summary
Replaced all hardcoded `indigo-*`, `violet-*`, and `purple-*` Tailwind color classes across 40+ component files with theme-aware `primary` and `primary-gradient-*` equivalents.

## Files Modified (40 files, 636+ lines changed)

### QR Components (`src/components/qr/`)
1. **QRForgeApp.tsx** — spinner border, gradient backgrounds
2. **BulkQRForgeApp.tsx** — spinner border, gradient backgrounds  
3. **CustomizeQRApp.tsx** — gradient backgrounds, icon colors, badge colors
4. **ScannerApp.tsx** — (no changes needed after initial sweep)
5. **RestyleApp.tsx** — gradient backgrounds (from-indigo-600 via-indigo-700 to-violet-800)
6. **QualityConverterApp.tsx** — extensive gradient, badge, icon, border replacements
7. **QRGeneratorLandingPage.tsx** — landing page gradients and feature icons
8. **BulkQRLandingPage.tsx** — landing page gradients and feature icons
9. **ScannerLandingPage.tsx** — landing page gradients
10. **EnhancerLandingPage.tsx** — landing page gradients
11. **DecoderLandingPage.tsx** — landing page gradients
12. **CustomizeLandingPage.tsx** — landing page gradients
13. **DownloadPanel.tsx** — download panel accent colors
14. **CustomizeDownloadPanel.tsx** — extensive accent color system (53 replacements)
15. **CustomizeDownloadPage.tsx** — download page colors
16. **CustomizeDownloadPopup.tsx** — popup colors, PrintSizeSelector accentColor prop
17. **BulkDownloadPanel.tsx** — download panel colors
18. **BulkQRPreview.tsx** — preview card colors
19. **DynamicForm.tsx** — accent-indigo-500 → accent-primary for range inputs
20. **CustomizeDynamicForm.tsx** — accent-indigo-500 → accent-primary for range inputs
21. **BulkDataEntry.tsx** — accent-indigo-500 → accent-primary for checkboxes
22. **TypeList.tsx** — icon and badge colors
23. **CreationHub.tsx** — hub navigation colors
24. **CategoryGrid.tsx** — category card colors
25. **BulkCategoryGrid.tsx** — category card colors
26. **CustomizeCategoryGrid.tsx** — category card colors
27. **CustomizeTypeList.tsx** — type list colors
28. **BulkTypeList.tsx** — type list colors
29. **SingleCategoryGrid.tsx** — category card colors
30. **QRPreview.tsx** — preview card colors
31. **QRHistoryPanel.tsx** — history panel colors
32. **PrintSizeSelector.tsx** — accent color system refactored: `'indigo' | 'emerald'` → `'primary' | 'emerald'`
33. **RenamerApp.tsx** — (only semantic color 'purple' in getTypeAccent left — not a Tailwind class)
34. **PremiumHomePage.tsx** — homepage gradient and icon colors

### QR Protect Components (`src/components/qr-protect/`)
35. **QRProtectApp.tsx** — gradient backgrounds, icon colors
36. **PasswordGenerator.tsx** — icon and badge colors
37. **BulkEncryptPanel.tsx** — panel accent colors

### Shared Components (`src/components/shared/`)
38. **PWAInstallBanner.tsx** — banner colors
39. **DesignJsonButtons.tsx** — button colors
40. **UploadJsonButton.tsx** — button border/text colors

### Lib Files
41. **tool-collections.ts** — badge class strings (indigo→primary, violet→primary)
42. **enhance/constants.ts** — format icon color (text-violet-500 → text-primary)

## Replacement Rules Applied

| Original Pattern | Replacement |
|---|---|
| `from-indigo-600 via-indigo-700 to-violet-800` | `from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to` |
| `dark:from-indigo-900 dark:via-indigo-950 dark:to-violet-950` | `dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to` |
| `from-indigo-600 to-violet-600` | `from-primary-gradient-from to-primary-gradient-to` |
| `hover:from-indigo-700 hover:to-violet-700` | `hover:from-primary-gradient-from/90 hover:to-primary-gradient-to/90` |
| `text-indigo-500` | `text-primary` |
| `text-indigo-700 dark:text-indigo-300` | `text-primary dark:text-primary` |
| `bg-indigo-50` | `bg-primary/5` |
| `bg-indigo-100` | `bg-primary/10` |
| `bg-indigo-950/30` | `bg-primary/10` |
| `bg-indigo-100 dark:bg-indigo-950/40` | `bg-primary/10 dark:bg-primary/15` |
| `border-indigo-500` | `border-primary` |
| `border-indigo-300` | `border-primary/30` |
| `border-indigo-200 dark:border-indigo-900/50` | `border-primary/20 dark:border-primary/30` |
| `shadow-indigo-500/25` | `shadow-primary/25` |
| `accent-indigo-500` | `accent-primary` |
| `focus:border-indigo-400` | `focus:border-primary` |
| `border-indigo-200 border-t-indigo-600` | `border-primary/20 border-t-primary` |
| `accentColor: 'indigo' \| 'emerald'` | `accentColor: 'primary' \| 'emerald'` |

## Verification
- `rg "indigo-|violet-|purple-" src/ -g "*.tsx" -g "*.ts" -g "*.css"` → **0 matches** (excluding semantic/neutral colors)
- `bun run lint` → 0 errors, 3 warnings (all pre-existing, unrelated)
- Dev server: all routes returning 200

## Notes
- Comment references to "indigo" (e.g., "Uses the emerald accent (not indigo)") were left as-is — they're documentation, not functional
- `getTypeAccent()` returning `'purple'` as a semantic color name in RenamerApp was left — it's not a Tailwind class
- The sed script initially had a `\2` backreference bug but the catch-all pattern still worked; the Python script was used for the final correct pass
