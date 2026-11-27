import type { Metadata } from 'next';
import Link from 'next/link';
import { ContentPageHeader } from '@/components/shared/ContentPageShell';
import PremiumFooter from '@/components/shared/PremiumFooter';
import { buildSeoTitle, buildSeoDescription } from '@/lib/meta-length';
import { NEW_CALCULATORS } from '@/lib/calculator-catalog';
import type { LucideIcon } from 'lucide-react';
import {
  Calculator, Percent, FunctionSquare, BarChart3, CalendarDays, CalendarRange,
  ClipboardList, ArrowLeftRight, GraduationCap, BookOpen, DollarSign, Landmark, Car,
  TrendingUp, PiggyBank, Banknote, Receipt, Stamp, Tag, Fuel, HardHat, Ruler, Activity, Hash,
  Coins, Wallet, Shapes, Sigma,
} from '@/components/shared/sprite-icons';

const SEO_TITLE = 'All Calculators — Financial, Math & Everyday Tools, Free and On-Device';
const SEO_DESC =
  'Every QREndless calculator in one place: free tools for finance, math, and everyday life — mortgage, loans, statistics, geometry, conversions and more. All run in your browser.';

/**
 * Pre-existing QREndless calculators (predating the calculator.net parity
 * suite). Grouped into the same three sections the suite uses so the hub
 * reads as one coherent catalogue.
 */
interface HubTool {
  name: string;
  path: string;
  icon: LucideIcon;
  blurb: string;
}

const EXISTING_FINANCIAL: HubTool[] = [
  { name: 'Mortgage Calculator', path: '/mortgage-calculator/', icon: Landmark, blurb: 'Monthly payment for a home loan with full yearly breakdown.' },
  { name: 'Loan Calculator', path: '/loan-calculator/', icon: DollarSign, blurb: 'Monthly payment, total interest and payoff for any loan.' },
  { name: 'Auto Loan Calculator', path: '/auto-loan-calculator/', icon: Car, blurb: 'Car financing payment with trade-in and sales tax inputs.' },
  { name: 'Compound Interest Calculator', path: '/compound-interest-calculator/', icon: TrendingUp, blurb: 'Growth of savings or investments with regular contributions.' },
  { name: 'Retirement Calculator', path: '/retirement-calculator/', icon: PiggyBank, blurb: 'Whether your savings reach your retirement income target.' },
  { name: 'Salary Calculator', path: '/salary-calculator/', icon: Banknote, blurb: 'Take-home pay from salary with common deductions.' },
  { name: 'Income Tax Calculator', path: '/income-calculator/', icon: Receipt, blurb: 'Income tax and take-home paycheck estimates.' },
  { name: 'Sales Tax Calculator', path: '/sales-tax-calculator/', icon: Stamp, blurb: 'Add or remove sales tax, with combined state + local rates.' },
  { name: 'Markup Calculator', path: '/markup-calculator/', icon: Tag, blurb: 'Selling price from cost and markup percentage.' },
  { name: 'Tip Calculator', path: '/tip-calculator/', icon: Coins, blurb: 'Tip amount and per-person split from any bill.' },
  { name: 'Discount Calculator', path: '/discount-calculator/', icon: Wallet, blurb: 'Sale price and savings from list price and percent off.' },
  { name: 'Fuel Cost Calculator', path: '/fuel-cost-calculator/', icon: Fuel, blurb: 'Trip fuel cost from distance, efficiency and pump price.' },
];

const EXISTING_MATH: HubTool[] = [
  { name: 'Basic Calculator', path: '/basic-calculator/', icon: Calculator, blurb: 'Everyday arithmetic with a full keypad and running tape.' },
  { name: 'Percentage Calculator', path: '/percentage-calculator/', icon: Percent, blurb: 'Percent of, percent change, increase and decrease.' },
  { name: 'Scientific Calculator', path: '/scientific-calculator/', icon: FunctionSquare, blurb: 'Trig, logs, powers and constants in a scientific keypad.' },
  { name: 'Fraction Calculator', path: '/fraction-calculator/', icon: Shapes, blurb: 'Add, subtract, multiply and divide fractions with simplification.' },
  { name: 'Statistics Calculator', path: '/statistics-calculator/', icon: BarChart3, blurb: 'Mean, median, mode, range, variance and standard deviation.' },
  { name: 'Quadratic Equation Calculator', path: '/quadratic-equation-calculator/', icon: Sigma, blurb: 'Roots, discriminant and vertex of any quadratic equation.' },
];

const EXISTING_OTHER: HubTool[] = [
  { name: 'Age Calculator', path: '/age-calculator/', icon: CalendarDays, blurb: 'Exact age in years, months, days — down to the second.' },
  { name: 'Date Calculator', path: '/date-calculator/', icon: CalendarRange, blurb: 'Days between dates, or add and subtract from any date.' },
  { name: 'Time Card Calculator', path: '/time-card-calculator/', icon: ClipboardList, blurb: 'Weekly timesheet totals with breaks, ready to print.' },
  { name: 'Unit Converter', path: '/unit-converter/', icon: ArrowLeftRight, blurb: 'Length, weight, temperature, area, speed and volume units.' },
  { name: 'GPA Calculator', path: '/gpa-calculator/', icon: GraduationCap, blurb: 'Grade point average from courses, credits and grades.' },
  { name: 'Square Footage Calculator', path: '/square-footage-calculator/', icon: Ruler, blurb: 'Area of rooms and lots in square feet, metres and more.' },
  { name: 'Concrete Calculator', path: '/concrete-calculator/', icon: HardHat, blurb: 'Bags or yards of concrete for slabs, footings and tubes.' },
  { name: 'BMI Calculator', path: '/bmi-calculator/', icon: Activity, blurb: 'Body Mass Index from height and weight, with categories.' },
  { name: 'Check Digit Calculator', path: '/check-digit-calculator/', icon: Hash, blurb: 'Compute or verify check digits for GTIN, UPC and EAN codes.' },
];

const financial = [
  ...EXISTING_FINANCIAL,
  ...NEW_CALCULATORS.filter((c) => c.category === 'financial').map((c) => ({ name: c.name, path: `/${c.slug}/`, icon: c.icon, blurb: c.blurb })),
].sort((a, b) => a.name.localeCompare(b.name));

const math = [
  ...EXISTING_MATH,
  ...NEW_CALCULATORS.filter((c) => c.category === 'math').map((c) => ({ name: c.name, path: `/${c.slug}/`, icon: c.icon, blurb: c.blurb })),
].sort((a, b) => a.name.localeCompare(b.name));

const other = [
  ...EXISTING_OTHER,
  ...NEW_CALCULATORS.filter((c) => c.category === 'other').map((c) => ({ name: c.name, path: `/${c.slug}/`, icon: c.icon, blurb: c.blurb })),
].sort((a, b) => a.name.localeCompare(b.name));

const TOTAL = financial.length + math.length + other.length;

const itemSchema = {
  '@context': 'https://schema.org',
  '@type': 'CollectionPage',
  name: 'All Calculators',
  description: SEO_DESC,
  url: 'https://qrendless.pro/calculators/',
  isPartOf: { '@type': 'WebSite', name: 'QREndless', url: 'https://qrendless.pro/' },
  mainEntity: {
    '@type': 'ItemList',
    numberOfItems: TOTAL,
    itemListElement: [...financial, ...math, ...other].map((t, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: t.name,
      url: `https://qrendless.pro${t.path}`,
    })),
  },
};

export const metadata: Metadata = {
  title: buildSeoTitle(SEO_TITLE),
  description: buildSeoDescription(SEO_DESC),
  alternates: { canonical: 'https://qrendless.pro/calculators/' },
  openGraph: {
    title: buildSeoTitle(SEO_TITLE),
    description: buildSeoDescription(SEO_DESC),
    url: 'https://qrendless.pro/calculators/',
  },
  robots: { index: true, follow: true },
};

function ToolCard({ name, path, blurb, icon: Icon }: HubTool) {
  return (
    <Link
      href={path}
      className="group flex flex-col gap-1.5 rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/40 hover:bg-accent/40 no-underline min-h-[44px]"
    >
      <span className="flex items-center gap-2">
        <Icon className="h-4 w-4 text-muted-foreground/60 group-hover:text-primary shrink-0 transition-colors" />
        <span className="text-sm font-semibold leading-snug text-foreground group-hover:text-primary transition-colors">{name}</span>
      </span>
      <span className="text-xs leading-relaxed text-muted-foreground line-clamp-2">{blurb}</span>
    </Link>
  );
}

function Section({ id, heading, blurb, tools }: { id: string; heading: string; blurb: string; tools: HubTool[] }) {
  return (
    <section id={id} className="scroll-mt-24" aria-labelledby={`${id}-heading`}>
      <div className="mb-4">
        <h2 id={`${id}-heading`} className="text-lg sm:text-xl font-bold tracking-tight text-foreground">
          {heading} <span className="font-mono text-xs font-bold text-muted-foreground/60">({tools.length})</span>
        </h2>
        <p className="mt-1 text-sm text-muted-foreground max-w-2xl">{blurb}</p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {tools.map((t) => (
          <ToolCard key={t.path} {...t} />
        ))}
      </div>
    </section>
  );
}

export default function CalculatorsHubPage() {
  return (
    <div className="min-h-dvh flex flex-col bg-background">
      <ContentPageHeader />
      <main className="flex-1">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-12 pb-[max(2rem,env(safe-area-inset-bottom)+2rem)]">
          <header className="mb-8 sm:mb-10">
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-2">
              QREndless · Free · 100% on-device
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              All Calculators <span className="font-mono text-base font-bold text-muted-foreground/60">({TOTAL})</span>
            </h1>
            <p className="mt-3 text-sm sm:text-base leading-relaxed text-muted-foreground max-w-3xl">
              Every calculator on QREndless, grouped the way you use them — money, math, and daily life.
              Each tool runs entirely in your browser: nothing you type is uploaded, no account is needed,
              and every result recomputes as you type. Pick a category below or search this page with
              your browser&apos;s find-in-page.
            </p>
          </header>

          <nav aria-label="Calculator categories" className="mb-8 flex flex-wrap gap-2">
            <a href="#financial" className="rounded-full border border-border px-3 py-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground hover:border-primary/40 transition-colors no-underline min-h-[36px] inline-flex items-center">Financial ({financial.length})</a>
            <a href="#math" className="rounded-full border border-border px-3 py-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground hover:border-primary/40 transition-colors no-underline min-h-[36px] inline-flex items-center">Math ({math.length})</a>
            <a href="#other" className="rounded-full border border-border px-3 py-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground hover:border-primary/40 transition-colors no-underline min-h-[36px] inline-flex items-center">Other &amp; Daily Life ({other.length})</a>
          </nav>

          <div className="space-y-10 sm:space-y-12">
            <Section
              id="financial"
              heading="Financial Calculators"
              blurb="Mortgages and refinancing in the US, UK and Canada, loans of every kind, investing and retirement math, debt payoff, taxes, and business pricing — with amortization tables, balance charts and worked schedules on every tool."
              tools={financial}
            />
            <Section
              id="math"
              heading="Math Calculators"
              blurb="Arithmetic helpers, algebra and number theory, statistics with shaded distribution charts, geometry solvers with to-scale drawings, and number-base converters — all showing their working, not just the answer."
              tools={math}
            />
            <Section
              id="other"
              heading="Other &amp; Daily Life Calculators"
              blurb="Dates, times and timesheets, DIY building materials, electricity and network math, science converters, and practical everyday tools — from sleep cycles to subnet masks."
              tools={other}
            />
          </div>

          <div className="mt-10 rounded-xl border border-border bg-card p-4 sm:p-6">
            <h2 className="text-sm font-bold text-foreground mb-2">Why every tool here is different</h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              All {TOTAL} calculators are real browser-based applications, not form wrappers around a server:
              the math runs on your device, works offline once the page has loaded, respects your privacy,
              and is free with no usage limits. Every page is mobile-first — try any tool on your phone.
            </p>
          </div>
        </div>
      </main>
      <div className="mt-auto">
        <PremiumFooter />
      </div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(itemSchema) }} />
    </div>
  );
}
