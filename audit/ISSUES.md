# ISSUES — Mobile UI/UX Audit

Format: ID | tool | device | steps | expected | actual | screenshot | severity | status

| ID | Tool | Device | Steps | Expected | Actual | Screenshot | Severity | Status |
|----|------|--------|-------|----------|--------|------------|----------|--------|
| ISSUE-001 | Site nav | all | From home / pdf hub / barcode hub / blog, search for /barcode-billing-scanner/, /barcode-enhancer/, /document-scanner/ | Discoverable via navigation | Was not linked from crawl starts on old fork; RE-VERIFY on true tree (link crawl pending) | n/a | Medium | OPEN (pending true-tree re-verification) |
| ISSUE-002 | Footer | all | Investigated 404 on /user/qrendless/ | n/a | FALSE POSITIVE — href is external https://www.reddit.com/user/qrendless/ (PremiumFooter.tsx:357); crawl script misclassified external URLs as internal. No site bug. | n/a | — | CLOSED (invalid) |
