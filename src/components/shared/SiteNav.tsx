'use client';

import Link from 'next/link';

/**
 * QREndless — SiteNav: THE single global header + mobile navigation drawer.
 *
 * FIX (owner request): "One global header/footer/drawer — today there are 4
 * drifting shells." Before this module the site had FOUR implementations of
 * the same header:
 *   1. AppPageShell.AppHeader        (QR pages + home)
 *   2. AppPageShell.MobileNavDrawer  (QR pages mobile drawer)
 *   3. ContentPageShell.ContentPageHeaderImpl (≈95 tool/content pages)
 *   4. ContentPageShell's inline mobile drawer (conditional, no exit animation)
 * with real drift between them:
 *   - border: border-b border-border/70 (App) vs border-b border-border/40 (Content)
 *   - logo shadow: hard shadow vs shadow-sm
 *   - QR Tools dropdown: custom DropdownMenu (App) vs CategoryDropdown (Content)
 *   - PDF Tools nav: 23 links (App) vs 40 links (Content) — QR pages were
 *     missing 17 PDF tools in their header!
 *   - drawer animation: GPU translateX (App) vs instant mount (Content)
 *
 * This module is now the ONLY implementation. Both shells render <SiteHeader/>:
 *   - AppPageShell passes `qrMode` → instant mode-switch navigation (no reload)
 *   - ContentPageShell (and blog/legal pages via the ContentPageHeader alias)
 *     render it without props → plain <a href> navigation
 *
 * ZERO-SEO-HARM CONTRACT:
 *   - Every <a> keeps its exact href, label and title attribute.
 *   - The nav arrays use the UNION of both previous shells (the 40-link PDF
 *     list superset) — QR pages GAIN 17 PDF links, no page loses any link.
 *   - Even in instant-nav mode the <a href> stays in the DOM (onClick only
 *     preventDefaults regular clicks; cmd/ctrl/middle-click still opens the
 *     real URL, and crawlers get plain anchors).
 *
 * Visual standard = the AppPageShell signature (matches the footer's
 * border-t-2 + hard-shadow language): border-b border-border/70,
 * hard logo shadow, hard active-pill shadow.
 */

import { Fragment, memo, useCallback, useEffect, useState } from 'react';
import type { MouseEvent } from 'react';
import { Menu } from 'lucide-react';
import { useTheme } from 'next-themes';
import type { AppMode } from '@/lib/mode-store';
import { useScrollLock } from '@/lib/scroll';
import { Button } from '@/components/ui/button';
import {
  QrCode,
  Palette,
  Layers,
  ScanLine,
  Sparkles,
  Code2,
  ShieldCheck,
  ArrowRight,
  Sun,
  Moon,
  Check,
  X,
  BookOpen,
  Home as HomeIcon,
  Eraser,
  Bookmark,
  History as HistoryIcon,
  ChevronDown,
  ChevronRight,
  LayoutGrid,
  Barcode,
  Search,
  FileDown,
  Calculator,
  Globe,
  Package,
  Link2,
  Gauge,
  Maximize,
  Crop,
  RotateCw,
  FileCode,
  Unlock,
  Hash,
  Droplets,
  ArrowUpDown,
  Trash2,
  FlipHorizontal,
  Pencil,
  Images,
  Minimize2,
  Merge,
  Scissors,
  FileImage,
  FileText,
  Lock,
  EyeOff,
  GitCompareArrows,
  Type,
  FileInput,
  Braces,
  Contrast,
  Aperture,
  Brush,
  Grid3x3,
  Columns2,
  ClipboardList,
  AlignCenter,
  PenTool,
  FileType,
  FileStack,
  ListOrdered,
  FileArchive,
  ImagePlus,
  KeyRound,
  Fingerprint,
  AlignLeft,
  Blend,
  Square,
  Binary,
  Database,
  Bot,
  Tag,
  Link as LinkIcon,
  Info,
  Pipette,
  Camera,
  Percent,
  FunctionSquare,
  Scale,
  DollarSign,
  Landmark,
  TrendingUp,
  Receipt,
  BadgePercent,
  Divide,
  GraduationCap,
  CalendarDays,
  Ruler,
  BarChart3,
  PiggyBank,
  Car,
  Wallet,
  Hammer,
  Clock,
  Fuel,
  ShoppingCart,
  Activity,
  Archive,
  ArrowLeftRight,
  ArrowRightLeft,
  ArrowUp,
  Atom,
  Award,
  Banknote,
  Beaker,
  Boxes,
  Briefcase,
  Building,
  Building2,
  CalendarRange,
  Circle,
  CircleDot,
  Cloud,
  Coins,
  Combine,
  CreditCard,
  Factory,
  FlaskConical,
  Gamepad2,
  GitCompare,
  Grid3X3,
  HardHat,
  Home,
  Hourglass,
  House,
  Languages,
  Leaf,
  Lightbulb,
  LineChart,
  MapPin,
  Maximize2,
  MoveVertical,
  Network,
  PercentCircle,
  RefreshCcw,
  RefreshCw,
  Repeat,
  Route,
  Scan,
  ScrollText,
  Settings,
  Shapes,
  Shield,
  ShoppingBag,
  Shuffle,
  Sigma,
  Sliders,
  SlidersHorizontal,
  Spline,
  SplitSquareHorizontal,
  Stamp,
  Table2,
  Thermometer,
  TrendingDown,
  Truck,
  Users,
  Warehouse,
  Weight,
  Wifi,
  Wrench,
  Zap,

} from '@/components/shared/sprite-icons';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';

// ─── Nav data — ONE source of truth (union of the two previous shells) ──────

export interface ToolItem {
  href: string;
  label: string;
  icon: React.ElementType;
  title: string;
}

// ── QR tools ──
export const QR_TOOLS_NAV: ToolItem[] = [
  { href: '/qr-generator/', label: 'QR Generator', icon: QrCode, title: 'Free QR Code Generator' },
  { href: '/qr-customize/', label: 'Customize', icon: Palette, title: 'Free QR Code Customizer' },
  { href: '/bulk-qr/', label: 'Bulk QR', icon: Layers, title: 'Free Bulk QR Code Generator' },
  { href: '/qr-scanner/', label: 'Scanner', icon: ScanLine, title: 'Free QR Code Scanner' },
  { href: '/qr-enhancer/', label: 'Enhancer', icon: Sparkles, title: 'Free QR Code Enhancer' },
  { href: '/qr-decoder/', label: 'Decoder', icon: Code2, title: 'Free QR Code Decoder' },
  { href: '/qr-expiry-checker/', label: 'Expiry Checker', icon: ShieldCheck, title: 'Free QR Code Expiry Checker' },
];

// ── Barcode tools ──
export const BARCODE_TOOLS_NAV: ToolItem[] = [
  { href: '/barcode/', label: 'Barcode Tools Home', icon: LayoutGrid, title: 'Free Barcode Tools — 16 Browser-Based Tools' },
  { href: '/barcode-generator/', label: 'Barcode Generator', icon: Barcode, title: 'Free Barcode Generator' },
  { href: '/barcode-scanner/', label: 'Barcode Scanner', icon: ScanLine, title: 'Free Barcode Scanner' },
  { href: '/barcode-billing-scanner/', label: 'Billing Scanner', icon: ShoppingCart, title: 'Free Barcode Billing Scanner — POS Cart, UPI QR & Receipts' },
  { href: '/barcode-embed/', label: 'Barcode Embed', icon: Code2, title: 'Free Barcode Embed Widget' },
  { href: '/barcode-lookup/', label: 'Barcode Lookup', icon: Search, title: 'Free Barcode Lookup' },
  { href: '/bulk-barcode/', label: 'Bulk Barcode', icon: Layers, title: 'Free Bulk Barcode Generator' },
  { href: '/barcode-labels/', label: 'Barcode Labels', icon: FileDown, title: 'Free Barcode Label Generator' },
  { href: '/check-digit-calculator/', label: 'Check Digit', icon: Calculator, title: 'Free Check Digit Calculator' },
  { href: '/gs1-prefix-lookup/', label: 'GS1 Lookup', icon: Globe, title: 'Free GS1 Prefix Lookup' },
  { href: '/barcode-validator/', label: 'Validator', icon: ShieldCheck, title: 'Free Barcode Validator' },
  { href: '/sscc-generator/', label: 'SSCC-18', icon: Package, title: 'Free SSCC-18 Generator' },
  { href: '/gs1-digital-link/', label: 'GS1 Digital Link', icon: Link2, title: 'Free GS1 Digital Link' },
  { href: '/zpl-generator/', label: 'ZPL Generator', icon: Code2, title: 'Free ZPL Generator' },
  { href: '/barcode-verifier/', label: 'Verifier', icon: Gauge, title: 'Free Barcode Verifier' },
  { href: '/barcode-enhancer/', label: 'Barcode Enhancer', icon: Sparkles, title: 'Free Barcode Enhancer' },
];

// ── Calculators ──
export const CALCULATOR_TOOLS_NAV: ToolItem[] = [
  { href: '/calculators/', label: 'Calculator Tools Home', icon: LayoutGrid, title: 'Free Calculators — 160+ Browser-Based Calculators' },
  { href: '/basic-calculator/', label: 'Basic', icon: Calculator, title: 'Free Basic Calculator' },
  { href: '/scientific-calculator/', label: 'Scientific', icon: FunctionSquare, title: 'Free Scientific Calculator' },
  { href: '/percentage-calculator/', label: 'Percentage', icon: Percent, title: 'Free Percentage Calculator' },
  { href: '/bmi-calculator/', label: 'BMI', icon: Scale, title: 'Free BMI Calculator' },
  { href: '/mortgage-calculator/', label: 'Mortgage', icon: Landmark, title: 'Free Mortgage Calculator' },
  { href: '/loan-calculator/', label: 'Loan', icon: DollarSign, title: 'Free Loan Calculator' },
  { href: '/auto-loan-calculator/', label: 'Auto Loan', icon: Car, title: 'Free Auto Loan Calculator' },
  { href: '/compound-interest-calculator/', label: 'Compound Interest', icon: TrendingUp, title: 'Free Compound Interest Calculator' },
  { href: '/roi-calculator/', label: 'ROI', icon: TrendingUp, title: 'Free ROI Calculator' },
  { href: '/income-calculator/', label: 'Income Tax', icon: Receipt, title: 'Free Income Tax Calculator' },
  { href: '/salary-calculator/', label: 'Salary', icon: Wallet, title: 'Free Salary Calculator' },
  { href: '/tip-calculator/', label: 'Tip', icon: Receipt, title: 'Free Tip Calculator' },
  { href: '/discount-calculator/', label: 'Discount', icon: BadgePercent, title: 'Free Discount Calculator' },
  { href: '/sales-tax-calculator/', label: 'Sales Tax', icon: BadgePercent, title: 'Free Sales Tax Calculator' },
  { href: '/markup-calculator/', label: 'Markup', icon: Tag, title: 'Free Markup Calculator' },
  { href: '/retirement-calculator/', label: 'Retirement', icon: PiggyBank, title: 'Free Retirement Calculator' },
  { href: '/age-calculator/', label: 'Age', icon: CalendarDays, title: 'Free Age Calculator' },
  { href: '/date-calculator/', label: 'Date', icon: CalendarDays, title: 'Free Date Calculator' },
  { href: '/time-card-calculator/', label: 'Time Card', icon: Clock, title: 'Free Time Card Calculator' },
  { href: '/gpa-calculator/', label: 'GPA', icon: GraduationCap, title: 'Free GPA Calculator' },
  { href: '/fraction-calculator/', label: 'Fraction', icon: Divide, title: 'Free Fraction Calculator' },
  { href: '/quadratic-equation-calculator/', label: 'Quadratic', icon: FunctionSquare, title: 'Free Quadratic Equation Calculator' },
  { href: '/statistics-calculator/', label: 'Statistics', icon: BarChart3, title: 'Free Statistics Calculator' },
  { href: '/fuel-cost-calculator/', label: 'Fuel Cost', icon: Fuel, title: 'Free Fuel Cost Calculator' },
  { href: '/square-footage-calculator/', label: 'Square Footage', icon: Ruler, title: 'Free Square Footage Calculator' },
  { href: '/concrete-calculator/', label: 'Concrete', icon: Hammer, title: 'Free Concrete Calculator' },
  { href: '/unit-converter/', label: 'Unit Converter', icon: Ruler, title: 'Free Unit Converter' },
  // ── calculator.net parity suite (Nov 2026) ──
  { href: '/401k-calculator/', label: '401K', icon: Briefcase, title: 'Free 401K Calculator' },
  { href: '/amortization-calculator/', label: 'Amortization', icon: Table2, title: 'Free Amortization Calculator' },
  { href: '/annuity-calculator/', label: 'Annuity', icon: Repeat, title: 'Free Annuity Calculator' },
  { href: '/annuity-payout-calculator/', label: 'Annuity Payout', icon: CalendarDays, title: 'Free Annuity Payout Calculator' },
  { href: '/apr-calculator/', label: 'APR', icon: BadgePercent, title: 'Free APR Calculator' },
  { href: '/area-calculator/', label: 'Area', icon: Crop, title: 'Free Area Calculator' },
  { href: '/auto-lease-calculator/', label: 'Auto Lease', icon: Car, title: 'Free Auto Lease Calculator' },
  { href: '/average-return-calculator/', label: 'Average Return', icon: BarChart3, title: 'Free Average Return Calculator' },
  { href: '/bandwidth-calculator/', label: 'Bandwidth', icon: Wifi, title: 'Free Bandwidth Calculator' },
  { href: '/big-number-calculator/', label: 'Big Number', icon: Hash, title: 'Free Big Number Calculator' },
  { href: '/binary-calculator/', label: 'Binary', icon: Binary, title: 'Free Binary Calculator' },
  { href: '/boat-loan-calculator/', label: 'Boat Loan', icon: Car, title: 'Free Boat Loan Calculator' },
  { href: '/bond-calculator/', label: 'Bond', icon: ScrollText, title: 'Free Bond Calculator' },
  { href: '/btu-calculator/', label: 'BTU', icon: Thermometer, title: 'Free BTU Calculator' },
  { href: '/budget-calculator/', label: 'Budget', icon: Wallet, title: 'Free Budget Calculator' },
  { href: '/business-loan-calculator/', label: 'Business Loan', icon: Building, title: 'Free Business Loan Calculator' },
  { href: '/canadian-mortgage-calculator/', label: 'Canadian Mortgage', icon: Building2, title: 'Free Canadian Mortgage Calculator' },
  { href: '/cash-back-or-low-interest-calculator/', label: 'Cash Back or Low Interest', icon: BadgePercent, title: 'Free Cash Back or Low Interest Calculator' },
  { href: '/cd-calculator/', label: 'CD', icon: Archive, title: 'Free CD Calculator' },
  { href: '/circle-calculator/', label: 'Circle', icon: Circle, title: 'Free Circle Calculator' },
  { href: '/college-cost-calculator/', label: 'College Cost', icon: BookOpen, title: 'Free College Cost Calculator' },
  { href: '/commission-calculator/', label: 'Commission', icon: ShoppingBag, title: 'Free Commission Calculator' },
  { href: '/confidence-interval-calculator/', label: 'Confidence Interval', icon: SlidersHorizontal, title: 'Free Confidence Interval Calculator' },
  { href: '/credit-card-calculator/', label: 'Credit Card', icon: CreditCard, title: 'Free Credit Card Calculator' },
  { href: '/credit-card-payoff-calculator/', label: 'Credit Cards Payoff', icon: CalendarRange, title: 'Free Credit Cards Payoff Calculator' },
  { href: '/currency-calculator/', label: 'Currency', icon: ArrowRightLeft, title: 'Free Currency Calculator' },
  { href: '/day-counter/', label: 'Day Counter', icon: CalendarDays, title: 'Free Day Counter' },
  { href: '/day-of-the-week-calculator/', label: 'Day of the Week', icon: CalendarDays, title: 'Free Day of the Week Calculator' },
  { href: '/debt-consolidation-calculator/', label: 'Debt Consolidation', icon: Merge, title: 'Free Debt Consolidation Calculator' },
  { href: '/debt-payoff-calculator/', label: 'Debt Payoff', icon: TrendingDown, title: 'Free Debt Payoff Calculator' },
  { href: '/debt-ratio-calculator/', label: 'Debt-to-Income Ratio', icon: Scale, title: 'Free Debt-to-Income Ratio Calculator' },
  { href: '/density-calculator/', label: 'Density', icon: Beaker, title: 'Free Density Calculator' },
  { href: '/depreciation-calculator/', label: 'Depreciation', icon: Factory, title: 'Free Depreciation Calculator' },
  { href: '/dew-point-calculator/', label: 'Dew Point', icon: Droplets, title: 'Free Dew Point Calculator' },
  { href: '/dice-roller/', label: 'Dice Roller', icon: Gamepad2, title: 'Free Dice Roller' },
  { href: '/distance-calculator/', label: 'Distance', icon: MapPin, title: 'Free Distance Calculator' },
  { href: '/down-payment-calculator/', label: 'Down Payment', icon: PiggyBank, title: 'Free Down Payment Calculator' },
  { href: '/electricity-calculator/', label: 'Electricity', icon: Lightbulb, title: 'Free Electricity Calculator' },
  { href: '/engine-horsepower-calculator/', label: 'Engine Horsepower', icon: Wrench, title: 'Free Engine Horsepower Calculator' },
  { href: '/estate-tax-calculator/', label: 'Estate Tax', icon: FileText, title: 'Free Estate Tax Calculator' },
  { href: '/exponent-calculator/', label: 'Exponent', icon: FunctionSquare, title: 'Free Exponent Calculator' },
  { href: '/factor-calculator/', label: 'Factor', icon: Grid3X3, title: 'Free Factor Calculator' },
  { href: '/fha-loan-calculator/', label: 'FHA Loan', icon: Landmark, title: 'Free FHA Loan Calculator' },
  { href: '/finance-calculator/', label: 'Finance', icon: Calculator, title: 'Free Finance Calculator' },
  { href: '/future-value-calculator/', label: 'Future Value', icon: ArrowUp, title: 'Free Future Value Calculator' },
  { href: '/gas-mileage-calculator/', label: 'Gas Mileage', icon: Fuel, title: 'Free Gas Mileage Calculator' },
  { href: '/gdp-calculator/', label: 'GDP', icon: Activity, title: 'Free GDP Calculator' },
  { href: '/golf-handicap-calculator/', label: 'Golf Handicap', icon: CircleDot, title: 'Free Golf Handicap Calculator' },
  { href: '/grade-calculator/', label: 'Grade', icon: Award, title: 'Free Grade Calculator' },
  { href: '/gravel-calculator/', label: 'Gravel', icon: Truck, title: 'Free Gravel Calculator' },
  { href: '/gcf-calculator/', label: 'Greatest Common Factor', icon: GitCompare, title: 'Free Greatest Common Factor Calculator' },
  { href: '/half-life-calculator/', label: 'Half-Life', icon: Atom, title: 'Free Half-Life Calculator' },
  { href: '/heat-index-calculator/', label: 'Heat Index', icon: Sun, title: 'Free Heat Index Calculator' },
  { href: '/height-calculator/', label: 'Height', icon: Maximize2, title: 'Free Height Calculator' },
  { href: '/heloc-calculator/', label: 'HELOC', icon: Wallet, title: 'Free HELOC Calculator' },
  { href: '/hex-calculator/', label: 'Hex', icon: Code2, title: 'Free Hex Calculator' },
  { href: '/home-equity-loan-calculator/', label: 'Home Equity Loan', icon: Home, title: 'Free Home Equity Loan Calculator' },
  { href: '/horsepower-calculator/', label: 'Horsepower', icon: Settings, title: 'Free Horsepower Calculator' },
  { href: '/hours-calculator/', label: 'Hours', icon: Hourglass, title: 'Free Hours Calculator' },
  { href: '/house-affordability-calculator/', label: 'House Affordability', icon: Home, title: 'Free House Affordability Calculator' },
  { href: '/inflation-calculator/', label: 'Inflation', icon: Activity, title: 'Free Inflation Calculator' },
  { href: '/interest-calculator/', label: 'Interest', icon: Coins, title: 'Free Interest Calculator' },
  { href: '/interest-rate-calculator/', label: 'Interest Rate', icon: Percent, title: 'Free Interest Rate Calculator' },
  { href: '/investment-calculator/', label: 'Investment', icon: TrendingUp, title: 'Free Investment Calculator' },
  { href: '/ip-subnet-calculator/', label: 'IP Subnet', icon: Network, title: 'Free IP Subnet Calculator' },
  { href: '/ira-calculator/', label: 'IRA', icon: Landmark, title: 'Free IRA Calculator' },
  { href: '/irr-calculator/', label: 'IRR', icon: LineChart, title: 'Free IRR Calculator' },
  { href: '/lease-calculator/', label: 'Lease', icon: ClipboardList, title: 'Free Lease Calculator' },
  { href: '/lcm-calculator/', label: 'Least Common Multiple', icon: Combine, title: 'Free Least Common Multiple Calculator' },
  { href: '/log-calculator/', label: 'Log', icon: Sigma, title: 'Free Log Calculator' },
  { href: '/long-division-calculator/', label: 'Long Division', icon: Divide, title: 'Free Long Division Calculator' },
  { href: '/margin-calculator/', label: 'Margin', icon: Scale, title: 'Free Margin Calculator' },
  { href: '/mass-calculator/', label: 'Mass', icon: Weight, title: 'Free Mass Calculator' },
  { href: '/matrix-calculator/', label: 'Matrix', icon: Sliders, title: 'Free Matrix Calculator' },
  { href: '/mean-median-mode-calculator/', label: 'Mean, Median, Mode, Range', icon: BarChart3, title: 'Free Mean, Median, Mode, Range Calculator' },
  { href: '/mileage-calculator/', label: 'Mileage', icon: Route, title: 'Free Mileage Calculator' },
  { href: '/molarity-calculator/', label: 'Molarity', icon: FlaskConical, title: 'Free Molarity Calculator' },
  { href: '/molecular-weight-calculator/', label: 'Molecular Weight', icon: Pipette, title: 'Free Molecular Weight Calculator' },
  { href: '/mortgage-payoff-calculator/', label: 'Mortgage Payoff', icon: TrendingDown, title: 'Free Mortgage Payoff Calculator' },
  { href: '/mortgage-calculator-uk/', label: 'Mortgage UK', icon: House, title: 'Free UK Mortgage Calculator' },
  { href: '/mulch-calculator/', label: 'Mulch', icon: Leaf, title: 'Free Mulch Calculator' },
  { href: '/mutual-fund-calculator/', label: 'Mutual Fund', icon: Boxes, title: 'Free Mutual Fund Calculator' },
  { href: '/number-sequence-calculator/', label: 'Number Sequence', icon: ListOrdered, title: 'Free Number Sequence Calculator' },
  { href: '/ohms-law-calculator/', label: 'Ohm\'s Law', icon: Gauge, title: 'Free Ohm\'s Law Calculator' },
  { href: '/payback-period-calculator/', label: 'Payback Period', icon: Hourglass, title: 'Free Payback Period Calculator' },
  { href: '/payment-calculator/', label: 'Payment', icon: Receipt, title: 'Free Payment Calculator' },
  { href: '/pension-calculator/', label: 'Pension', icon: Award, title: 'Free Pension Calculator' },
  { href: '/percent-error-calculator/', label: 'Percent Error', icon: PercentCircle, title: 'Free Percent Error Calculator' },
  { href: '/permutation-combination-calculator/', label: 'Permutation and Combination', icon: Columns2, title: 'Free Permutation and Combination Calculator' },
  { href: '/p-value-calculator/', label: 'P-Value', icon: PercentCircle, title: 'Free P-Value Calculator' },
  { href: '/personal-loan-calculator/', label: 'Personal Loan', icon: Banknote, title: 'Free Personal Loan Calculator' },
  { href: '/present-value-calculator/', label: 'Present Value', icon: Coins, title: 'Free Present Value Calculator' },
  { href: '/probability-calculator/', label: 'Probability', icon: Sparkles, title: 'Free Probability Calculator' },
  { href: '/pythagorean-theorem-calculator/', label: 'Pythagorean Theorem', icon: Square, title: 'Free Pythagorean Theorem Calculator' },
  { href: '/random-number-generator/', label: 'Random Number Generator', icon: Shuffle, title: 'Free Random Number Generator' },
  { href: '/ratio-calculator/', label: 'Ratio', icon: SplitSquareHorizontal, title: 'Free Ratio Calculator' },
  { href: '/real-estate-calculator/', label: 'Real Estate', icon: House, title: 'Free Real Estate Calculator' },
  { href: '/refinance-calculator/', label: 'Refinance', icon: RefreshCw, title: 'Free Refinance Calculator' },
  { href: '/rent-calculator/', label: 'Rent', icon: Building2, title: 'Free Rent Calculator' },
  { href: '/rent-vs-buy-calculator/', label: 'Rent vs. Buy', icon: ArrowLeftRight, title: 'Free Rent vs. Buy Calculator' },
  { href: '/rental-property-calculator/', label: 'Rental Property', icon: Warehouse, title: 'Free Rental Property Calculator' },
  { href: '/repayment-calculator/', label: 'Repayment', icon: RefreshCcw, title: 'Free Repayment Calculator' },
  { href: '/resistor-calculator/', label: 'Resistor Color Code', icon: Sliders, title: 'Free Resistor Color Code Calculator' },
  { href: '/right-triangle-calculator/', label: 'Right Triangle', icon: Ruler, title: 'Free Right Triangle Calculator' },
  { href: '/rmd-calculator/', label: 'RMD', icon: Table2, title: 'Free RMD Calculator' },
  { href: '/roman-numeral-converter/', label: 'Roman Numeral Converter', icon: Languages, title: 'Free Roman Numeral Converter' },
  { href: '/roofing-calculator/', label: 'Roofing', icon: HardHat, title: 'Free Roofing Calculator' },
  { href: '/root-calculator/', label: 'Root', icon: Spline, title: 'Free Root Calculator' },
  { href: '/roth-ira-calculator/', label: 'Roth IRA', icon: ShieldCheck, title: 'Free Roth IRA Calculator' },
  { href: '/rounding-calculator/', label: 'Rounding', icon: CircleDot, title: 'Free Rounding Calculator' },
  { href: '/sample-size-calculator/', label: 'Sample Size', icon: Scan, title: 'Free Sample Size Calculator' },
  { href: '/savings-calculator/', label: 'Savings', icon: PiggyBank, title: 'Free Savings Calculator' },
  { href: '/scientific-notation-calculator/', label: 'Scientific Notation', icon: Type, title: 'Free Scientific Notation Calculator' },
  { href: '/shoe-size-conversion/', label: 'Shoe Size Conversion', icon: ShoppingBag, title: 'Free Shoe Size Conversion' },
  { href: '/simple-interest-calculator/', label: 'Simple Interest', icon: DollarSign, title: 'Free Simple Interest Calculator' },
  { href: '/sleep-calculator/', label: 'Sleep', icon: Moon, title: 'Free Sleep Calculator' },
  { href: '/slope-calculator/', label: 'Slope', icon: TrendingUp, title: 'Free Slope Calculator' },
  { href: '/social-security-calculator/', label: 'Social Security', icon: Users, title: 'Free Social Security Calculator' },
  { href: '/speed-calculator/', label: 'Speed', icon: Zap, title: 'Free Speed Calculator' },
  { href: '/stair-calculator/', label: 'Stair', icon: MoveVertical, title: 'Free Stair Calculator' },
  { href: '/student-loan-calculator/', label: 'Student Loan', icon: GraduationCap, title: 'Free Student Loan Calculator' },
  { href: '/surface-area-calculator/', label: 'Surface Area', icon: Layers, title: 'Free Surface Area Calculator' },
  { href: '/tile-calculator/', label: 'Tile', icon: LayoutGrid, title: 'Free Tile Calculator' },
  { href: '/time-calculator/', label: 'Time', icon: Clock, title: 'Free Time Calculator' },
  { href: '/time-duration-calculator/', label: 'Time Duration', icon: CalendarRange, title: 'Free Time Duration Calculator' },
  { href: '/time-zone-calculator/', label: 'Time Zone', icon: Globe, title: 'Free Time Zone Calculator' },
  { href: '/tire-size-calculator/', label: 'Tire Size', icon: Circle, title: 'Free Tire Size Calculator' },
  { href: '/triangle-calculator/', label: 'Triangle', icon: Shapes, title: 'Free Triangle Calculator' },
  { href: '/va-mortgage-calculator/', label: 'VA Mortgage', icon: Shield, title: 'Free VA Mortgage Calculator' },
  { href: '/vat-calculator/', label: 'VAT', icon: Stamp, title: 'Free VAT Calculator' },
  { href: '/voltage-drop-calculator/', label: 'Voltage Drop', icon: Zap, title: 'Free Voltage Drop Calculator' },
  { href: '/volume-calculator/', label: 'Volume', icon: Package, title: 'Free Volume Calculator' },
  { href: '/weight-calculator/', label: 'Weight', icon: Scale, title: 'Free Weight Calculator' },
  { href: '/wind-chill-calculator/', label: 'Wind Chill', icon: Cloud, title: 'Free Wind Chill Calculator' },
  { href: '/z-score-calculator/', label: 'Z-score', icon: Gauge, title: 'Free Z-score Calculator' },

];

// ── Image tools ──
export const IMAGE_TOOLS_NAV: ToolItem[] = [
  { href: '/image-tools/', label: 'Image Tools Home', icon: LayoutGrid, title: 'Free Image Tools — 21 Browser-Based Tools' },
  { href: '/image-resizer/', label: 'Resizer', icon: Maximize, title: 'Free Image Resizer' },
  { href: '/image-compressor/', label: 'Compressor', icon: Gauge, title: 'Free Image Compressor — hit an exact KB target' },
  { href: '/image-converter/', label: 'Converter', icon: ArrowRightLeft, title: 'Free Image Converter — all formats in and out' },
  { href: '/image-cropper/', label: 'Cropper', icon: Crop, title: 'Free Image Cropper' },
  { href: '/image-rotator/', label: 'Rotator', icon: RotateCw, title: 'Free Image Rotator' },
  { href: '/image-flipper/', label: 'Flipper', icon: FlipHorizontal, title: 'Free Image Flipper' },
  { href: '/bulk-image-resizer/', label: 'Bulk Resizer', icon: Images, title: 'Free Bulk Image Resizer' },
  { href: '/image-to-pixel/', label: 'Pixel Art', icon: Grid3x3, title: 'Free Image to Pixel Art' },
  { href: '/image-to-bw/', label: 'B&W', icon: Contrast, title: 'Free B&W Converter' },
  { href: '/image-to-blur/', label: 'Blur', icon: Aperture, title: 'Free Image Blur' },
  { href: '/image-upscaler/', label: 'Upscaler', icon: Maximize, title: 'Free Image Upscaler' },
  { href: '/book-cover-designer/', label: 'Book Cover', icon: BookOpen, title: 'Free Book Cover & Label Designer' },
  { href: '/label-cover-designer/', label: 'Label Designer', icon: Palette, title: 'Free Label & Cover Designer' },
  { href: '/image-to-oil-painting/', label: 'Oil Painting', icon: Brush, title: 'Free Oil Painting' },
  { href: '/image-watermark/', label: 'Watermark', icon: Type, title: 'Free Image Watermark' },
  { href: '/image-border/', label: 'Border', icon: Square, title: 'Free Image Border' },
  { href: '/image-color-picker/', label: 'Color Picker', icon: Pipette, title: 'Free Color Picker' },
  { href: '/image-combiner/', label: 'Combiner', icon: Layers, title: 'Free Image Combiner' },
  { href: '/image-collage/', label: 'Collage', icon: LayoutGrid, title: 'Free Image Collage' },
  { href: '/image-splitter/', label: 'Splitter', icon: Grid3x3, title: 'Free Image Splitter' },
  { href: '/image-exif-remover/', label: 'EXIF Remover', icon: ShieldCheck, title: 'Free EXIF Remover' },
  { href: '/image-exif-viewer/', label: 'EXIF Viewer', icon: Camera, title: 'Free EXIF Viewer' },
];

// ── Generators ──
export const GENERATOR_TOOLS_NAV: ToolItem[] = [
  { href: '/generators/', label: 'Generator Tools Home', icon: LayoutGrid, title: 'Free Generators — 16 Browser-Based Tools' },
  { href: '/password-generator/', label: 'Password', icon: KeyRound, title: 'Free Password Generator' },
  { href: '/passphrase-generator/', label: 'Passphrase', icon: ShieldCheck, title: 'Free Passphrase Generator' },
  { href: '/uuid-generator/', label: 'UUID', icon: Fingerprint, title: 'Free UUID Generator' },
  { href: '/hash-generator/', label: 'Hash', icon: Hash, title: 'Free Hash Generator' },
  { href: '/color-palette-generator/', label: 'Color Palette', icon: Palette, title: 'Free Color Palette Generator' },
  { href: '/css-gradient-generator/', label: 'CSS Gradient', icon: Blend, title: 'Free CSS Gradient Generator' },
  { href: '/box-shadow-generator/', label: 'Box Shadow', icon: Square, title: 'Free Box Shadow Generator' },
  { href: '/lorem-ipsum-generator/', label: 'Lorem Ipsum', icon: AlignLeft, title: 'Free Lorem Ipsum Generator' },
  { href: '/base64-encoder-decoder/', label: 'Base64', icon: Binary, title: 'Free Base64 Encoder/Decoder' },
  { href: '/url-encoder-decoder/', label: 'URL Encoder', icon: LinkIcon, title: 'Free URL Encoder/Decoder' },
  { href: '/slug-generator/', label: 'Slug', icon: Link2, title: 'Free Slug Generator' },
  { href: '/text-case-converter/', label: 'Text Case', icon: Type, title: 'Free Text Case Converter' },
  { href: '/dummy-data-generator/', label: 'Dummy Data', icon: Database, title: 'Free Dummy Data Generator' },
  { href: '/robots-txt-generator/', label: 'Robots.txt', icon: Bot, title: 'Free Robots.txt Generator' },
  { href: '/meta-tag-generator/', label: 'Meta Tags', icon: Tag, title: 'Free Meta Tag Generator' },
];

// ── PDF tools — the 49-link superset, order locked to the QREndless WAVE design ──
export const PDF_TOOLS_NAV: ToolItem[] = [
  { href: '/pdf/', label: 'PDF Tools Home', icon: FileText, title: 'Free PDF Tools — 49 Browser-Based Tools' },
  { href: '/document-scanner/', label: 'Document Scanner', icon: ScanLine, title: 'Free Document Scanner Online — Camera to PDF' },
  { href: '/image-to-pdf/', label: 'Image→PDF', icon: Images, title: 'Free Image to PDF Converter Online' },
  { href: '/pdf-viewer/', label: 'Viewer', icon: BookOpen, title: 'Free PDF Viewer Online — Read with Search' },
  { href: '/pdf-reader/', label: 'Reader', icon: BookOpen, title: 'Free PDF Reader Online — Book Mode Reading' },
  { href: '/pdf-edit/', label: 'Editor', icon: Pencil, title: 'Free PDF Editor Online — Edit Text, Shapes, Images' },
  { href: '/pdf-flipper/', label: 'Flipper', icon: FlipHorizontal, title: 'Free PDF Flipper Online — Mirror Pages' },
  { href: '/pdf-merger/', label: 'Merger', icon: Merge, title: 'Free PDF Merger Online' },
  { href: '/pdf-splitter/', label: 'Splitter', icon: Scissors, title: 'Free PDF Splitter Online' },
  { href: '/pdf-compressor/', label: 'Compressor', icon: Minimize2, title: 'Free PDF Compressor Online' },
  { href: '/pdf-rotator/', label: 'Rotator', icon: RotateCw, title: 'Free PDF Rotator Online' },
  { href: '/pdf-crop/', label: 'Crop', icon: Crop, title: 'Free PDF Crop Online' },
  { href: '/pdf-watermark/', label: 'Watermark', icon: Droplets, title: 'Free PDF Watermark Online' },
  { href: '/pdf-page-numbers/', label: 'Page Numbers', icon: Hash, title: 'Free PDF Page Numbers Online' },
  { href: '/pdf-page-remover/', label: 'Page Remover', icon: Trash2, title: 'Free PDF Page Remover Online' },
  { href: '/pdf-page-reorder/', label: 'Page Reorder', icon: ArrowUpDown, title: 'Free PDF Page Reorder Online' },
  { href: '/pdf-protect/', label: 'Protect', icon: Lock, title: 'Free PDF Password Protect Online' },
  { href: '/pdf-unlock/', label: 'Unlock', icon: Unlock, title: 'Free PDF Unlock Online' },
  { href: '/pdf-to-jpg/', label: 'PDF→JPG', icon: FileImage, title: 'Free PDF to JPG Converter' },
  { href: '/jpg-to-pdf/', label: 'JPG→PDF', icon: FileText, title: 'Free JPG to PDF Converter' },
  { href: '/pdf-to-word/', label: 'PDF→Word', icon: FileType, title: 'Free PDF to Word (.docx) Converter' },
  { href: '/pdf-to-text/', label: 'PDF→Text', icon: AlignLeft, title: 'Free PDF to Text Converter' },
  { href: '/pdf-to-html/', label: 'PDF→HTML', icon: Code2, title: 'Free PDF to HTML Converter' },
  { href: '/html-to-pdf/', label: 'HTML→PDF', icon: FileCode, title: 'Free HTML to PDF Converter' },
  { href: '/pdf-to-markdown/', label: 'PDF→Markdown', icon: Braces, title: 'Free PDF to Markdown Converter' },
  { href: '/pdf-metadata/', label: 'Metadata', icon: Info, title: 'Free PDF Metadata Editor' },
  { href: '/pdf-organizer/', label: 'Organizer', icon: LayoutGrid, title: 'Free PDF Organizer Online' },
  { href: '/pdf-redact/', label: 'Redact', icon: EyeOff, title: 'Free PDF Redaction Online' },
  { href: '/pdf-sanitize/', label: 'Sanitize', icon: Eraser, title: 'Free PDF Sanitizer Online' },
  { href: '/pdf-compare/', label: 'Compare', icon: GitCompareArrows, title: 'Free PDF Compare Online' },
  { href: '/pdf-extract-pages/', label: 'Extract Pages', icon: FileInput, title: 'Free PDF Extract Pages Online' },
  { href: '/pdf-add-text/', label: 'Add Text', icon: Type, title: 'Free Add Text to PDF Online' },
  { href: '/pdf-add-image/', label: 'Add Image', icon: ImagePlus, title: 'Free Add Image to PDF Online — Put Logo or Photo in PDF' },
  { href: '/pdf-booklet/', label: 'Booklet', icon: Columns2, title: 'Free PDF Booklet Maker Online — Saddle-Stitch and N-Up' },
  { href: '/pdf-form-filler/', label: 'Form Filler', icon: ClipboardList, title: 'Free PDF Form Filler Online' },
  { href: '/pdf-form-maker/', label: 'Form Maker', icon: Square, title: 'Free PDF Form Maker Online — Create Fillable Forms' },
  { href: '/pdf-grayscale/', label: 'Grayscale', icon: Contrast, title: 'Free PDF Grayscale Converter Online' },
  { href: '/pdf-header-footer/', label: 'Header-Footer', icon: AlignCenter, title: 'Free PDF Header and Footer Online — with Bates Numbering' },
  { href: '/pdf-bates-numbering/', label: 'Bates Numbering', icon: Hash, title: 'Free PDF Bates Numbering Online' },
  { href: '/pdf-background/', label: 'Background', icon: Palette, title: 'Free PDF Background Color Tool Online' },
  { href: '/pdf-image-extract/', label: 'Image Extract', icon: Images, title: 'Free PDF Image Extractor Online' },
  { href: '/pdf-annotate/', label: 'Annotate', icon: Brush, title: 'Free PDF Annotate Online — Highlight, Draw, Notes' },
  { href: '/pdf-sign/', label: 'Sign', icon: PenTool, title: 'Free PDF Sign Online — Type, Draw or Upload a Signature' },
  { href: '/pdf-ocr/', label: 'OCR', icon: ScanLine, title: 'Free PDF OCR Online — Make Scans Searchable' },
  { href: '/text-to-pdf/', label: 'Text→PDF', icon: FileType, title: 'Free Text to PDF Converter Online' },
  { href: '/blank-pdf/', label: 'Blank PDF', icon: FileStack, title: 'Free Blank PDF Maker Online' },
  { href: '/pdf-word-count/', label: 'Word Count', icon: ListOrdered, title: 'Free PDF Word Counter Online — Words per Page' },
  { href: '/pdf-links/', label: 'Links', icon: Link2, title: 'Free PDF Link Editor Online — Add or Remove Links' },
  { href: '/pdf-attachments/', label: 'Attachments', icon: FileArchive, title: 'Free PDF Attachments Manager Online' },
  { href: '/pdf-bookmarks/', label: 'Bookmarks', icon: Bookmark, title: 'Free PDF Bookmarks Editor Online' },
];

// ── QR href ↔ AppMode mapping (only used when qrMode is provided) ──
const QR_HREF_TO_MODE: Record<string, AppMode> = {
  '/qr-generator/': 'single',
  '/bulk-qr/': 'bulk',
  '/qr-customize/': 'customize',
  '/qr-scanner/': 'scanner',
  '/qr-enhancer/': 'converter',
  '/qr-decoder/': 'decoder',
  '/qr-expiry-checker/': 'expiry',
};
const QR_MODES: AppMode[] = Object.values(QR_HREF_TO_MODE);

// ─── Instant-nav hook context ────────────────────────────────────────────────
// AppPageShell supplies this to get its instant mode-switch behaviour (no page
// reload between QR tools). Everything else navigates via plain hrefs.

export interface QrModeNav {
  mode: AppMode;
  onToolClick: (mode: AppMode) => void;
  onHomeClick: (e: MouseEvent<HTMLAnchorElement>) => void;
}

// ─── Shared primitives (moved here verbatim — previously duplicated) ─────────

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    requestAnimationFrame(() => setMounted(true));
  }, []);

  if (!mounted) {
    return (
      <button
        type="button"
        aria-label="Toggle Dark Mode"
        className="relative w-9 h-9 flex items-center justify-center rounded-lg text-muted-foreground"
      >
        <Sun className="h-5 w-5" />
      </button>
    );
  }

  const isDark = resolvedTheme === 'dark';

  // WAVE theme-transition lock (config/themeUtils.ts runThemeTransitionWave):
  // GPU View Transition cross-fade when the browser supports the VT API, with
  // the synchronized .theme-switching CSS fallback (globals.css) otherwise.
  // Reduced-motion users get the instant switch. Direct binary light/dark
  // toggle (no System option), 300ms Sun/Moon crossfade + active:scale-90.
  const applyTheme = (next: 'light' | 'dark') => {
    const root = document.documentElement;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;
    const doc = document as Document & {
      startViewTransition?: (cb: () => void) => { finished: Promise<void> };
    };

    if (reduced || typeof doc.startViewTransition !== 'function' || document.visibilityState !== 'visible') {
      if (!reduced && typeof doc.startViewTransition !== 'function') {
        root.classList.add('theme-switching');
        void root.offsetWidth; // commit fallback transition styles before the flip
      }
      setTheme(next);
      if (root.classList.contains('theme-switching')) {
        window.setTimeout(() => root.classList.remove('theme-switching'), 360);
      }
      return;
    }

    root.classList.remove('theme-switching');
    root.classList.add('theme-vt');
    const vt = doc.startViewTransition(() => {
      setTheme(next);
    });
    const cleanup = () => root.classList.remove('theme-vt');
    vt.finished.then(cleanup, cleanup);
  };

  return (
    <button
      type="button"
      onClick={() => applyTheme(isDark ? 'light' : 'dark')}
      title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      aria-label="Toggle Dark Mode"
      className="relative w-9 h-9 flex items-center justify-center rounded-lg hover:bg-accent text-muted-foreground hover:text-primary-500 active:scale-90 transition-all duration-200 cursor-pointer"
    >
      <Sun
        className={`absolute h-5 w-5 transition-all duration-300 ease-out ${
          isDark
            ? 'opacity-100 rotate-0 scale-100'
            : 'opacity-0 -rotate-90 scale-50 pointer-events-none'
        }`}
      />
      <Moon
        className={`absolute h-5 w-5 transition-all duration-300 ease-out ${
          isDark
            ? 'opacity-0 rotate-90 scale-50 pointer-events-none'
            : 'opacity-100 rotate-0 scale-100'
        }`}
      />
    </button>
  );
}


// Category dropdown — AppPageShell's hard-shadow active state (matches footer).
// Owner request (header cleanup): triggers are text + chevron only — the icon
// prop was dropped from the TRIGGER UI only; every dropdown item link keeps its
// exact href, label, icon and title (ZERO-SEO-HARM contract above unchanged).
function CategoryDropdown({ label, items, currentPath }: { label: string; items: ToolItem[]; currentPath: string | null }) {
  const isActive = items.some(t => t.href === currentPath);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          className={`flex items-center gap-1 shrink-0 rounded-xl px-2.5 py-2 text-[10px] font-black uppercase tracking-widest whitespace-nowrap transition-colors duration-100 active:scale-[0.97] ${
            isActive
              ? 'bg-gradient-to-br from-primary-500 to-primary-700 text-white shadow-md shadow-primary-500/20'
              : 'text-muted-foreground hover:text-primary-500 hover:bg-accent data-[state=open]:text-primary data-[state=open]:bg-primary-50 dark:data-[state=open]:bg-primary-900/30'
          }`}
        >
          <span>{label}</span>
          <ChevronDown className="h-3 w-3" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-64 max-h-[62vh] overflow-y-auto rounded-2xl shadow-2xl p-1.5">
        {items.map((tool) => {
          const ToolIcon = tool.icon;
          const active = currentPath === tool.href;
          return (
            <DropdownMenuItem key={tool.href} asChild className="group gap-2.5 cursor-pointer rounded-xl text-xs font-bold uppercase tracking-wider">
              <Link href={tool.href} title={tool.title}>
                <ToolIcon className={`h-3.5 w-3.5 shrink-0 transition-colors ${active ? 'text-primary' : 'text-muted-foreground/70 group-hover:text-primary-500'}`} />
                <span className="flex-1 truncate">{tool.label}</span>
                {active && <Check className="h-3.5 w-3.5 text-primary" />}
              </Link>
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

// ─── QR Tools dropdown — ONE implementation for both nav modes ───────────────
// With qrMode: active state + instant switch come from the mode store.
// Without: pure path-based (plain links). The <a href> is ALWAYS rendered
// (crawlable, modifier-click opens in new tab).
function QrToolsDropdown({ qrMode, currentPath }: { qrMode?: QrModeNav; currentPath: string | null }) {
  const isActive = qrMode
    ? QR_MODES.includes(qrMode.mode)
    : QR_TOOLS_NAV.some(t => t.href === currentPath);

  const handleItemClick = (e: MouseEvent<HTMLAnchorElement>, href: string) => {
    const mode = QR_HREF_TO_MODE[href];
    if (qrMode && mode) {
      // Allow modifier-clicks to open in a new tab
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      e.preventDefault();
      qrMode.onToolClick(mode);
    }
    // No qrMode → plain navigation (default <a> behaviour)
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button className={`flex items-center gap-1 shrink-0 rounded-xl px-2.5 py-2 text-[10px] font-black uppercase tracking-widest whitespace-nowrap transition-colors duration-100 active:scale-[0.97] ${
          isActive
            ? 'bg-gradient-to-br from-primary-500 to-primary-700 text-white shadow-md shadow-primary-500/20'
            : 'text-muted-foreground hover:text-primary-500 hover:bg-accent data-[state=open]:text-primary data-[state=open]:bg-primary-50 dark:data-[state=open]:bg-primary-900/30'
        }`}>
          <span>QR</span>
          <ChevronDown className="h-3 w-3" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-64 max-h-[62vh] overflow-y-auto rounded-2xl shadow-2xl p-1.5">
        {QR_TOOLS_NAV.map((tool) => {
          const ToolIcon = tool.icon;
          const active = qrMode
            ? QR_HREF_TO_MODE[tool.href] === qrMode.mode
            : currentPath === tool.href;
          return (
            <DropdownMenuItem key={tool.href} asChild className="group gap-2.5 cursor-pointer rounded-xl text-xs font-bold uppercase tracking-wider">
              <Link href={tool.href} title={tool.title} onClick={(e) => handleItemClick(e, tool.href)}>
                <ToolIcon className={`h-3.5 w-3.5 shrink-0 transition-colors ${active ? 'text-primary' : 'text-muted-foreground/70 group-hover:text-primary-500'}`} />
                <span className="flex-1 truncate">{tool.label}</span>
                {active && <Check className="h-3.5 w-3.5 text-primary" />}
              </Link>
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

// ─── GPU-Accelerated Mobile Navigation Drawer — ONE implementation ───────────
// (AppPageShell's version — pure transform/opacity, 60fps, scroll-locked.
//  Works in BOTH shells: ScrollRootProvider context or the [data-scroll-root]
//  DOM fallback in useResolveScrollEl.)
function SiteMobileDrawer({
  isOpen,
  onClose,
  qrMode,
  currentPath,
}: {
  isOpen: boolean;
  onClose: () => void;
  qrMode?: QrModeNav;
  currentPath: string | null;
}) {
  const [mobileQuery, setMobileQuery] = useState('');
  const [expandedCat, setExpandedCat] = useState<string | null>('qr');

  // Lock scroll while the full-screen menu is open
  const { lock: lockScroll, unlock: unlockScroll } = useScrollLock();

  useEffect(() => {
    if (isOpen) {
      lockScroll();
    } else {
      unlockScroll();
      setMobileQuery('');
    }
    return () => unlockScroll();
  }, [isOpen, lockScroll, unlockScroll]);

  // Escape closes the full-screen menu (WAVE parity)
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const isHome = qrMode ? qrMode.mode === 'home' : currentPath === '/';
  const isBlog = !!currentPath && currentPath.startsWith('/blog');

  const handleQrLinkClick = (e: MouseEvent<HTMLAnchorElement>, href: string) => {
    const mode = QR_HREF_TO_MODE[href];
    if (qrMode && mode) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      e.preventDefault();
      qrMode.onToolClick(mode);
      onClose();
    }
    // No qrMode → plain navigation
  };

  const handleOpenMyDesigns = () => {
    onClose();
    window.dispatchEvent(new CustomEvent('OPEN_MY_DESIGNS'));
  };
  const handleOpenHistory = () => {
    onClose();
    window.dispatchEvent(new CustomEvent('OPEN_HISTORY'));
  };

  const categorySections: { key: string; fullLabel: string; items: ToolItem[] }[] = [
    { key: 'qr', fullLabel: 'QR Tools', items: QR_TOOLS_NAV },
    { key: 'barcode', fullLabel: 'Barcode Tools', items: BARCODE_TOOLS_NAV },
    { key: 'calculator', fullLabel: 'Calculators', items: CALCULATOR_TOOLS_NAV },
    { key: 'image', fullLabel: 'Image Tools', items: IMAGE_TOOLS_NAV },
    { key: 'generator', fullLabel: 'Generators', items: GENERATOR_TOOLS_NAV },
    { key: 'pdf', fullLabel: 'PDF Tools', items: PDF_TOOLS_NAV },
  ];

  // Flat search index across every category (WAVE parity: max 14 token matches)
  const mobileSearchIndex = categorySections.flatMap((cat) =>
    cat.items.map((item) => ({ ...item, categoryKey: cat.key, categoryLabel: cat.fullLabel }))
  );

  const mobileSearchResults = (() => {
    const q = mobileQuery.trim().toLowerCase();
    if (!q) return [];
    const tokens = q.split(/\s+/).filter(Boolean);
    return mobileSearchIndex.filter((item) => {
      const hay = `${item.label} ${item.title} ${item.categoryLabel} ${item.href}`.toLowerCase();
      return tokens.every((tok) => hay.includes(tok));
    }).slice(0, 14);
  })();

  return (
    <div
      className="lg:hidden fixed inset-0 z-[300] h-[100dvh] w-full bg-background flex flex-col overflow-hidden overscroll-none"
      role="dialog"
      aria-modal="true"
      aria-label="Mobile navigation"
    >
      {/* Solid Pinned Overlay Top Bar — WAVE h-16 parity with the global header */}
      <div className="h-16 shrink-0 w-full bg-background border-b border-border">
        <div className="h-full flex items-center justify-between gap-1.5 sm:gap-4 px-2 sm:px-4">
          <Link
            href="/"
            onClick={onClose}
            className="flex items-center gap-2 sm:gap-3 shrink-0 group no-underline"
          >
            <div className="w-9 h-9 sm:w-10 sm:h-10 bg-gradient-to-br from-primary-500 to-primary-700 rounded-xl flex items-center justify-center text-white shadow-lg shadow-primary-500/20 shrink-0">
              <QrCode className="w-5 h-5" />
            </div>
            <span className="hidden min-[360px]:inline text-xl sm:text-2xl font-black tracking-tighter text-foreground uppercase whitespace-nowrap leading-none">
              QREndless<span className="text-primary-500">.</span>
            </span>
          </Link>

          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={handleOpenMyDesigns}
              title="My Designs"
              aria-label="My Designs"
              className="p-2 rounded-lg hover:bg-accent text-muted-foreground hover:text-primary-500 transition-colors cursor-pointer"
            >
              <Bookmark size={20} />
            </button>
            <button
              type="button"
              onClick={handleOpenHistory}
              title="History"
              aria-label="History"
              className="p-2 rounded-lg hover:bg-accent text-muted-foreground hover:text-primary-500 transition-colors cursor-pointer"
            >
              <HistoryIcon size={20} />
            </button>
            <ThemeToggle />
            <button
              type="button"
              onClick={onClose}
              aria-label="Close navigation menu"
              className="p-2 rounded-lg hover:bg-accent text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
            >
              <X size={24} />
            </button>
          </div>
        </div>
      </div>

      {/* Scrollable menu body */}
      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain bg-background">
        <div className="p-4 sm:p-6 pb-[max(3.5rem,env(safe-area-inset-bottom))] flex flex-col gap-2">
          {/* Mobile-Only Search Bar Inside Hamburger Menu */}
          <div className="mb-3">
            <div className="flex items-center gap-2.5 bg-muted/60 border border-border rounded-2xl px-3.5 sm:px-4 py-2.5 focus-within:border-primary transition-colors">
              <Search className="h-4 w-4 shrink-0 text-primary-500" aria-hidden="true" />
              <input
                type="search"
                value={mobileQuery}
                onChange={(e) => setMobileQuery(e.target.value)}
                placeholder="Search 264+ tools..."
                aria-label="Search tools in mobile menu"
                className="w-full min-w-0 bg-transparent border-none outline-none text-base sm:text-sm font-bold text-foreground placeholder:text-muted-foreground"
              />
              {mobileQuery && (
                <button
                  type="button"
                  onClick={() => setMobileQuery('')}
                  aria-label="Clear mobile search"
                  className="p-1 rounded-lg text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            {mobileQuery.trim().length > 0 && (
              <div className="mt-2 rounded-2xl border border-border bg-muted/40 p-2 space-y-1 max-h-64 overflow-y-auto overscroll-contain">
                {mobileSearchResults.length > 0 ? (
                  mobileSearchResults.map((tool) => {
                    const ToolIcon = tool.icon;
                    return (
                      <Link
                        key={`${tool.categoryKey}-${tool.href}`}
                        href={tool.href}
                        onClick={() => {
                          setMobileQuery('');
                          onClose();
                        }}
                        className="flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl bg-background hover:bg-primary-50 dark:hover:bg-primary-900/30 transition-colors no-underline"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <ToolIcon className="h-4 w-4 shrink-0 text-primary-500" />
                          <div className="min-w-0">
                            <p className="text-xs font-black uppercase tracking-tight text-foreground truncate">
                              {tool.label}
                            </p>
                            <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground truncate">
                              {tool.categoryLabel}
                            </p>
                          </div>
                        </div>
                        <ArrowRight className="h-3.5 w-3.5 shrink-0 text-primary-500" />
                      </Link>
                    );
                  })
                ) : (
                  <p className="py-4 text-center text-xs font-black uppercase tracking-widest text-muted-foreground">
                    No matching tools found
                  </p>
                )}
              </div>
            )}
          </div>

          <Link
            href="/"
            onClick={onClose}
            className={`p-4 text-2xl font-black uppercase tracking-tighter border-b border-border/60 flex items-center justify-between no-underline ${
              isHome ? 'text-primary dark:text-primary-400' : 'text-foreground'
            }`}
          >
            <span>Home</span>
            <HomeIcon size={20} className="opacity-60" />
          </Link>

          {/* Bold Uppercase Tool Category Accordions inside Mobile Menu */}
          <div className="pt-2 space-y-1">
            {categorySections.map((section) => {
              const isExpanded = expandedCat === section.key;
              return (
                <div key={section.key} className="border-b border-border/60">
                  <button
                    type="button"
                    onClick={() => setExpandedCat((prev) => (prev === section.key ? null : section.key))}
                    aria-expanded={isExpanded}
                    className="w-full p-4 flex items-center justify-between text-xl font-black uppercase tracking-tighter text-foreground hover:text-primary-500 transition-colors cursor-pointer"
                  >
                    <span>{section.fullLabel}</span>
                    <ChevronRight
                      size={20}
                      className={`transition-transform duration-200 text-muted-foreground ${
                        isExpanded ? 'rotate-90 text-primary-500' : ''
                      }`}
                    />
                  </button>

                  {isExpanded && (
                    <div className="px-4 pb-4 grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                      {section.items.map((tool) => {
                        const ToolIcon = tool.icon;
                        const active = qrMode && section.key === 'qr'
                          ? QR_HREF_TO_MODE[tool.href] === qrMode.mode
                          : currentPath === tool.href;
                        return (
                          <Link
                            key={tool.href}
                            href={tool.href}
                            title={tool.title}
                            onClick={(e) => {
                              if (section.key === 'qr') handleQrLinkClick(e, tool.href);
                              else onClose();
                            }}
                            className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-black uppercase tracking-tight transition-colors no-underline ${
                              active
                                ? 'bg-gradient-to-br from-primary-500 to-primary-700 text-white shadow-sm'
                                : 'bg-muted/50 text-foreground hover:bg-primary-50 dark:hover:bg-primary-900/30 hover:text-primary'
                            }`}
                          >
                            <ToolIcon
                              className={`h-4 w-4 shrink-0 ${active ? 'text-white' : 'text-primary-500'}`}
                            />
                            <span className="truncate">{tool.label}</span>
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Blog placed cleanly at the end after all category accordions */}
          <Link
            href="/blog/"
            onClick={onClose}
            className={`p-4 text-2xl font-black uppercase tracking-tighter border-b border-border/60 flex items-center justify-between no-underline ${
              isBlog ? 'text-primary dark:text-primary-400' : 'text-foreground'
            }`}
          >
            <span>Blog</span>
            <BookOpen size={20} className="opacity-60" />
          </Link>

          <div className="mt-6 px-4 pb-8">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary-50 dark:bg-primary-900/30 text-primary text-[10px] font-black uppercase tracking-widest border border-primary-100 dark:border-primary-800">
              <QrCode className="w-4 h-4" /> All 264+ Browser Tools Client-Side
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── THE Global Header — one implementation for the whole site ───────────────
// Sticky in body-scrolling contexts (blog/legal); a no-op inside the fixed
// shell layouts (their main scrolls instead, header is already at top).

function SiteHeaderImpl({ qrMode }: { qrMode?: QrModeNav }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [currentPath, setCurrentPath] = useState<string | null>(null);

  useEffect(() => {
    // SSR-safe: set the real path on the first microtask after mount.
    queueMicrotask(() => setCurrentPath(window.location.pathname));
  }, []);

  // ── Global persistence buttons (My Designs / History) ──
  const handleOpenMyDesigns = useCallback(() => {
    window.dispatchEvent(new CustomEvent('OPEN_MY_DESIGNS'));
  }, []);
  const handleOpenHistory = useCallback(() => {
    window.dispatchEvent(new CustomEvent('OPEN_HISTORY'));
  }, []);

  return (
    <TooltipProvider delayDuration={300}>
      <Fragment>
        {/* Header stays above the nav overlay (zIndex 300) + drawer (z-[310]) so the hamburger remains tappable to close, but below viewer fullscreen (z-[330]).
            WAVE design lock: h-16 bar, max-w-7xl centered container, translucent
            white/slate-900 surface with backdrop blur + slate borders
            (QrendlessHeader.tsx parity). */}
        <header
          className="sticky top-0 shrink-0 w-full bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 z-[320] pt-[max(0px,env(safe-area-inset-top))]"
          style={{ contain: 'style paint' }}
        >
          <div className="max-w-7xl mx-auto px-3 sm:px-4 h-16 w-full flex items-center justify-between gap-1.5 sm:gap-4">
            {/* Brand / Home link */}
            <Link
              href="/"
              onClick={qrMode?.onHomeClick}
              className="flex items-center gap-2 sm:gap-2.5 shrink-0 rounded-lg px-1.5 sm:px-2 py-1.5 sm:py-1 hover:bg-accent/50 active:scale-[0.97] transition-transform duration-100 touch-manipulation min-h-[44px] sm:min-h-[36px] no-underline"
            >
              <div className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl bg-gradient-to-br from-primary-500 to-primary-700 shadow-lg shadow-primary-500/20 shrink-0 group-hover:scale-110 group-hover:rotate-3 transition-all duration-300">
                <QrCode className="h-5 w-5 text-white" />
              </div>
              {/* Mobile-first: wordmark hidden below 360px so the 44px control row
                  (Bookmarks · History · Theme · Menu) can never overflow the
                  viewport on the smallest phones (320px). Icon logo stays. */}
              <span className="hidden min-[360px]:inline text-xl sm:text-2xl font-black uppercase tracking-tighter text-foreground leading-none whitespace-nowrap">QREndless<span className="text-primary-500">.</span></span>
            </Link>

            {/* ── Desktop navigation: QR tools + category dropdowns ── */}
            <nav className="hidden lg:flex items-center gap-1 ml-4" role="navigation" aria-label="Tool navigation">
              <QrToolsDropdown qrMode={qrMode} currentPath={currentPath} />
              <CategoryDropdown label="Barcode" items={BARCODE_TOOLS_NAV} currentPath={currentPath} />
              <CategoryDropdown label="Calculator" items={CALCULATOR_TOOLS_NAV} currentPath={currentPath} />
              <CategoryDropdown label="Image" items={IMAGE_TOOLS_NAV} currentPath={currentPath} />
              <CategoryDropdown label="Generator" items={GENERATOR_TOOLS_NAV} currentPath={currentPath} />
              <CategoryDropdown label="PDF" items={PDF_TOOLS_NAV} currentPath={currentPath} />
              {/* Blog link — WAVE design: sits after the PDF dropdown, active on /blog* */}
              <Link
                href="/blog/"
                className={`px-2.5 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-colors whitespace-nowrap no-underline ${
                  currentPath?.startsWith('/blog')
                    ? 'text-primary dark:text-primary-400'
                    : 'text-muted-foreground hover:text-primary-500'
                }`}
              >
                Blog
              </Link>
            </nav>

            <div className="flex-1" />

            {/* Right side: Persistence buttons + Theme toggle + Mobile hamburger
                WAVE parity: compact p-2 rounded-lg ghost buttons (icon 20px) with
                44px touch targets preserved on mobile. */}
            <div className="flex items-center gap-0.5 sm:gap-1 shrink-0">
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-11 w-11 sm:h-9 sm:w-9 rounded-lg text-muted-foreground hover:text-primary-500 hover:bg-accent active:scale-[0.97] transition-all duration-200"
                    onClick={handleOpenMyDesigns}
                    aria-label="My Designs"
                  >
                    <Bookmark className="h-5 w-5" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent><p className="text-xs">My Designs</p></TooltipContent>
              </Tooltip>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-11 w-11 sm:h-9 sm:w-9 rounded-lg text-muted-foreground hover:text-primary-500 hover:bg-accent active:scale-[0.97] transition-all duration-200"
                    onClick={handleOpenHistory}
                    aria-label="History"
                  >
                    <HistoryIcon className="h-5 w-5" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent><p className="text-xs">History</p></TooltipContent>
              </Tooltip>

              <div className="w-px h-5 bg-border/50 mx-0.5 hidden sm:block" />

              <ThemeToggle />
              <button
                type="button"
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
                aria-expanded={mobileMenuOpen}
                className="lg:hidden p-2 rounded-lg hover:bg-accent text-muted-foreground hover:text-foreground transition-colors cursor-pointer min-h-[44px] min-w-[44px] flex items-center justify-center"
                style={{ touchAction: 'manipulation', WebkitTapHighlightColor: 'transparent' }}
              >
                {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
              </button>
            </div>
          </div>
        </header>
        {/* Drawer rendered OUTSIDE <header> — header has `contain: layout style paint`
            which clips position:fixed children to the header's bounds. */}
        <SiteMobileDrawer
          isOpen={mobileMenuOpen}
          onClose={() => setMobileMenuOpen(false)}
          qrMode={qrMode}
          currentPath={currentPath}
        />
      </Fragment>
    </TooltipProvider>
  );
}

export const SiteHeader = memo(SiteHeaderImpl);

export default SiteHeader;
