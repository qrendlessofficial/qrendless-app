/**
 * RelatedCalculatorTools — shared grid of ALL 27 calculator tools.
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
 * Canonical, alphabetised list of ALL 27 calculator tools.
 * Order: alphabetised by `label` (Age Calculator first, Tip Calculator last).
 */
export const ALL_CALCULATOR_TOOLS: CalculatorTool[] = [
  { href: '/age-calculator/',                label: 'Age Calculator',                icon: Calendar,         subtitle: 'Calculate age from birthdate' },
  { href: '/auto-loan-calculator/',          label: 'Auto Loan Calculator',         icon: Car,              subtitle: 'Estimate monthly car payments' },
  { href: '/basic-calculator/',              label: 'Basic Calculator',             icon: Calculator,       subtitle: 'Simple arithmetic calculator' },
  { href: '/bmi-calculator/',                label: 'BMI Calculator',               icon: HeartPulse,       subtitle: 'Body Mass Index from height & weight' },
  { href: '/compound-interest-calculator/',  label: 'Compound Interest Calculator', icon: TrendingUp,      subtitle: 'Project savings growth over time' },
  { href: '/concrete-calculator/',           label: 'Concrete Calculator',          icon: Building,        subtitle: 'Estimate concrete volume for pours' },
  { href: '/date-calculator/',               label: 'Date Calculator',              icon: CalendarDays,    subtitle: 'Days/months/years between dates' },
  { href: '/discount-calculator/',           label: 'Discount Calculator',          icon: Percent,         subtitle: 'Sale price from discount %' },
  { href: '/fraction-calculator/',           label: 'Fraction Calculator',          icon: Divide,          subtitle: 'Add, subtract, multiply, divide fractions' },
  { href: '/fuel-cost-calculator/',          label: 'Fuel Cost Calculator',        icon: Fuel,            subtitle: 'Trip fuel cost from MPG & distance' },
  { href: '/gpa-calculator/',                label: 'GPA Calculator',              icon: GraduationCap,   subtitle: 'Grade point average from courses' },
  { href: '/income-calculator/',             label: 'Income Calculator',           icon: Wallet,          subtitle: 'Annual, monthly, hourly income' },
  { href: '/loan-calculator/',               label: 'Loan Calculator',             icon: Landmark,        subtitle: 'Monthly payment for any loan' },
  { href: '/markup-calculator/',             label: 'Markup Calculator',            icon: Tag,             subtitle: 'Selling price from cost & markup %' },
  { href: '/mortgage-calculator/',           label: 'Mortgage Calculator',         icon: Home,            subtitle: 'Monthly home loan payment' },
  { href: '/percentage-calculator/',         label: 'Percentage Calculator',       icon: PercentCircle,   subtitle: 'Percent of, increase, decrease' },
  { href: '/quadratic-equation-calculator/', label: 'Quadratic Equation Calculator', icon: FunctionSquare, subtitle: 'Solve ax² + bx + c = 0' },
  { href: '/retirement-calculator/',         label: 'Retirement Calculator',       icon: PiggyBank,       subtitle: 'Project retirement savings' },
  { href: '/roi-calculator/',                label: 'ROI Calculator',              icon: LineChart,       subtitle: 'Return on investment percentage' },
  { href: '/salary-calculator/',             label: 'Salary Calculator',           icon: Banknote,        subtitle: 'Annual, monthly, hourly, daily salary' },
  { href: '/sales-tax-calculator/',          label: 'Sales Tax Calculator',        icon: Receipt,         subtitle: 'Final price with sales tax' },
  { href: '/scientific-calculator/',         label: 'Scientific Calculator',       icon: FlaskConical,    subtitle: 'Trig, log, exp, powers, roots' },
  { href: '/square-footage-calculator/',     label: 'Square Footage Calculator',   icon: Ruler,           subtitle: 'Area in square feet from dimensions' },
  { href: '/statistics-calculator/',         label: 'Statistics Calculator',       icon: BarChart3,       subtitle: 'Mean, median, mode, std dev' },
  { href: '/time-card-calculator/',          label: 'Time Card Calculator',       icon: Clock,           subtitle: 'Work hours and pay from time cards' },
  { href: '/tip-calculator/',                label: 'Tip Calculator',              icon: Utensils,        subtitle: 'Tip amount and total bill' },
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
        <div className="mb-5 flex flex-wrap items-baseline gap-x-3 gap-y-1 border-b-2 border-foreground/80 pb-3 sm:mb-6">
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
