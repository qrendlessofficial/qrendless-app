/**
 * RelatedCalculatorTools — shared grid of ALL 160 calculator tools.
 *
 * Renders the canonical "Related Calculator Tools" section that appears at the
 * bottom of every calculator tool page. Each tool is shown as a Card with
 * icon + title + one-line subtitle, matching the RelatedBarcodeTools layout.
 *
 * Usage:
 *   <RelatedCalculatorTools currentHref="/mortgage-calculator/" />
 *
 * The current page is excluded so the grid never links back to itself.
 * The list is alphabetised by tool label for a stable, predictable order.
 */

import {
  Calendar,
  Car,
  Calculator,
  HeartPulse,
  Hash,
  TrendingUp,
  Building,
  CalendarDays,
  Percent,
  Divide,
  Fuel,
  GraduationCap,
  Wallet,
  Landmark,
  Tag,
  Home,
  PercentCircle,
  FunctionSquare,
  PiggyBank,
  LineChart,
  Banknote,
  Receipt,
  FlaskConical,
  Ruler,
  BarChart3,
  Clock,
  Utensils,
  Activity,
  Archive,
  ArrowLeftRight,
  ArrowRightLeft,
  ArrowUp,
  Atom,
  Award,
  BadgePercent,
  Beaker,
  Binary,
  BookOpen,
  Boxes,
  Briefcase,
  Building2,
  CalendarRange,
  Circle,
  CircleDot,
  ClipboardList,
  Cloud,
  Code2,
  Coins,
  Columns2,
  Combine,
  CreditCard,
  Crop,
  DollarSign,
  Droplets,
  Factory,
  FileText,
  Gamepad2,
  Gauge,
  GitCompare,
  Globe,
  Grid3X3,
  HardHat,
  Hourglass,
  House,
  Languages,
  Layers,
  LayoutGrid,
  Leaf,
  Lightbulb,
  ListOrdered,
  MapPin,
  Maximize2,
  Merge,
  Moon,
  MoveVertical,
  Network,
  Package,
  Pipette,
  RefreshCcw,
  RefreshCw,
  Repeat,
  Route,
  Scale,
  Scan,
  ScrollText,
  Settings,
  Shapes,
  Shield,
  ShieldCheck,
  ShoppingBag,
  Shuffle,
  Sigma,
  Sliders,
  SlidersHorizontal,
  Sparkles,
  Spline,
  SplitSquareHorizontal,
  Square,
  Stamp,
  Sun,
  Table2,
  Thermometer,
  TrendingDown,
  Truck,
  Type,
  Users,
  Warehouse,
  Weight,
  Wifi,
  Wrench,
  Zap,

} from '@/components/shared/sprite-icons';
import { Card, CardContent } from '@/components/ui/card';
import ToolMoreNav from '@/components/shared/ToolMoreNav';
import type { LucideIcon } from 'lucide-react';

export type CalculatorTool = {
  href: string;
  /** Short label shown on the card title (e.g. "Mortgage Calculator"). */
  label: string;
  /** Lucide icon component. */
  icon: LucideIcon;
  /** One-line subtitle shown under the title. */
  subtitle: string;
};

/**
 * Canonical, alphabetised list of ALL 160 calculator tools.
 * Order: alphabetised by `label` (Age Calculator first, Tip Calculator last).
 */
export const ALL_CALCULATOR_TOOLS: CalculatorTool[] = [

  { href: '/401k-calculator/', label: '401K Calculator', icon: Briefcase, subtitle: '401(k) balance at retirement with match, growth and…' },
  { href: '/age-calculator/', label: 'Age Calculator', icon: Calendar, subtitle: 'Calculate age from birthdate' },
  { href: '/amortization-calculator/', label: 'Amortization Calculator', icon: Table2, subtitle: 'Full payment-by-payment schedule showing interest vs…' },
  { href: '/annuity-calculator/', label: 'Annuity Calculator', icon: Repeat, subtitle: 'Present value of an annuity, or the payout a lump sum…' },
  { href: '/annuity-payout-calculator/', label: 'Annuity Payout Calculator', icon: CalendarDays, subtitle: 'Fixed-period or lifetime-style periodic payout from a…' },
  { href: '/apr-calculator/', label: 'APR Calculator', icon: BadgePercent, subtitle: 'True APR including lender fees — the real yearly cost…' },
  { href: '/area-calculator/', label: 'Area Calculator', icon: Crop, subtitle: 'Area of 2D shapes — square, rectangle, triangle,…' },
  { href: '/auto-lease-calculator/', label: 'Auto Lease Calculator', icon: Car, subtitle: 'Lease payment from MSRP, cap cost, residual, money…' },
  { href: '/auto-loan-calculator/', label: 'Auto Loan Calculator', icon: Car, subtitle: 'Estimate monthly car payments' },
  { href: '/average-return-calculator/', label: 'Average Return Calculator', icon: BarChart3, subtitle: 'Arithmetic mean return and geometric (CAGR) return from…' },
  { href: '/bandwidth-calculator/', label: 'Bandwidth Calculator', icon: Wifi, subtitle: 'Download time and required bandwidth for any file size…' },
  { href: '/basic-calculator/', label: 'Basic Calculator', icon: Calculator, subtitle: 'Simple arithmetic calculator' },
  { href: '/big-number-calculator/', label: 'Big Number Calculator', icon: Hash, subtitle: 'Exact arithmetic on arbitrarily large integers — add,…' },
  { href: '/binary-calculator/', label: 'Binary Calculator', icon: Binary, subtitle: 'Add, subtract, multiply, divide binary numbers — with…' },
  { href: '/bmi-calculator/', label: 'BMI Calculator', icon: HeartPulse, subtitle: 'Body Mass Index from height & weight' },
  { href: '/boat-loan-calculator/', label: 'Boat Loan Calculator', icon: Car, subtitle: 'Boat loan payment, total interest and payoff schedule,…' },
  { href: '/bond-calculator/', label: 'Bond Calculator', icon: ScrollText, subtitle: 'Bond price from face value, coupon, yield and maturity…' },
  { href: '/btu-calculator/', label: 'BTU Calculator', icon: Thermometer, subtitle: 'Air conditioner/heater size in BTU from room size,…' },
  { href: '/budget-calculator/', label: 'Budget Calculator', icon: Wallet, subtitle: '50/30/20 budget from take-home pay with line-by-line…' },
  { href: '/business-loan-calculator/', label: 'Business Loan Calculator', icon: Building, subtitle: 'Business loan payment, total cost and amortization for…' },
  { href: '/canadian-mortgage-calculator/', label: 'Canadian Mortgage Calculator', icon: Building2, subtitle: 'Semi-annual compounding, accelerated bi-weekly — Canadian…' },
  { href: '/cash-back-or-low-interest-calculator/', label: 'Cash Back or Low Interest Calculator', icon: BadgePercent, subtitle: 'Compare a cash-back rebate against a lower APR over how…' },
  { href: '/cd-calculator/', label: 'CD Calculator', icon: Archive, subtitle: 'Certificate of deposit maturity value and APY…' },
  { href: '/circle-calculator/', label: 'Circle Calculator', icon: Circle, subtitle: 'Radius, diameter, circumference and area — enter any…' },
  { href: '/college-cost-calculator/', label: 'College Cost Calculator', icon: BookOpen, subtitle: 'Future college cost with tuition inflation, savings…' },
  { href: '/commission-calculator/', label: 'Commission Calculator', icon: ShoppingBag, subtitle: 'Base plus percent commission, tiered rates, and net…' },
  { href: '/compound-interest-calculator/', label: 'Compound Interest Calculator', icon: TrendingUp, subtitle: 'Project savings growth over time' },
  { href: '/concrete-calculator/', label: 'Concrete Calculator', icon: Building, subtitle: 'Estimate concrete volume for pours' },
  { href: '/confidence-interval-calculator/', label: 'Confidence Interval Calculator', icon: SlidersHorizontal, subtitle: 'CI for a mean (z or t) and for a proportion, at…' },
  { href: '/credit-card-calculator/', label: 'Credit Card Calculator', icon: CreditCard, subtitle: 'Fixed vs minimum payment payoff — months and interest…' },
  { href: '/credit-card-payoff-calculator/', label: 'Credit Cards Payoff Calculator', icon: CalendarRange, subtitle: 'Snowball vs avalanche payoff across multiple cards with…' },
  { href: '/currency-calculator/', label: 'Currency Calculator', icon: ArrowRightLeft, subtitle: 'Convert between 20+ major currencies with editable…' },
  { href: '/date-calculator/', label: 'Date Calculator', icon: CalendarDays, subtitle: 'Days/months/years between dates' },
  { href: '/day-counter/', label: 'Day Counter', icon: CalendarDays, subtitle: 'Count days, weekdays and weekends between two dates.' },
  { href: '/day-of-the-week-calculator/', label: 'Day of the Week Calculator', icon: CalendarDays, subtitle: 'What day of the week any date falls on, past or future.' },
  { href: '/debt-consolidation-calculator/', label: 'Debt Consolidation Calculator', icon: Merge, subtitle: 'Combine multiple debts into one loan — see the real…' },
  { href: '/debt-payoff-calculator/', label: 'Debt Payoff Calculator', icon: TrendingDown, subtitle: 'How long to be debt-free with a fixed payment, and what…' },
  { href: '/debt-ratio-calculator/', label: 'Debt-to-Income Ratio Calculator', icon: Scale, subtitle: 'Front-end and back-end DTI ratios that lenders use for…' },
  { href: '/density-calculator/', label: 'Density Calculator', icon: Beaker, subtitle: 'Density, mass or volume — solve any variable of ρ = m/V.' },
  { href: '/depreciation-calculator/', label: 'Depreciation Calculator', icon: Factory, subtitle: 'Straight-line, declining balance, or…' },
  { href: '/dew-point-calculator/', label: 'Dew Point Calculator', icon: Droplets, subtitle: 'Dew point from temperature and humidity — comfort…' },
  { href: '/dice-roller/', label: 'Dice Roller', icon: Gamepad2, subtitle: 'Roll any number of dice with any sides — d4, d6, d8,…' },
  { href: '/discount-calculator/', label: 'Discount Calculator', icon: Percent, subtitle: 'Sale price from discount %' },
  { href: '/distance-calculator/', label: 'Distance Calculator', icon: MapPin, subtitle: '2D/3D Euclidean distance between points, with the…' },
  { href: '/down-payment-calculator/', label: 'Down Payment Calculator', icon: PiggyBank, subtitle: 'Down payment savings plan and how it changes your loan,…' },
  { href: '/electricity-calculator/', label: 'Electricity Calculator', icon: Lightbulb, subtitle: 'Appliance energy cost from wattage, hours and your kWh…' },
  { href: '/engine-horsepower-calculator/', label: 'Engine Horsepower Calculator', icon: Wrench, subtitle: 'Engine HP from quarter-mile ET or trap speed — the…' },
  { href: '/estate-tax-calculator/', label: 'Estate Tax Calculator', icon: FileText, subtitle: 'Gross estate minus debts and exemption — federal estate…' },
  { href: '/exponent-calculator/', label: 'Exponent Calculator', icon: FunctionSquare, subtitle: 'Base raised to any power — including negative and…' },
  { href: '/factor-calculator/', label: 'Factor Calculator', icon: Grid3X3, subtitle: 'All factors of a number, prime factorization, and…' },
  { href: '/fha-loan-calculator/', label: 'FHA Loan Calculator', icon: Landmark, subtitle: 'FHA mortgage payment with MIP, upfront UFMIP, taxes and…' },
  { href: '/finance-calculator/', label: 'Finance Calculator', icon: Calculator, subtitle: 'TVM solver — enter any four of FV, PV, PMT, periods,…' },
  { href: '/fraction-calculator/', label: 'Fraction Calculator', icon: Divide, subtitle: 'Add, subtract, multiply, divide fractions' },
  { href: '/fuel-cost-calculator/', label: 'Fuel Cost Calculator', icon: Fuel, subtitle: 'Trip fuel cost from MPG & distance' },
  { href: '/future-value-calculator/', label: 'Future Value Calculator', icon: ArrowUp, subtitle: 'FV of a lump sum, periodic payments, or both combined.' },
  { href: '/gas-mileage-calculator/', label: 'Gas Mileage Calculator', icon: Fuel, subtitle: 'Real MPG from fill-up records, plus cost per mile and…' },
  { href: '/gdp-calculator/', label: 'GDP Calculator', icon: Activity, subtitle: 'GDP by expenditure approach: C + I + G + (X − M), with…' },
  { href: '/golf-handicap-calculator/', label: 'Golf Handicap Calculator', icon: CircleDot, subtitle: 'Handicap index from recent rounds using the WHS…' },
  { href: '/gpa-calculator/', label: 'GPA Calculator', icon: GraduationCap, subtitle: 'Grade point average from courses' },
  { href: '/grade-calculator/', label: 'Grade Calculator', icon: Award, subtitle: 'Weighted grade from assignments plus the final-exam…' },
  { href: '/gravel-calculator/', label: 'Gravel Calculator', icon: Truck, subtitle: 'Gravel tonnage and cubic yards for driveways and paths…' },
  { href: '/gcf-calculator/', label: 'Greatest Common Factor Calculator', icon: GitCompare, subtitle: 'GCF/HCF of two or more numbers via Euclidean algorithm,…' },
  { href: '/half-life-calculator/', label: 'Half-Life Calculator', icon: Atom, subtitle: 'Solve any missing half-life variable — remaining…' },
  { href: '/heat-index-calculator/', label: 'Heat Index Calculator', icon: Sun, subtitle: 'NWS heat index from temperature and humidity, with risk…' },
  { href: '/height-calculator/', label: 'Height Calculator', icon: Maximize2, subtitle: 'Predict child height from parents\' heights…' },
  { href: '/heloc-calculator/', label: 'HELOC Calculator', icon: Wallet, subtitle: 'HELOC draw limit, interest-only payment, and amortizing…' },
  { href: '/hex-calculator/', label: 'Hex Calculator', icon: Code2, subtitle: 'Hexadecimal arithmetic and conversion to decimal,…' },
  { href: '/home-equity-loan-calculator/', label: 'Home Equity Loan Calculator', icon: Home, subtitle: 'Available equity, LTV limit, and the payment on a fixed…' },
  { href: '/horsepower-calculator/', label: 'Horsepower Calculator', icon: Settings, subtitle: 'HP from torque & RPM, or from force & velocity —…' },
  { href: '/hours-calculator/', label: 'Hours Calculator', icon: Hourglass, subtitle: 'Timesheet hours between clock in/out times, with break…' },
  { href: '/house-affordability-calculator/', label: 'House Affordability Calculator', icon: Home, subtitle: 'Work out the home price you can afford from income,…' },
  { href: '/income-calculator/', label: 'Income Calculator', icon: Wallet, subtitle: 'Annual, monthly, hourly income' },
  { href: '/inflation-calculator/', label: 'Inflation Calculator', icon: Activity, subtitle: 'Purchasing power over time and the rate needed to hit a…' },
  { href: '/interest-calculator/', label: 'Interest Calculator', icon: Coins, subtitle: 'Simple vs compound interest side-by-side at any…' },
  { href: '/interest-rate-calculator/', label: 'Interest Rate Calculator', icon: Percent, subtitle: 'Solve the unknown interest rate from principal, time…' },
  { href: '/investment-calculator/', label: 'Investment Calculator', icon: TrendingUp, subtitle: 'Investment growth with contributions, rate, duration…' },
  { href: '/ip-subnet-calculator/', label: 'IP Subnet Calculator', icon: Network, subtitle: 'Network, broadcast, mask, wildcard, host range and…' },
  { href: '/ira-calculator/', label: 'IRA Calculator', icon: Landmark, subtitle: 'Traditional IRA growth, tax-deferred advantage, and…' },
  { href: '/irr-calculator/', label: 'IRR Calculator', icon: LineChart, subtitle: 'Internal rate of return for any cashflow series, with…' },
  { href: '/lease-calculator/', label: 'Lease Calculator', icon: ClipboardList, subtitle: 'Equipment/asset lease payment from value, residual,…' },
  { href: '/lcm-calculator/', label: 'Least Common Multiple Calculator', icon: Combine, subtitle: 'LCM of two or more numbers with the step-by-step prime…' },
  { href: '/loan-calculator/', label: 'Loan Calculator', icon: Landmark, subtitle: 'Monthly payment for any loan' },
  { href: '/log-calculator/', label: 'Log Calculator', icon: Sigma, subtitle: 'Logarithm in any base — ln, log10, log2, or custom.' },
  { href: '/long-division-calculator/', label: 'Long Division Calculator', icon: Divide, subtitle: 'Step-by-step long division with remainder, decimal mode…' },
  { href: '/margin-calculator/', label: 'Margin Calculator', icon: Scale, subtitle: 'Gross margin from cost and revenue — plus markup and…' },
  { href: '/markup-calculator/', label: 'Markup Calculator', icon: Tag, subtitle: 'Selling price from cost & markup %' },
  { href: '/mass-calculator/', label: 'Mass Calculator', icon: Weight, subtitle: 'Mass from density and volume across common material…' },
  { href: '/matrix-calculator/', label: 'Matrix Calculator', icon: Sliders, subtitle: '2×2 and 3×3 matrix operations: determinant, inverse,…' },
  { href: '/mean-median-mode-calculator/', label: 'Mean, Median, Mode, Range Calculator', icon: BarChart3, subtitle: 'Full summary statistics for a data set — mean, median,…' },
  { href: '/mileage-calculator/', label: 'Mileage Calculator', icon: Route, subtitle: 'Trip distance, fuel used, cost, and reimbursement at…' },
  { href: '/molarity-calculator/', label: 'Molarity Calculator', icon: FlaskConical, subtitle: 'Molarity from mass, molar mass and volume — plus…' },
  { href: '/molecular-weight-calculator/', label: 'Molecular Weight Calculator', icon: Pipette, subtitle: 'Molecular weight from a chemical formula like H2O or…' },
  { href: '/mortgage-calculator/', label: 'Mortgage Calculator', icon: Home, subtitle: 'Monthly home loan payment' },
  { href: '/mortgage-payoff-calculator/', label: 'Mortgage Payoff Calculator', icon: TrendingDown, subtitle: 'See how extra monthly payments pay off your mortgage…' },
  { href: '/mortgage-calculator-uk/', label: 'UK Mortgage Calculator', icon: House, subtitle: 'Repayment or interest-only, in pounds, with LTV and…' },
  { href: '/mulch-calculator/', label: 'Mulch Calculator', icon: Leaf, subtitle: 'Mulch volume in cubic yards and bags for any bed size…' },
  { href: '/mutual-fund-calculator/', label: 'Mutual Fund Calculator', icon: Boxes, subtitle: 'Lump sum plus SIP-style contributions with returns and…' },
  { href: '/number-sequence-calculator/', label: 'Number Sequence Calculator', icon: ListOrdered, subtitle: 'Arithmetic, geometric, Fibonacci-style sequences — nth…' },
  { href: '/ohms-law-calculator/', label: 'Ohm\'s Law Calculator', icon: Gauge, subtitle: 'V, I, R or power — enter any two, get the other two.' },
  { href: '/payback-period-calculator/', label: 'Payback Period Calculator', icon: Hourglass, subtitle: 'How many years an investment takes to repay its initial…' },
  { href: '/payment-calculator/', label: 'Payment Calculator', icon: Receipt, subtitle: 'Fixed-term or fixed-payment loan solver — enter any…' },
  { href: '/pension-calculator/', label: 'Pension Calculator', icon: Award, subtitle: 'Annual pension from final average salary, years of…' },
  { href: '/percent-error-calculator/', label: 'Percent Error Calculator', icon: PercentCircle, subtitle: 'Percent error between observed and true values,…' },
  { href: '/percentage-calculator/', label: 'Percentage Calculator', icon: PercentCircle, subtitle: 'Percent of, increase, decrease' },
  { href: '/permutation-combination-calculator/', label: 'Permutation and Combination Calculator', icon: Columns2, subtitle: 'nPr and nCr with the formula and step-by-step working…' },
  { href: '/p-value-calculator/', label: 'P-Value Calculator', icon: PercentCircle, subtitle: 'P-values from z, t, or chi-square with shaded distribution…' },
  { href: '/personal-loan-calculator/', label: 'Personal Loan Calculator', icon: Banknote, subtitle: 'Personal loan payment, total interest, and payoff…' },
  { href: '/present-value-calculator/', label: 'Present Value Calculator', icon: Coins, subtitle: 'What a future amount or payment stream is worth in…' },
  { href: '/probability-calculator/', label: 'Probability Calculator', icon: Sparkles, subtitle: 'Single/double event probabilities, odds, and card/dice…' },
  { href: '/pythagorean-theorem-calculator/', label: 'Pythagorean Theorem Calculator', icon: Square, subtitle: 'a² + b² = c² — solve any missing side and see the check.' },
  { href: '/quadratic-equation-calculator/', label: 'Quadratic Equation Calculator', icon: FunctionSquare, subtitle: 'Solve ax² + bx + c = 0' },
  { href: '/random-number-generator/', label: 'Random Number Generator', icon: Shuffle, subtitle: 'Random integers in any range, with unique-mode,…' },
  { href: '/ratio-calculator/', label: 'Ratio Calculator', icon: SplitSquareHorizontal, subtitle: 'Solve the missing value in a proportion A:B = C:D and…' },
  { href: '/real-estate-calculator/', label: 'Real Estate Calculator', icon: House, subtitle: 'Full buy-and-hold deal analysis: cash flow, cap rate,…' },
  { href: '/refinance-calculator/', label: 'Refinance Calculator', icon: RefreshCw, subtitle: 'Compare your current loan to a refinanced one —…' },
  { href: '/rent-calculator/', label: 'Rent Calculator', icon: Building2, subtitle: 'How much rent you can afford based on income and the…' },
  { href: '/rent-vs-buy-calculator/', label: 'Rent vs. Buy Calculator', icon: ArrowLeftRight, subtitle: 'Side-by-side net cost of renting vs owning over your…' },
  { href: '/rental-property-calculator/', label: 'Rental Property Calculator', icon: Warehouse, subtitle: 'Rental investment returns: NOI, cap rate, cash-on-cash,…' },
  { href: '/repayment-calculator/', label: 'Repayment Calculator', icon: RefreshCcw, subtitle: 'Fixed or graduated loan repayment plans — compare total…' },
  { href: '/resistor-calculator/', label: 'Resistor Color Code Calculator', icon: Sliders, subtitle: '4/5/6-band resistor value, tolerance and temperature…' },
  { href: '/retirement-calculator/', label: 'Retirement Calculator', icon: PiggyBank, subtitle: 'Project retirement savings' },
  { href: '/right-triangle-calculator/', label: 'Right Triangle Calculator', icon: Ruler, subtitle: 'Right triangle solver — legs, hypotenuse, angles, area…' },
  { href: '/rmd-calculator/', label: 'RMD Calculator', icon: Table2, subtitle: 'Required minimum distribution using the IRS Uniform…' },
  { href: '/roi-calculator/', label: 'ROI Calculator', icon: LineChart, subtitle: 'Return on investment percentage' },
  { href: '/roman-numeral-converter/', label: 'Roman Numeral Converter', icon: Languages, subtitle: 'Roman numerals to numbers and back, both directions…' },
  { href: '/roofing-calculator/', label: 'Roofing Calculator', icon: HardHat, subtitle: 'Roof area with pitch, squares of shingles, bundles and…' },
  { href: '/root-calculator/', label: 'Root Calculator', icon: Spline, subtitle: 'Square, cube, or any nth root of a number, with decimal…' },
  { href: '/roth-ira-calculator/', label: 'Roth IRA Calculator', icon: ShieldCheck, subtitle: 'Roth IRA growth with contributions — and Roth vs…' },
  { href: '/rounding-calculator/', label: 'Rounding Calculator', icon: CircleDot, subtitle: 'Round to any decimal place or significant figure — up,…' },
  { href: '/salary-calculator/', label: 'Salary Calculator', icon: Banknote, subtitle: 'Annual, monthly, hourly, daily salary' },
  { href: '/sales-tax-calculator/', label: 'Sales Tax Calculator', icon: Receipt, subtitle: 'Final price with sales tax' },
  { href: '/sample-size-calculator/', label: 'Sample Size Calculator', icon: Scan, subtitle: 'Required sample size for means or proportions at your…' },
  { href: '/savings-calculator/', label: 'Savings Calculator', icon: PiggyBank, subtitle: 'Grow a starting balance plus regular contributions into…' },
  { href: '/scientific-calculator/', label: 'Scientific Calculator', icon: FlaskConical, subtitle: 'Trig, log, exp, powers, roots' },
  { href: '/scientific-notation-calculator/', label: 'Scientific Notation Calculator', icon: Type, subtitle: 'Convert between decimal and a×10^b notation, and…' },
  { href: '/shoe-size-conversion/', label: 'Shoe Size Conversion', icon: ShoppingBag, subtitle: 'Convert shoe sizes across US, UK, EU and centimeter…' },
  { href: '/simple-interest-calculator/', label: 'Simple Interest Calculator', icon: DollarSign, subtitle: 'I = P·r·t — interest, total amount, and…' },
  { href: '/sleep-calculator/', label: 'Sleep Calculator', icon: Moon, subtitle: 'Bedtimes or wake times around 90-minute sleep cycles.' },
  { href: '/slope-calculator/', label: 'Slope Calculator', icon: TrendingUp, subtitle: 'Slope from two points or point+angle — with distance,…' },
  { href: '/social-security-calculator/', label: 'Social Security Calculator', icon: Users, subtitle: 'Benefit by claiming age 62-70 and the break-even age…' },
  { href: '/speed-calculator/', label: 'Speed Calculator', icon: Zap, subtitle: 'Speed, distance or time — solve any variable,…' },
  { href: '/square-footage-calculator/', label: 'Square Footage Calculator', icon: Ruler, subtitle: 'Area in square feet from dimensions' },
  { href: '/stair-calculator/', label: 'Stair Calculator', icon: MoveVertical, subtitle: 'Riser, run, stringer length and stair angle to…' },
  { href: '/statistics-calculator/', label: 'Statistics Calculator', icon: BarChart3, subtitle: 'Mean, median, mode, std dev' },
  { href: '/student-loan-calculator/', label: 'Student Loan Calculator', icon: GraduationCap, subtitle: 'Student loan payment, payoff timeline and interest with…' },
  { href: '/surface-area-calculator/', label: 'Surface Area Calculator', icon: Layers, subtitle: 'Total surface area of boxes, cylinders, spheres, cones…' },
  { href: '/tile-calculator/', label: 'Tile Calculator', icon: LayoutGrid, subtitle: 'Tiles needed for a floor/wall with layout pattern and…' },
  { href: '/time-calculator/', label: 'Time Calculator', icon: Clock, subtitle: 'Add or subtract days, hours, minutes, seconds —…' },
  { href: '/time-card-calculator/', label: 'Time Card Calculator', icon: Clock, subtitle: 'Work hours and pay from time cards' },
  { href: '/time-duration-calculator/', label: 'Time Duration Calculator', icon: CalendarRange, subtitle: 'Duration between two dates/times in every unit…' },
  { href: '/time-zone-calculator/', label: 'Time Zone Calculator', icon: Globe, subtitle: 'Convert a time across world time zones using your…' },
  { href: '/tip-calculator/', label: 'Tip Calculator', icon: Utensils, subtitle: 'Tip amount and total bill' },
  { href: '/tire-size-calculator/', label: 'Tire Size Calculator', icon: Circle, subtitle: 'Tire dimensions from metric size and speedometer error…' },
  { href: '/triangle-calculator/', label: 'Triangle Calculator', icon: Shapes, subtitle: 'Solve any triangle from three knowns — angles, sides,…' },
  { href: '/va-mortgage-calculator/', label: 'VA Mortgage Calculator', icon: Shield, subtitle: 'VA loan payment with funding fee by down payment and…' },
  { href: '/vat-calculator/', label: 'VAT Calculator', icon: Stamp, subtitle: 'Add or remove VAT at any rate — gross, net, and the VAT…' },
  { href: '/voltage-drop-calculator/', label: 'Voltage Drop Calculator', icon: Zap, subtitle: 'Voltage drop over wire run — copper/aluminum, AWG,…' },
  { href: '/volume-calculator/', label: 'Volume Calculator', icon: Package, subtitle: 'Volume of 8 solids: cube, box, cylinder, cone, sphere,…' },
  { href: '/weight-calculator/', label: 'Weight Calculator', icon: Scale, subtitle: 'Weight from mass and gravity — Earth, Moon, Mars and…' },
  { href: '/wind-chill-calculator/', label: 'Wind Chill Calculator', icon: Cloud, subtitle: 'NWS wind chill from temperature and wind speed,…' },
  { href: '/z-score-calculator/', label: 'Z-score Calculator', icon: Gauge, subtitle: 'Raw score → z-score, with probability above/below from…' },

];

type RelatedCalculatorToolsProps = {
  /** The href of the current calculator tool page (excluded from the grid). */
  currentHref: string;
};

export default function RelatedCalculatorTools({ currentHref }: RelatedCalculatorToolsProps) {
  const others = ALL_CALCULATOR_TOOLS.filter((t) => t.href !== currentHref);

  return (
    <section className="bg-muted/20 scroll-mt-14">
      <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
        <div className="mb-5 flex flex-wrap items-baseline gap-x-3 gap-y-1 border-b border-border/60 pb-3 sm:mb-6">
          <h2 className="text-lg font-bold tracking-[-0.03em] text-foreground sm:text-2xl">More Calculator Tools</h2>
          <span className="rounded-full border border-border bg-card px-2 py-0.5 text-[10px] font-bold text-muted-foreground">{ALL_CALCULATOR_TOOLS.length - 1}</span>
          <span className="text-[11px] text-muted-foreground sm:ml-auto sm:text-xs">Pick the right tool for the job.</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4 max-w-5xl mx-auto">
          {others.map((tool) => {
            const Icon = tool.icon;
            return (
              <a key={tool.href} href={tool.href} className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <Icon className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">{tool.label}</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">{tool.subtitle}</p>
                  </CardContent>
                </Card>
              </a>
            );
          })}
        </div>

        <ToolMoreNav tools={ALL_CALCULATOR_TOOLS} currentHref={currentHref} family="Calculator tools" />
      </div>
    </section>
  );
}
