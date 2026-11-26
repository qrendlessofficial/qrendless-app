# 9 — calculator.net Parity Calculator Suite (134 New Calculators)

**Date:** 2026-11-26
**Scope:** Full same-to-same parity with calculator.net's calculator catalog — EXCLUDING the entire Fitness & Health section (owner instruction) and excluding tools the site already had (27 existing calculators + password/base64/URL generators already in the Generators family + Income Tax / Take-Home-Paycheck already covered by `/income-calculator/`).
**Safety contract honored:** zero changes to existing URLs, existing tool pages, SEO implementation, security headers, robots, sitemap logic, or any other tools. All changes are purely additive: new pages + additive registration entries.

---

## What was added

**134 new browser-based calculators** across three sections mirroring calculator.net:

- **Financial (60):** amortization, mortgage payoff, refinance, FHA, VA, home equity, HELOC, APR, house affordability, rent, rent-vs-buy, down payment, rental property, real estate, DTI ratio, cash-back-vs-low-interest, payment solver, personal/business/boat/student loans, college cost, repayment, debt consolidation, auto lease, equipment lease, interest (simple/compound/rate), savings, CD, bond, mutual fund, average return, IRR, payback period, PV, FV, investment, TVM finance solver, inflation, currency (dated static reference rates + editable override — CSP forbids external rate APIs by design), 401k, pension, Social Security (SSA claiming factors), annuity, annuity payout, Roth IRA, IRA, RMD (IRS Uniform Lifetime Table), marriage tax (2025 IRS brackets), estate tax, VAT, depreciation (SL/DB/SYD), margin, commission, budget, credit card, credit cards payoff (avalanche vs snowball), debt payoff.
- **Math (32):** random number (crypto-secure rejection sampling), percent error, exponent, log, ratio, root, LCM, GCF, factor, rounding (incl. banker's), scientific notation, big number (BigInt), number sequences, half-life, binary, hex, probability, mean/median/mode/range, permutation & combination, z-score (Abramowitz-Stegun erf), confidence interval (t-table + Wilson-Hilferty), sample size, matrix, triangle, right triangle, Pythagorean, circle, volume, surface area, area, slope, distance.
- **Other & daily life (42):** time, hours (timesheet), time zone (browser IANA database — real DST handling), time duration, day counter, day of week, grade, BTU, stair (IRC code checks), roofing, tile, mulch, gravel, height (mid-parental), density, mass, weight, speed, molarity, molecular weight (formula parser, ~40-element IUPAC table), GDP, voltage drop (NEC), resistor color code (4/5/6-band), Ohm's law, electricity cost, IP subnet (CIDR), bandwidth, roman numerals, dice roller (crypto), love calculator (deterministic, labeled as fun), bra size, shoe size conversion, golf handicap (WHS), sleep cycles, wind chill (NWS), heat index (NWS Rothfusz), dew point (Magnus), gas mileage, horsepower, engine HP (Hale/Fox), mileage, tire size (with to-scale SVG).

## Registration (all additive)

- `src/lib/route-config.ts`: 134 `UTILITY_ROUTES` entries → sitemap.xml auto-included (1,690 → 1,824 URLs, verified live).
- `src/lib/calculator-catalog.ts` (new): single source of truth for the suite.
- `src/lib/finance-math.ts` (new): shared financial math engine.
- `SiteNav.tsx` `CALCULATOR_TOOLS_NAV`: +134 (dropdown renders 161 items, scrolls within existing `max-h-[60vh] overflow-y-auto`).
- `PremiumFooter.tsx` calculators column: +134 `<li>` (footer expander handles growth; verified 161 items).
- `RelatedCalculatorTools.tsx` `ALL_CALCULATOR_TOOLS`: +134 (alphabetized; also added the previously-missing `unit-converter` entry).

## Verification performed (no fake testing)

1. **Lint:** 0 errors in all task files (remaining lint errors are the pre-existing baseline: generated `.prisma` files, build scripts, vendored jsQR, untouched tool clients).
2. **Route sweep:** all 134 URLs return HTTP 200 on the dev server, each with correct self-canonical, H1, FAQPage + SoftwareApplication JSON-LD. Zero duplicate `<title>`s across the suite.
3. **Math verification:** 19/19 independent assertions pass against textbook/published values (mortgage $300k/6.5%/30y = $1,896.20; APR-with-fees 6.625%; credit-card $5,000@18.9%@$150 = 48 months/$2,145.87; annuity PV $126,455.24; savings FV $44,266.61; bond premium $1,039.91; IRR 11.2823%; NPV@10% $3,605.07; CAGR 14.8698%; payback 3.25y; SL depreciation $9,000/yr; 2025 federal tax $45k taxable = $5,161.50; RMD@75 = $20,325.20).
4. **Browser (agent-browser):** amortization renders with exact values and live recompute ($250k@7.25% → $1,705.44, verified independently); calculators dropdown shows all 161 entries and scrolls; resistor/tire-size/credit-card render exact verified values incl. to-scale SVG; mobile (iPhone 14) renders with no horizontal overflow; zero page errors on all sampled pages across every category.
5. **Bug class fixed during audit:** missing sprite-icon imports (found by route sweep — `Percent` in 2 files, `Table` false-positives resolved against `@/components/ui/table`), 56 icon-as-element→component fixes (7 W2-A7 files), React Compiler lint fixes (setState-in-effect, memoization), apostrophe-escaping in generated data lines.

## Deliberate exclusions (per owner instruction)

- Entire **Fitness & Health** section of calculator.net.
- calculator.net tools already covered 1:1 by existing QREndless tools (scientific, fraction, percentage, statistics, standard deviation, age, date, time card, tip, discount, concrete, square footage, GPA, loan, mortgage, auto loan, compound interest, retirement, salary, sales tax, markup, quadratic, fuel cost, unit converter).
- Password generator / Base64 / URL encode (already in Generators).
- Income Tax + Take-Home-Paycheck (covered by `/income-calculator/` — no duplicate URL created).

No changes: URLs/routes of existing pages, SEO metadata of existing pages, robots.txt, `_headers`, security, backend functions, any QR/barcode/image/PDF tool.
