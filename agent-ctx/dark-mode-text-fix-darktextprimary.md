# Dark Mode Text Visibility Fix — `dark:text-primary` on Indigo Backgrounds

## Task Summary
Fixed dark mode text visibility issues where `dark:text-primary` (indigo text) became invisible against dark backgrounds with indigo tints (`dark:bg-primary/*`).

## Rule Applied
- **Indigo background = OK**
- **Indigo text on dark background with indigo tint = BAD**
- **Fix pattern**: Anywhere `dark:text-primary` appears alongside `dark:bg-primary/*`, change `dark:text-primary` to `dark:text-foreground`
- Also fixed icons inside containers with `dark:bg-primary/*` backgrounds
- Also fixed `dark:hover:text-primary` → `dark:hover:text-foreground`

## Files Modified (24 files total)

### User-specified files:
1. **QRForgeApp.tsx** — Line 215: badge pill with `dark:bg-primary/15`
2. **CustomizeQRApp.tsx** — Lines 248, 350: badge pill and footer badge with `dark:bg-primary/15`
3. **BulkQRForgeApp.tsx** — Line 193: badge pill with `dark:bg-primary/15`
4. **BulkQRPreview.tsx** — Lines 730, 734, 795, 836, 840: badges and "View All" button
5. **ScannerAdSection.tsx** — ~30 instances: badges, icon containers, accordion hover (lines 145, 152, 159, 184, 199, 214, 243, 322, 372, 389, 392, 395, 398, 401, 411, 414, 417, 420, 423, 426, 439, 506, 522, 538, 554, 571, 606, 623, 641, 658, 691, 708, 725, 742, 759, 793)
6. **DecoderLandingPage.tsx** — Lines 204, 660, 702, 705, 711, 1153, 1214, 1494, 1631, 1756
7. **BulkEncryptPanel.tsx** — Line 486: encrypting badge
8. **QRProtectApp.tsx** — Line 1397: encrypting badge
9. **BulkScanner.tsx** — Line 310: scanning badge
10. **tool-collections.ts** — Lines 86, 106, 112: badge classes for bulk/converter/enhance tools

### Additional files found and fixed (thorough sweep):
11. **EnhancerLandingPage.tsx** — Lines 107, 459, 637, 792, 814, 1141, 1224
12. **CustomizeDownloadPopup.tsx** — Lines 433, 445, 536, 548, 667, 700, 701, 793, 804, 811, 814
13. **CustomizeLandingPage.tsx** — Lines 129, 454, 620, 639, 809, 881, 1050, 1069, + badgeColor props
14. **QRGeneratorLandingPage.tsx** — Lines 121, 472, 666, 764, 836, 908, 998, 1060, + badgeColor props
15. **ScannerLandingPage.tsx** — Lines 110, 545, 634, 757, 829, 845, 913, 983, 1077, 1243, 1312, 1465
16. **BulQRLandingPage.tsx** — Lines 127, 543, 690, 709, 728, 810, 826, 882, 898, 966, 1032, 1049, 1130, 1212, 1323, 1339, 1496, 1559, 1720
17. **QRPreview.tsx** — Lines 736, 748, 828
18. **CustomizeDownloadPanel.tsx** — Lines 324, 325, 327, 2632
19. **PrintSizeSelector.tsx** — Lines 62, 63: `ac()` helper function
20. **RenamerApp.tsx** — Line 109
21. **DesignJsonButtons.tsx** — Lines 258, 276
22. **UploadJsonButton.tsx** — Line 213

### Files checked — no fix needed:
- **CustomizeDynamicForm.tsx** — No `dark:text-primary` found
- **ScannerApp.tsx** — `dark:text-primary` only on neutral backgrounds (no indigo bg)
- **RestyleApp.tsx** — `dark:text-primary` only on neutral backgrounds
- **DecoderApp.tsx** — `dark:text-primary` only on neutral backgrounds
- **BulkDataEntry.tsx** — `dark:text-primary` only on neutral backgrounds

## Remaining `dark:text-primary` (intentionally NOT fixed)
These are on neutral dark backgrounds where indigo text provides a visible accent:
- Header subtitle spans (QRForgeApp:163, CustomizeQRApp:133, BulkQRForgeApp:141)
- Icons/text in form sections (BulkDataEntry)
- Table headers/cells on neutral bg (BulkQRLandingPage)
- Size labels, edit links on neutral bg (CustomizeDownloadPopup, CustomizeDownloadPage, CustomizeDownloadPanel)
- Section labels on neutral bg (RestyleApp, DecoderApp, QRPreview)

## Verification
- `bun run lint` — 0 errors, 3 pre-existing warnings
- Grep confirms zero remaining `dark:bg-primary/* dark:text-primary` patterns
