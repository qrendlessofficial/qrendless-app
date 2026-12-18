'use client';

/**
 * Loan Calculator — unified landing data (master structure: barcode-enhancer).
 *
 * Migrated 1:1 from the content that previously lived in LoanCalculatorClient.tsx:
 * - the shell's `features` prop → features spotlights
 * - HOW_IT_WORKS + the guide's 6-step walkthrough → steps (4)
 * - USE_CASES → useCases (gradient)
 * - the guide's "Common Loan Types" facts → types
 * - the guide's "Short vs Long Loan Terms" table → compare panel
 * - the guide's amortization/principal/APR/payoff-tips prose → problems + FAQ
 * - the shell's `faqs` prop → FAQ items 1-4 (verbatim)
 * - GeneratorToolShell's final CTA → finalCta
 *
 * Security wording is adapted honestly: this tool is pure browser math —
 * nothing is uploaded because there is nothing to upload.
 *
 * Sections omitted (no real tool content — never invented):
 * - demo: the framework's demo block is a hard 3:4 portrait frame (864×1152
 *   defaults) sized for /public/demo-images/*.png. This tool's real demo
 *   image is a 1344×768 landscape webp rendered by the existing
 *   <ToolDemoImage />, which the client keeps verbatim right below the tool.
 * - formats: the calculator has no downloadable output formats.
 */

import type { ToolLandingData } from '@/components/shared/tool-landing/types';
import {
  DollarSign,
  TrendingUp,
  Table as TableIcon,
  Calendar,
  Car,
  CreditCard,
  GraduationCap,
  Landmark,
  Briefcase,
  Calculator,
  Percent,
  Shield,
  WifiOff,
  EyeOff,
  RefreshCw,
} from '@/components/shared/sprite-icons';

export const loanCalculatorLanding: ToolLandingData = {
  // ─── SEO hero (rendered as <h2> — the single page <h1> stays in the hero chrome) ──
  heroTitle: 'Loan Calculator',
  heroDescription:
    'Free loan calculator. Enter loan amount, annual interest rate, and term in years or months. See monthly payment, total paid, total interest, and a 3-month amortization sample.',

  // ─── How it works (4 steps) ───
  steps: {
    header: {
      badge: 'How It Works',
      title: 'Your Loan Payment in Four Steps',
      description:
        'Three numbers in, a full cost breakdown out — recalculated instantly as you type.',
    },
    items: [
      {
        num: '01',
        title: 'Enter the Loan Amount',
        description:
          'Type the principal you want to borrow — the amount the bank hands you before any interest is added.',
        icon: DollarSign,
        details: [
          'For a car: vehicle price − down payment − trade-in',
          'Defaults to the $25,000 example so results show immediately',
        ],
      },
      {
        num: '02',
        title: 'Set Rate + Term',
        description:
          'Enter the annual interest rate (APR) as a percent and the loan term — pick years or months.',
        icon: Calendar,
        details: [
          '5 years = 60 monthly payments — converted automatically',
          'Variable-rate loans: use the introductory rate as an estimate only',
          'APR is best if you know it — it includes fees',
        ],
      },
      {
        num: '03',
        title: 'Read the Headline Results',
        description:
          'The big number is the monthly payment. Below it: total paid over the loan life and total interest cost.',
        icon: TrendingUp,
        details: [
          'Monthly payment from the standard amortization formula',
          'Total paid = the lifetime cost of the loan',
          'Total interest = the cost of borrowing itself',
        ],
      },
      {
        num: '04',
        title: 'Scan the Amortization Sample',
        description:
          'The first 3 months are broken out to show how each payment splits between interest and principal.',
        icon: TableIcon,
        details: [
          'Early payments are mostly interest',
          'Later payments are mostly principal',
          'Watch the balance decline month by month',
        ],
      },
    ],
  },

  // ─── Feature spotlights ───
  features: {
    header: {
      badge: 'Features',
      title: 'Why Use This Free Loan Calculator',
      description:
        'Real bank math, real totals, zero guesswork — everything a fixed-rate loan will actually cost you.',
    },
    items: [
      {
        icon: DollarSign,
        title: 'Monthly Payment',
        description:
          'Standard amortization formula M = P × [r(1+r)^n] / [(1+r)^n − 1] computes the exact monthly payment for any fixed-rate loan.',
        details: [
          'The same equation every bank, credit union, and SBA lender uses',
          'r = monthly rate = annual rate ÷ 12 ÷ 100',
          'n = total number of monthly payments',
          'A 0% rate simply divides the principal by the number of payments',
        ],
        badges: ['Bank formula', 'Exact'],
        color: 'from-primary-gradient-from to-primary-gradient-to',
      },
      {
        icon: TrendingUp,
        title: 'Total Interest',
        description:
          'See exactly how much you will pay in interest over the life of the loan, plus total of all payments combined.',
        details: [
          'Lifetime cost of borrowing, not just the monthly payment',
          'A 6-year car loan at 8% can cost more interest than a 4-year loan at 10%',
          'Interest is charged on the outstanding balance every month',
          'Total paid = monthly payment × number of payments',
        ],
        badges: ['Lifetime cost', 'Totals'],
        color: 'from-primary to-primary',
      },
      {
        icon: Calendar,
        title: 'Years or Months',
        description:
          'Toggle the loan term between years and months. Perfect for short-term personal loans or long mortgages on the same form.',
        details: [
          'Enter 5 years or 60 months — the tool converts internally',
          'The "= 60 monthly payments" line confirms the conversion',
          'Works for 12-month plans and 30-year mortgages alike',
          'Term is the biggest lever on total cost after the rate',
        ],
        badges: ['Years ⇄ Months', 'Auto-convert'],
        color: 'from-amber-600 to-amber-500',
      },
      {
        icon: TableIcon,
        title: 'Amortization Sample',
        description:
          'A 3-month preview shows how each payment splits between interest and principal — and your declining balance over time.',
        details: [
          'First 3 payments broken out: payment, interest, principal, balance',
          'On the $25,000 / 7.5% / 60-month example, month 1 interest is $156.25',
          'By month 60 the interest portion falls to about $3.12',
          'The shift from interest-heavy to principal-heavy is every loan\'s shape',
        ],
        badges: ['3-month sample', 'Declining balance'],
        color: 'from-teal-600 to-teal-500',
      },
    ],
  },

  // ─── Type / mode cards — the real loan types from the guide ───
  types: {
    header: {
      badge: 'Loan Types',
      title: 'Works for Every Fixed-Rate Loan',
      description:
        'Car, personal, student, mortgage, balance transfer, or business — the amortization math is the same. Only the rate, term, and principal change.',
    },
    items: [
      {
        icon: Car,
        title: 'Auto Loans',
        description: '36 to 84 months at 4–10% APR for new cars, 5–15% for used. Secured by the vehicle.',
        when: 'Comparing 36, 48, 60, and 72-month dealer offers against a credit union rate.',
      },
      {
        icon: CreditCard,
        title: 'Personal Loans',
        description: '12 to 60 months at 6–36% APR. Usually unsecured, so no collateral — lower rates need good credit (700+).',
        when: 'Debt consolidation, home repairs, or a major purchase before you sign.',
      },
      {
        icon: GraduationCap,
        title: 'Student Loans',
        description: '5 to 20 years at 3–12% APR. Federal loans have income-driven repayment and forgiveness; private loans do not.',
        when: 'Private-loan estimates and refinances — federal loans follow different rules.',
      },
      {
        icon: Landmark,
        title: 'Mortgages',
        description: '15 or 30 years at 3–8% APR. Secured by the home; escrow for tax and insurance is not included here.',
        when: 'A quick principal-and-interest estimate — for full PITI use the dedicated mortgage calculator.',
      },
      {
        icon: RefreshCw,
        title: 'Balance Transfers',
        description: '12 to 24 months at 0%, then 15–25% after the intro period ends.',
        when: 'Modeling the payoff plan — pay it off before the intro period ends or deferred interest kicks in.',
      },
      {
        icon: Briefcase,
        title: 'Business Loans',
        description: '1 to 10 years at 5–30% APR. SBA 7(a) loans are capped at 11.75% APR for most borrowers.',
        when: 'Estimating SBA, equipment, or working-capital payments for cash-flow planning.',
      },
    ],
  },

  // ─── Live controls ───
  controls: {
    header: {
      badge: 'Tool Controls',
      title: 'Three Inputs, Instant Answers',
      description:
        'Amount, rate, term — everything recalculates live, with no button to press.',
    },
    items: [
      {
        icon: DollarSign,
        title: 'Loan Amount Input',
        description:
          'Type any principal — the $25,000 example is pre-filled so you see real numbers immediately.',
      },
      {
        icon: Percent,
        title: 'Annual Rate Input',
        description:
          'APR as a percent with 0.01 steps — 0% promo math works too.',
      },
      {
        icon: Calendar,
        title: 'Years / Months Toggle',
        description:
          'Tabs switch the term unit; the "= N monthly payments" line confirms the conversion.',
      },
      {
        icon: TrendingUp,
        title: 'Live Results Panel',
        description:
          'Monthly payment, total paid, total interest, and the amortization sample update as you type.',
      },
    ],
  },

  // ─── Compare mode — the guide's real term trade-off table ───
  compare: {
    badge: 'Term Trade-offs',
    title: 'Short vs Long Loan Terms',
    description:
      'Loan term is the biggest lever after interest rate. A shorter term means higher monthly payments but lower total interest — a longer term flips that trade-off. Same $25,000 loan at 7.5% APR:',
    bullets: [
      '3 years (36 months) — $777.50/mo, $2,990 total interest',
      '5 years (60 months) — $501.92/mo, $5,115 total interest',
      '7 years (84 months) — $382.91/mo, $7,364 total interest',
      '5 → 7 years: the payment drops $119 but interest grows $2,249',
      '5 → 3 years: the payment rises $276 but interest shrinks $2,125',
      'Pick the term that fits your cash flow — but know the trade-off',
    ],
    beforeLabel: '3 YEARS',
    afterLabel: '7 YEARS',
  },

  // ─── Security ───
  security: {
    header: {
      badge: 'Privacy & Security',
      title: 'Your Numbers Never Leave Your Device',
      description:
        'This calculator is pure browser math — no server, no API, no storage.',
    },
    items: [
      {
        icon: Shield,
        title: 'Runs Entirely in Your Browser',
        description:
          'All calculations run entirely in your browser using JavaScript. Your loan amount and rate never leave your device.',
      },
      {
        icon: WifiOff,
        title: 'No Server, No API Call',
        description:
          'The amortization math is plain JavaScript on the page — there is no backend to send anything to.',
      },
      {
        icon: EyeOff,
        title: 'Nothing Stored or Tracked',
        description:
          'No signup, no tracking, no saved history. Your numbers stay in this tab and disappear when you close it.',
      },
      {
        icon: Calculator,
        title: 'Pure Math, No Surprises',
        description:
          'The same standard formula banks use — no hidden assumptions and no data collection behind the results.',
      },
    ],
  },

  // ─── Use cases (gradient) ───
  useCases: {
    header: {
      badge: 'Use Cases',
      title: 'Loan Calculator for Every Need',
      description:
        "From the dealership to the lender's office — know the real cost before you sign anything.",
    },
    items: [
      {
        icon: Car,
        title: 'Auto Loans',
        description:
          'Estimate a car loan monthly payment before walking into the dealership. Compare 36, 48, 60, and 72-month terms at the dealer APR vs a credit union rate.',
        tags: ['Dealer APR', 'Credit union'],
      },
      {
        icon: CreditCard,
        title: 'Personal Loans',
        description:
          'Plan an unsecured personal loan for debt consolidation, home repairs, or a major purchase — see total interest before signing.',
        tags: ['Consolidation', 'Repairs'],
      },
      {
        icon: GraduationCap,
        title: 'Student Loans',
        description:
          'Project monthly payments on a private student loan or refinance. Federal loans use different rules; use this for private-loan estimates only.',
        tags: ['Private loans', 'Refinance'],
      },
      {
        icon: RefreshCw,
        title: 'Refinance Shoppers',
        description:
          'Compare your current monthly payment against a refinance offer at a lower rate or shorter term to see interest savings.',
        tags: ['Lower rate', 'Shorter term'],
      },
      {
        icon: Landmark,
        title: 'Mortgage Estimates',
        description:
          'Quick mortgage estimate without escrow (tax/insurance). For a full PITI breakdown, use the dedicated mortgage calculator on this site.',
        tags: ['P&I only', '15 / 30 yr'],
      },
      {
        icon: Briefcase,
        title: 'Business Loans',
        description:
          'Estimate an SBA loan, equipment financing, or working-capital loan payment before meeting a lender — useful for cash-flow planning.',
        tags: ['SBA', 'Equipment'],
      },
    ],
  },

  // ─── Problems solved ───
  problems: {
    header: {
      badge: 'Problems Solved',
      title: 'Borrowing Headaches, Solved',
      description:
        'The traps that make loans expensive — and how exact amortization math defuses each one.',
    },
    items: [
      {
        problem:
          'Dealer quotes focus on the monthly payment and hide the total cost of the loan.',
        solution:
          'Total paid and total interest sit right next to the payment, so a 72-month "affordable" deal cannot hide thousands of dollars of extra interest.',
      },
      {
        problem:
          'Early payments feel like they barely reduce the balance, and borrowers do not know why.',
        solution:
          'The amortization sample shows interest is front-loaded — each fixed payment starts interest-heavy and shifts toward principal as the balance falls.',
      },
      {
        problem:
          'Comparing offers with different rates AND terms by hand is error-prone.',
        solution:
          'Type each offer\'s amount, APR, and term — years or months are converted automatically and the exact payment appears in under a second.',
      },
      {
        problem:
          'Extra principal feels pointless because the monthly payment stays the same.',
        solution:
          'Every extra dollar reduces the balance for the rest of the term, shrinking every future interest charge — the earlier you pay it, the more it saves.',
      },
    ],
  },

  // ─── Free forever ───
  freeForever: {
    badge: '100% Free',
    title: 'Free Loan Math, Forever',
    description:
      'Every result is free: monthly payment, total paid, total interest, the amortization sample, and years-or-months terms. No account needed.',
    items: [
      'No signup, no account',
      'No limits on calculations',
      'Nothing stored or tracked',
      'Years and months both supported',
      'Works for any fixed-rate loan',
      'No upload — pure browser math',
    ],
    guaranteeTitle: 'Calculate one loan or a hundred — same free price forever.',
    guaranteeText:
      'The math runs on your device with plain JavaScript, so there are no server costs to pass on to you. No trial, no paywall, no premium tier.',
    guaranteeBadges: ['No signup', 'No tracking', 'No limits'],
  },

  // ─── FAQ (shell FAQs first, then guide-derived engine facts) ───
  faq: {
    header: {
      badge: 'FAQ',
      title: 'Frequently Asked Questions',
      description: 'Everything you need to know about the loan calculator.',
    },
    items: [
      {
        q: 'How is the monthly payment calculated?',
        a: 'Using the standard amortization formula: M = P × [r(1+r)^n] / [(1+r)^n - 1], where P is loan amount, r is monthly interest rate (annual ÷ 12), and n is total number of monthly payments.',
      },
      {
        q: 'What does the loan term toggle do?',
        a: 'You can enter the term in years (e.g. 5 years = 60 payments) or directly in months. The calculator converts internally to the total number of monthly payments used in the formula.',
      },
      {
        q: 'Does this work for any type of loan?',
        a: 'Yes. The formula applies to any fixed-rate, fully-amortizing loan: personal loans, auto loans, student loans, mortgages without escrow. Variable-rate and interest-only loans are not supported.',
      },
      {
        q: 'Is my financial data sent to a server?',
        a: 'No. All calculations run entirely in your browser using JavaScript. Your loan amount and rate never leave your device.',
      },
      {
        q: "What is the difference between APR and the interest rate?",
        a: 'The interest rate is what the lender charges for borrowing. APR adds certain fees — origination fees, points, some closing costs — expressed as an annual percentage. Enter the APR if you know it; the plain rate is still a good estimate. For car loans the two are usually within 0.5% of each other; on personal loans APR includes origination fees of 1–8% of the loan amount.',
      },
      {
        q: 'Why are early payments mostly interest?',
        a: 'Interest is charged on the outstanding balance, which is at its maximum at the start. As the balance shrinks each month, the interest portion of the fixed payment shrinks too — so more goes to principal, until near the end almost the whole payment is principal.',
      },
      {
        q: 'Does paying extra principal really help?',
        a: 'Yes. Every dollar of extra principal reduces the balance for the rest of the term and therefore every future interest charge. An extra $100 in month 1 of a 30-year mortgage can save $200+ in interest; the same $100 paid in month 355 saves almost nothing.',
      },
      {
        q: 'How can I pay off my loan faster?',
        a: 'Round up your payment so the extra goes to principal — it can save about a year of payments. Switch to biweekly half-payments (26 halves = 13 full payments a year). Apply windfalls like tax refunds straight to principal, always saying "apply to principal". Refinance when rates drop or to a shorter term — the payment rises but total cost falls. And check the contract for prepayment penalties first.',
      },
      {
        q: 'Does this calculator include escrow, taxes, or insurance?',
        a: 'No. It models principal and interest only. A mortgage estimate here excludes the escrow portion for property tax and insurance — for a full PITI breakdown, use the dedicated mortgage calculator on this site.',
      },
      {
        q: 'What happens if I enter a 0% interest rate?',
        a: 'With a zero rate there is no interest to amortize, so the monthly payment is simply the loan amount divided by the number of payments.',
      },
    ],
  },

  // ─── Final CTA (gradient) ───
  finalCta: {
    badge: 'Free Forever',
    title: 'Ready to Calculate Your Loan Payment?',
    description:
      'Enter your loan amount, annual rate, and term — see your monthly payment, total interest, and amortization breakdown in under a second.',
    badges: [
      { icon: DollarSign, text: 'Exact monthly payment' },
      { icon: TrendingUp, text: 'Total interest + total paid' },
      { icon: TableIcon, text: 'Amortization sample' },
      { icon: Calendar, text: 'Years or months' },
      { icon: Shield, text: 'Runs in your browser' },
    ],
    tagline:
      'Pure browser math — your loan numbers never leave your device.',
  },
};
