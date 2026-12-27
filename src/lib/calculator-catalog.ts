/**
 * Master catalog of the calculator.net-parity calculator suite (Nov 2026).
 *
 * This is the registration source for the 134 new calculators added to reach
 * full parity with calculator.net's non-Fitness&Health catalog:
 *  - Financial Calculators section (minus Income Tax / Take-Home-Paycheck,
 *    which /income-calculator/ already covers)
 *  - Math Calculators section
 *  - Other Calculators section (minus password/base64/url tools already in
 *    Generators, and the entire Fitness & Health section which is intentionally
 *    excluded from this update)
 *
 * Consumers:
 *  - scripts/patch-calculator-registry.ts (writes UTILITY_ROUTES entries)
 *  - SiteNav CALCULATOR_TOOLS_NAV, PremiumFooter calculators column,
 *    RelatedCalculatorTools ALL_CALCULATOR_TOOLS (additive patches)
 */

import type { LucideIcon } from 'lucide-react';
import {
  Table2, TrendingDown, Home, Building2, Scale, House, RefreshCw, Warehouse, BadgePercent,
  Landmark, Shield, Wallet, PiggyBank, ArrowLeftRight, Car, Coins, TrendingUp, Calculator,
  Percent, Banknote, DollarSign, Archive, ScrollText, Boxes, BarChart3, LineChart, Hourglass,
  ArrowUp, Briefcase, Award, Users, Repeat, CalendarDays, ShieldCheck, FileText, Receipt, ArrowRightLeft,
  Activity, CreditCard, CalendarRange, Merge, RefreshCcw, GraduationCap, BookOpen, Stamp,
  Factory, Building, ClipboardList, Shuffle, PercentCircle, FunctionSquare, Sigma, Divide,
  SplitSquareHorizontal, Spline, Combine, GitCompare, Grid3X3, CircleDot, Type, Hash,
  ListOrdered, Atom, Binary, Code2, Sparkles, Columns2, Gauge, SlidersHorizontal, Scan,
  Shapes, Ruler, Square, Circle, Package, Layers, Crop, Route, MapPin, Clock, Cloud, Globe,
  Thermometer, MoveVertical, HardHat, LayoutGrid, Leaf, Truck, Maximize2, Beaker, Weight,
  Zap, FlaskConical, Pipette, Languages, Network, Wifi, Lightbulb, ShoppingBag,
  Moon, Sun, Droplets, Fuel, Settings, Wrench, Gamepad2, Sliders,
} from '@/components/shared/sprite-icons';

export interface CatalogEntry {
  slug: string;
  name: string;
  category: 'financial' | 'math' | 'other';
  icon: LucideIcon;
  priority: number;
  blurb: string;
}

export const NEW_CALCULATORS: CatalogEntry[] = [
  // ── FINANCIAL — mortgage & housing ──
  { slug: 'amortization-calculator', name: 'Amortization Calculator', category: 'financial', icon: Table2, priority: 0.9, blurb: 'Full payment-by-payment schedule showing interest vs principal split every month.' },
  { slug: 'mortgage-payoff-calculator', name: 'Mortgage Payoff Calculator', category: 'financial', icon: TrendingDown, priority: 0.9, blurb: 'See how extra monthly payments pay off your mortgage years early and cut total interest.' },
  { slug: 'mortgage-calculator-uk', name: 'UK Mortgage Calculator', category: 'financial', icon: House, priority: 0.7, blurb: 'Repayment or interest-only in pounds — monthly payment, LTV, and balance over the term.' },
  { slug: 'canadian-mortgage-calculator', name: 'Canadian Mortgage Calculator', category: 'financial', icon: Building2, priority: 0.7, blurb: 'Semi-annual compounding done right, accelerated bi-weekly payoff, minimum down payment bands.' },
  { slug: 'house-affordability-calculator', name: 'House Affordability Calculator', category: 'financial', icon: Home, priority: 0.9, blurb: 'Work out the home price you can afford from income, debts, down payment and rates.' },
  { slug: 'rent-calculator', name: 'Rent Calculator', category: 'financial', icon: Building2, priority: 0.8, blurb: 'How much rent you can afford based on income and the 30% rent-to-income guideline.' },
  { slug: 'debt-ratio-calculator', name: 'Debt-to-Income Ratio Calculator', category: 'financial', icon: Scale, priority: 0.8, blurb: 'Front-end and back-end DTI ratios that lenders use for mortgage approval.' },
  { slug: 'real-estate-calculator', name: 'Real Estate Calculator', category: 'financial', icon: House, priority: 0.8, blurb: 'Full buy-and-hold deal analysis: cash flow, cap rate, cash-on-cash return.' },
  { slug: 'refinance-calculator', name: 'Refinance Calculator', category: 'financial', icon: RefreshCw, priority: 0.9, blurb: 'Compare your current loan to a refinanced one — savings, break-even months.' },
  { slug: 'rental-property-calculator', name: 'Rental Property Calculator', category: 'financial', icon: Warehouse, priority: 0.8, blurb: 'Rental investment returns: NOI, cap rate, cash-on-cash, and monthly cash flow.' },
  { slug: 'apr-calculator', name: 'APR Calculator', category: 'financial', icon: BadgePercent, priority: 0.8, blurb: 'True APR including lender fees — the real yearly cost of a loan.' },
  { slug: 'fha-loan-calculator', name: 'FHA Loan Calculator', category: 'financial', icon: Landmark, priority: 0.8, blurb: 'FHA mortgage payment with MIP, upfront UFMIP, taxes and insurance.' },
  { slug: 'va-mortgage-calculator', name: 'VA Mortgage Calculator', category: 'financial', icon: Shield, priority: 0.8, blurb: 'VA loan payment with funding fee by down payment and first/subsequent use.' },
  { slug: 'home-equity-loan-calculator', name: 'Home Equity Loan Calculator', category: 'financial', icon: Home, priority: 0.8, blurb: 'Available equity, LTV limit, and the payment on a fixed home equity loan.' },
  { slug: 'heloc-calculator', name: 'HELOC Calculator', category: 'financial', icon: Wallet, priority: 0.8, blurb: 'HELOC draw limit, interest-only payment, and amortizing repayment payment.' },
  { slug: 'down-payment-calculator', name: 'Down Payment Calculator', category: 'financial', icon: PiggyBank, priority: 0.8, blurb: 'Down payment savings plan and how it changes your loan, PMI and payment.' },
  { slug: 'rent-vs-buy-calculator', name: 'Rent vs. Buy Calculator', category: 'financial', icon: ArrowLeftRight, priority: 0.9, blurb: 'Side-by-side net cost of renting vs owning over your time horizon.' },

  // ── FINANCIAL — loans & credit ──
  { slug: 'auto-lease-calculator', name: 'Auto Lease Calculator', category: 'financial', icon: Car, priority: 0.8, blurb: 'Lease payment from MSRP, cap cost, residual, money factor and fees.' },
  { slug: 'payment-calculator', name: 'Payment Calculator', category: 'financial', icon: Receipt, priority: 0.9, blurb: 'Fixed-term or fixed-payment loan solver — enter any three, get the fourth.' },
  { slug: 'personal-loan-calculator', name: 'Personal Loan Calculator', category: 'financial', icon: Banknote, priority: 0.8, blurb: 'Personal loan payment, total interest, and payoff schedule.' },
  { slug: 'business-loan-calculator', name: 'Business Loan Calculator', category: 'financial', icon: Building, priority: 0.8, blurb: 'Business loan payment, total cost and amortization for any term and rate.' },
  { slug: 'boat-loan-calculator', name: 'Boat Loan Calculator', category: 'financial', icon: Car, priority: 0.7, blurb: 'Boat loan payment, total interest and payoff schedule, 10-20 year terms.' },
  { slug: 'student-loan-calculator', name: 'Student Loan Calculator', category: 'financial', icon: GraduationCap, priority: 0.8, blurb: 'Student loan payment, payoff timeline and interest with extra payments.' },
  { slug: 'college-cost-calculator', name: 'College Cost Calculator', category: 'financial', icon: BookOpen, priority: 0.7, blurb: 'Future college cost with tuition inflation, savings plan and family contribution.' },
  { slug: 'repayment-calculator', name: 'Repayment Calculator', category: 'financial', icon: RefreshCcw, priority: 0.7, blurb: 'Fixed or graduated loan repayment plans — compare total cost of each.' },
  { slug: 'debt-consolidation-calculator', name: 'Debt Consolidation Calculator', category: 'financial', icon: Merge, priority: 0.8, blurb: 'Combine multiple debts into one loan — see the real monthly and total savings.' },
  { slug: 'credit-card-calculator', name: 'Credit Card Calculator', category: 'financial', icon: CreditCard, priority: 0.9, blurb: 'Fixed vs minimum payment payoff — months and interest for each strategy.' },
  { slug: 'credit-card-payoff-calculator', name: 'Credit Cards Payoff Calculator', category: 'financial', icon: CalendarRange, priority: 0.8, blurb: 'Snowball vs avalanche payoff across multiple cards with a fixed monthly budget.' },
  { slug: 'debt-payoff-calculator', name: 'Debt Payoff Calculator', category: 'financial', icon: TrendingDown, priority: 0.8, blurb: 'How long to be debt-free with a fixed payment, and what extra saves.' },
  { slug: 'lease-calculator', name: 'Lease Calculator', category: 'financial', icon: ClipboardList, priority: 0.7, blurb: 'Equipment/asset lease payment from value, residual, rate and term.' },
  { slug: 'cash-back-or-low-interest-calculator', name: 'Cash Back or Low Interest Calculator', category: 'financial', icon: BadgePercent, priority: 0.7, blurb: 'Compare a cash-back rebate against a lower APR over how long you keep the loan.' },

  // ── FINANCIAL — interest & investing ──
  { slug: 'interest-calculator', name: 'Interest Calculator', category: 'financial', icon: Coins, priority: 0.8, blurb: 'Simple vs compound interest side-by-side at any compounding frequency.' },
  { slug: 'simple-interest-calculator', name: 'Simple Interest Calculator', category: 'financial', icon: DollarSign, priority: 0.8, blurb: 'I = P·r·t — interest, total amount, and daily/weekly/monthly breakdown.' },
  { slug: 'interest-rate-calculator', name: 'Interest Rate Calculator', category: 'financial', icon: Percent, priority: 0.8, blurb: 'Solve the unknown interest rate from principal, time and final amount.' },
  { slug: 'savings-calculator', name: 'Savings Calculator', category: 'financial', icon: PiggyBank, priority: 0.9, blurb: 'Grow a starting balance plus regular contributions into a future nest egg.' },
  { slug: 'cd-calculator', name: 'CD Calculator', category: 'financial', icon: Archive, priority: 0.8, blurb: 'Certificate of deposit maturity value and APY comparison at renewal.' },
  { slug: 'bond-calculator', name: 'Bond Calculator', category: 'financial', icon: ScrollText, priority: 0.7, blurb: 'Bond price from face value, coupon, yield and maturity — premium/discount.' },
  { slug: 'mutual-fund-calculator', name: 'Mutual Fund Calculator', category: 'financial', icon: Boxes, priority: 0.8, blurb: 'Lump sum plus SIP-style contributions with returns and expense drag.' },
  { slug: 'average-return-calculator', name: 'Average Return Calculator', category: 'financial', icon: BarChart3, priority: 0.7, blurb: 'Arithmetic mean return and geometric (CAGR) return from yearly returns.' },
  { slug: 'irr-calculator', name: 'IRR Calculator', category: 'financial', icon: LineChart, priority: 0.8, blurb: 'Internal rate of return for any cashflow series, with NPV cross-check.' },
  { slug: 'payback-period-calculator', name: 'Payback Period Calculator', category: 'financial', icon: Hourglass, priority: 0.7, blurb: 'How many years an investment takes to repay its initial cost.' },
  { slug: 'present-value-calculator', name: 'Present Value Calculator', category: 'financial', icon: Coins, priority: 0.8, blurb: 'What a future amount or payment stream is worth in today\'s dollars.' },
  { slug: 'future-value-calculator', name: 'Future Value Calculator', category: 'financial', icon: ArrowUp, priority: 0.8, blurb: 'FV of a lump sum, periodic payments, or both combined.' },
  { slug: 'investment-calculator', name: 'Investment Calculator', category: 'financial', icon: TrendingUp, priority: 0.9, blurb: 'Investment growth with contributions, rate, duration and compounding choice.' },
  { slug: 'finance-calculator', name: 'Finance Calculator', category: 'financial', icon: Calculator, priority: 0.8, blurb: 'TVM solver — enter any four of FV, PV, PMT, periods, rate and get the fifth.' },
  { slug: 'inflation-calculator', name: 'Inflation Calculator', category: 'financial', icon: Activity, priority: 0.8, blurb: 'Purchasing power over time and the rate needed to hit a target price.' },
  { slug: 'currency-calculator', name: 'Currency Calculator', category: 'financial', icon: ArrowRightLeft, priority: 0.8, blurb: 'Convert between 20+ major currencies with editable reference rates.' },

  // ── FINANCIAL — retirement ──
  { slug: '401k-calculator', name: '401K Calculator', category: 'financial', icon: Briefcase, priority: 0.8, blurb: '401(k) balance at retirement with match, growth and contribution increases.' },
  { slug: 'pension-calculator', name: 'Pension Calculator', category: 'financial', icon: Award, priority: 0.7, blurb: 'Annual pension from final average salary, years of service and multiplier.' },
  { slug: 'social-security-calculator', name: 'Social Security Calculator', category: 'financial', icon: Users, priority: 0.8, blurb: 'Benefit by claiming age 62-70 and the break-even age between strategies.' },
  { slug: 'annuity-calculator', name: 'Annuity Calculator', category: 'financial', icon: Repeat, priority: 0.7, blurb: 'Present value of an annuity, or the payout a lump sum can sustain.' },
  { slug: 'annuity-payout-calculator', name: 'Annuity Payout Calculator', category: 'financial', icon: CalendarDays, priority: 0.7, blurb: 'Fixed-period or lifetime-style periodic payout from a balance and rate.' },
  { slug: 'roth-ira-calculator', name: 'Roth IRA Calculator', category: 'financial', icon: ShieldCheck, priority: 0.8, blurb: 'Roth IRA growth with contributions — and Roth vs traditional after-tax compare.' },
  { slug: 'ira-calculator', name: 'IRA Calculator', category: 'financial', icon: Landmark, priority: 0.7, blurb: 'Traditional IRA growth, tax-deferred advantage, and required payouts.' },
  { slug: 'rmd-calculator', name: 'RMD Calculator', category: 'financial', icon: Table2, priority: 0.7, blurb: 'Required minimum distribution using the IRS Uniform Lifetime Table.' },

  // ── FINANCIAL — tax & business ──
  { slug: 'estate-tax-calculator', name: 'Estate Tax Calculator', category: 'financial', icon: FileText, priority: 0.7, blurb: 'Gross estate minus debts and exemption — federal estate tax estimate.' },
  { slug: 'vat-calculator', name: 'VAT Calculator', category: 'financial', icon: Stamp, priority: 0.8, blurb: 'Add or remove VAT at any rate — gross, net, and the VAT portion.' },
  { slug: 'depreciation-calculator', name: 'Depreciation Calculator', category: 'financial', icon: Factory, priority: 0.7, blurb: 'Straight-line, declining balance, or sum-of-years-digits year by year.' },
  { slug: 'margin-calculator', name: 'Margin Calculator', category: 'financial', icon: Scale, priority: 0.8, blurb: 'Gross margin from cost and revenue — plus markup and profit per unit.' },
  { slug: 'commission-calculator', name: 'Commission Calculator', category: 'financial', icon: ShoppingBag, priority: 0.7, blurb: 'Base plus percent commission, tiered rates, and net payout.' },
  { slug: 'budget-calculator', name: 'Budget Calculator', category: 'financial', icon: Wallet, priority: 0.9, blurb: '50/30/20 budget from take-home pay with line-by-line allocation.' },

  // ── MATH ──
  { slug: 'random-number-generator', name: 'Random Number Generator', category: 'math', icon: Shuffle, priority: 0.8, blurb: 'Random integers in any range, with unique-mode, quantity and digit options.' },
  { slug: 'percent-error-calculator', name: 'Percent Error Calculator', category: 'math', icon: PercentCircle, priority: 0.7, blurb: 'Percent error between observed and true values, absolute and signed.' },
  { slug: 'exponent-calculator', name: 'Exponent Calculator', category: 'math', icon: FunctionSquare, priority: 0.7, blurb: 'Base raised to any power — including negative and fractional exponents.' },
  { slug: 'log-calculator', name: 'Log Calculator', category: 'math', icon: Sigma, priority: 0.7, blurb: 'Logarithm in any base — ln, log10, log2, or custom.' },
  { slug: 'ratio-calculator', name: 'Ratio Calculator', category: 'math', icon: SplitSquareHorizontal, priority: 0.7, blurb: 'Solve the missing value in a proportion A:B = C:D and simplify ratios.' },
  { slug: 'root-calculator', name: 'Root Calculator', category: 'math', icon: Spline, priority: 0.7, blurb: 'Square, cube, or any nth root of a number, with decimal precision.' },
  { slug: 'lcm-calculator', name: 'Least Common Multiple Calculator', category: 'math', icon: Combine, priority: 0.7, blurb: 'LCM of two or more numbers with the step-by-step prime factorization.' },
  { slug: 'gcf-calculator', name: 'Greatest Common Factor Calculator', category: 'math', icon: GitCompare, priority: 0.7, blurb: 'GCF/HCF of two or more numbers via Euclidean algorithm, with factors shown.' },
  { slug: 'factor-calculator', name: 'Factor Calculator', category: 'math', icon: Grid3X3, priority: 0.7, blurb: 'All factors of a number, prime factorization, and factor pairs.' },
  { slug: 'rounding-calculator', name: 'Rounding Calculator', category: 'math', icon: CircleDot, priority: 0.7, blurb: 'Round to any decimal place or significant figure — up, down, nearest, half-even.' },
  { slug: 'scientific-notation-calculator', name: 'Scientific Notation Calculator', category: 'math', icon: Type, priority: 0.7, blurb: 'Convert between decimal and a×10^b notation, and multiply/divide in notation.' },
  { slug: 'big-number-calculator', name: 'Big Number Calculator', category: 'math', icon: Hash, priority: 0.7, blurb: 'Exact arithmetic on arbitrarily large integers — add, subtract, multiply, divide.' },
  { slug: 'number-sequence-calculator', name: 'Number Sequence Calculator', category: 'math', icon: ListOrdered, priority: 0.7, blurb: 'Arithmetic, geometric, Fibonacci-style sequences — nth term and partial sums.' },
  { slug: 'half-life-calculator', name: 'Half-Life Calculator', category: 'math', icon: Atom, priority: 0.7, blurb: 'Solve any missing half-life variable — remaining amount, time, or half-life.' },
  { slug: 'binary-calculator', name: 'Binary Calculator', category: 'math', icon: Binary, priority: 0.7, blurb: 'Add, subtract, multiply, divide binary numbers — with hex/decimal conversions.' },
  { slug: 'hex-calculator', name: 'Hex Calculator', category: 'math', icon: Code2, priority: 0.7, blurb: 'Hexadecimal arithmetic and conversion to decimal, binary and octal.' },
  { slug: 'probability-calculator', name: 'Probability Calculator', category: 'math', icon: Sparkles, priority: 0.7, blurb: 'Single/double event probabilities, odds, and card/dice scenarios.' },
  { slug: 'mean-median-mode-calculator', name: 'Mean, Median, Mode, Range Calculator', category: 'math', icon: BarChart3, priority: 0.7, blurb: 'Full summary statistics for a data set — mean, median, mode, range, count, sum.' },
  { slug: 'permutation-combination-calculator', name: 'Permutation and Combination Calculator', category: 'math', icon: Columns2, priority: 0.7, blurb: 'nPr and nCr with the formula and step-by-step working shown.' },
  { slug: 'long-division-calculator', name: 'Long Division Calculator', category: 'math', icon: Divide, priority: 0.6, blurb: 'Digit-by-digit long division work shown, with remainder and decimal modes.' },
  { slug: 'p-value-calculator', name: 'P-Value Calculator', category: 'math', icon: PercentCircle, priority: 0.6, blurb: 'P-values from z, t, or chi-square statistics with a shaded distribution chart.' },
  { slug: 'z-score-calculator', name: 'Z-score Calculator', category: 'math', icon: Gauge, priority: 0.7, blurb: 'Raw score → z-score, with probability above/below from the standard normal.' },
  { slug: 'confidence-interval-calculator', name: 'Confidence Interval Calculator', category: 'math', icon: SlidersHorizontal, priority: 0.7, blurb: 'CI for a mean (z or t) and for a proportion, at 90/95/99% confidence.' },
  { slug: 'sample-size-calculator', name: 'Sample Size Calculator', category: 'math', icon: Scan, priority: 0.7, blurb: 'Required sample size for means or proportions at your margin of error.' },
  { slug: 'matrix-calculator', name: 'Matrix Calculator', category: 'math', icon: Sliders, priority: 0.7, blurb: '2×2 and 3×3 matrix operations: determinant, inverse, multiply, add, transpose.' },
  { slug: 'triangle-calculator', name: 'Triangle Calculator', category: 'math', icon: Shapes, priority: 0.7, blurb: 'Solve any triangle from three knowns — angles, sides, area, perimeter.' },
  { slug: 'right-triangle-calculator', name: 'Right Triangle Calculator', category: 'math', icon: Ruler, priority: 0.7, blurb: 'Right triangle solver — legs, hypotenuse, angles, area from any two knowns.' },
  { slug: 'pythagorean-theorem-calculator', name: 'Pythagorean Theorem Calculator', category: 'math', icon: Square, priority: 0.7, blurb: 'a² + b² = c² — solve any missing side and see the check.' },
  { slug: 'circle-calculator', name: 'Circle Calculator', category: 'math', icon: Circle, priority: 0.7, blurb: 'Radius, diameter, circumference and area — enter any one, get all four.' },
  { slug: 'volume-calculator', name: 'Volume Calculator', category: 'math', icon: Package, priority: 0.8, blurb: 'Volume of 8 solids: cube, box, cylinder, cone, sphere, pyramid, and more.' },
  { slug: 'surface-area-calculator', name: 'Surface Area Calculator', category: 'math', icon: Layers, priority: 0.7, blurb: 'Total surface area of boxes, cylinders, spheres, cones and pyramids.' },
  { slug: 'area-calculator', name: 'Area Calculator', category: 'math', icon: Crop, priority: 0.7, blurb: 'Area of 2D shapes — square, rectangle, triangle, circle, trapezoid, more.' },
  { slug: 'slope-calculator', name: 'Slope Calculator', category: 'math', icon: TrendingUp, priority: 0.7, blurb: 'Slope from two points or point+angle — with distance, angle, and equation.' },
  { slug: 'distance-calculator', name: 'Distance Calculator', category: 'math', icon: MapPin, priority: 0.7, blurb: '2D/3D Euclidean distance between points, with the formula shown.' },

  // ── OTHER — time ──
  { slug: 'time-calculator', name: 'Time Calculator', category: 'other', icon: Clock, priority: 0.7, blurb: 'Add or subtract days, hours, minutes, seconds — mixed-unit time math.' },
  { slug: 'hours-calculator', name: 'Hours Calculator', category: 'other', icon: Hourglass, priority: 0.8, blurb: 'Timesheet hours between clock in/out times, with break deduction.' },
  { slug: 'time-zone-calculator', name: 'Time Zone Calculator', category: 'other', icon: Globe, priority: 0.7, blurb: 'Convert a time across world time zones using your browser\'s own tz database.' },
  { slug: 'time-duration-calculator', name: 'Time Duration Calculator', category: 'other', icon: CalendarRange, priority: 0.7, blurb: 'Duration between two dates/times in every unit simultaneously.' },
  { slug: 'day-counter', name: 'Day Counter', category: 'other', icon: CalendarDays, priority: 0.7, blurb: 'Count days, weekdays and weekends between two dates.' },
  { slug: 'day-of-the-week-calculator', name: 'Day of the Week Calculator', category: 'other', icon: CalendarDays, priority: 0.6, blurb: 'What day of the week any date falls on, past or future.' },
  { slug: 'grade-calculator', name: 'Grade Calculator', category: 'other', icon: Award, priority: 0.7, blurb: 'Weighted grade from assignments plus the final-exam grade you need.' },

  // ── OTHER — construction & home ──
  { slug: 'btu-calculator', name: 'BTU Calculator', category: 'other', icon: Thermometer, priority: 0.7, blurb: 'Air conditioner/heater size in BTU from room size, insulation and climate.' },
  { slug: 'stair-calculator', name: 'Stair Calculator', category: 'other', icon: MoveVertical, priority: 0.7, blurb: 'Riser, run, stringer length and stair angle to building-code geometry.' },
  { slug: 'roofing-calculator', name: 'Roofing Calculator', category: 'other', icon: HardHat, priority: 0.7, blurb: 'Roof area with pitch, squares of shingles, bundles and waste allowance.' },
  { slug: 'tile-calculator', name: 'Tile Calculator', category: 'other', icon: LayoutGrid, priority: 0.7, blurb: 'Tiles needed for a floor/wall with layout pattern and cut waste.' },
  { slug: 'mulch-calculator', name: 'Mulch Calculator', category: 'other', icon: Leaf, priority: 0.6, blurb: 'Mulch volume in cubic yards and bags for any bed size and depth.' },
  { slug: 'gravel-calculator', name: 'Gravel Calculator', category: 'other', icon: Truck, priority: 0.6, blurb: 'Gravel tonnage and cubic yards for driveways and paths by depth.' },
  { slug: 'height-calculator', name: 'Height Calculator', category: 'other', icon: Maximize2, priority: 0.6, blurb: 'Predict child height from parents\' heights (mid-parental method).' },

  // ── OTHER — science & physics ──
  { slug: 'density-calculator', name: 'Density Calculator', category: 'other', icon: Beaker, priority: 0.7, blurb: 'Density, mass or volume — solve any variable of ρ = m/V.' },
  { slug: 'mass-calculator', name: 'Mass Calculator', category: 'other', icon: Weight, priority: 0.6, blurb: 'Mass from density and volume across common material densities.' },
  { slug: 'weight-calculator', name: 'Weight Calculator', category: 'other', icon: Scale, priority: 0.6, blurb: 'Weight from mass and gravity — Earth, Moon, Mars and other bodies.' },
  { slug: 'speed-calculator', name: 'Speed Calculator', category: 'other', icon: Zap, priority: 0.7, blurb: 'Speed, distance or time — solve any variable, multi-unit result.' },
  { slug: 'molarity-calculator', name: 'Molarity Calculator', category: 'other', icon: FlaskConical, priority: 0.6, blurb: 'Molarity from mass, molar mass and volume — plus dilution M1V1=M2V2.' },
  { slug: 'molecular-weight-calculator', name: 'Molecular Weight Calculator', category: 'other', icon: Pipette, priority: 0.6, blurb: 'Molecular weight from a chemical formula like H2O or Ca(OH)2.' },
  { slug: 'gdp-calculator', name: 'GDP Calculator', category: 'other', icon: Activity, priority: 0.6, blurb: 'GDP by expenditure approach: C + I + G + (X − M), with growth rate.' },

  // ── OTHER — electrical & digital ──
  { slug: 'voltage-drop-calculator', name: 'Voltage Drop Calculator', category: 'other', icon: Zap, priority: 0.6, blurb: 'Voltage drop over wire run — copper/aluminum, AWG, single/three phase.' },
  { slug: 'resistor-calculator', name: 'Resistor Color Code Calculator', category: 'other', icon: Sliders, priority: 0.6, blurb: '4/5/6-band resistor value, tolerance and temperature coefficient.' },
  { slug: 'ohms-law-calculator', name: 'Ohm\'s Law Calculator', category: 'other', icon: Gauge, priority: 0.7, blurb: 'V, I, R or power — enter any two, get the other two.' },
  { slug: 'electricity-calculator', name: 'Electricity Calculator', category: 'other', icon: Lightbulb, priority: 0.7, blurb: 'Appliance energy cost from wattage, hours and your kWh rate.' },
  { slug: 'ip-subnet-calculator', name: 'IP Subnet Calculator', category: 'other', icon: Network, priority: 0.7, blurb: 'Network, broadcast, mask, wildcard, host range and count for any CIDR.' },
  { slug: 'bandwidth-calculator', name: 'Bandwidth Calculator', category: 'other', icon: Wifi, priority: 0.6, blurb: 'Download time and required bandwidth for any file size and duration.' },

  // ── OTHER — converters & fun ──
  { slug: 'roman-numeral-converter', name: 'Roman Numeral Converter', category: 'other', icon: Languages, priority: 0.6, blurb: 'Roman numerals to numbers and back, both directions instantly.' },
  { slug: 'dice-roller', name: 'Dice Roller', category: 'other', icon: Gamepad2, priority: 0.6, blurb: 'Roll any number of dice with any sides — d4, d6, d8, d10, d12, d20, d100.' },
  { slug: 'shoe-size-conversion', name: 'Shoe Size Conversion', category: 'other', icon: ShoppingBag, priority: 0.6, blurb: 'Convert shoe sizes across US, UK, EU and centimeter measurements.' },
  { slug: 'golf-handicap-calculator', name: 'Golf Handicap Calculator', category: 'other', icon: CircleDot, priority: 0.6, blurb: 'Handicap index from recent rounds using the WHS course-rating formula.' },
  { slug: 'sleep-calculator', name: 'Sleep Calculator', category: 'other', icon: Moon, priority: 0.7, blurb: 'Bedtimes or wake times around 90-minute sleep cycles.' },
  { slug: 'wind-chill-calculator', name: 'Wind Chill Calculator', category: 'other', icon: Cloud, priority: 0.6, blurb: 'NWS wind chill from temperature and wind speed, frostbite risk times.' },
  { slug: 'heat-index-calculator', name: 'Heat Index Calculator', category: 'other', icon: Sun, priority: 0.6, blurb: 'NWS heat index from temperature and humidity, with risk bands.' },
  { slug: 'dew-point-calculator', name: 'Dew Point Calculator', category: 'other', icon: Droplets, priority: 0.6, blurb: 'Dew point from temperature and humidity — comfort classification.' },
  { slug: 'gas-mileage-calculator', name: 'Gas Mileage Calculator', category: 'other', icon: Fuel, priority: 0.7, blurb: 'Real MPG from fill-up records, plus cost per mile and comparisons.' },
  { slug: 'horsepower-calculator', name: 'Horsepower Calculator', category: 'other', icon: Settings, priority: 0.6, blurb: 'HP from torque & RPM, or from force & velocity — multiple methods.' },
  { slug: 'engine-horsepower-calculator', name: 'Engine Horsepower Calculator', category: 'other', icon: Wrench, priority: 0.6, blurb: 'Engine HP from quarter-mile ET or trap speed — the racer\'s method.' },
  { slug: 'mileage-calculator', name: 'Mileage Calculator', category: 'other', icon: Route, priority: 0.6, blurb: 'Trip distance, fuel used, cost, and reimbursement at IRS-style rates.' },
  { slug: 'tire-size-calculator', name: 'Tire Size Calculator', category: 'other', icon: Circle, priority: 0.6, blurb: 'Tire dimensions from metric size and speedometer error vs stock tires.' },
];

export const NEW_CALCULATORS_BY_CATEGORY = {
  financial: NEW_CALCULATORS.filter((c) => c.category === 'financial'),
  math: NEW_CALCULATORS.filter((c) => c.category === 'math'),
  other: NEW_CALCULATORS.filter((c) => c.category === 'other'),
};

export const NEW_CALCULATOR_COUNT = NEW_CALCULATORS.length;
