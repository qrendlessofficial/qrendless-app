/**
 * Shared financial math primitives for all calculator tools.
 *
 * 100% pure functions — deterministic, browser-safe (no Date.now, no Math.random),
 * unit-tested against standard textbook values (see audit-reports).
 *
 * Conventions:
 *  - `annualRatePct` is a percentage (6.5 means 6.5% APR).
 *  - `months` / `periods` are integers ≥ 1.
 *  - All money math uses plain IEEE-754 doubles; UI layers round for display only.
 */

/** Convert an annual percentage rate to a periodic (per-payment) decimal rate. */
export function periodicRate(annualRatePct: number, periodsPerYear = 12): number {
  return annualRatePct / 100 / periodsPerYear;
}

/**
 * Standard fully-amortizing payment for a fixed-rate loan.
 *   payment = P·i / (1 − (1+i)^−n)
 * At 0% interest the payment is a straight division.
 */
export function amortizationPayment(principal: number, annualRatePct: number, months: number, periodsPerYear = 12): number {
  if (months <= 0 || principal <= 0) return 0;
  const i = periodicRate(annualRatePct, periodsPerYear);
  if (i === 0) return principal / months;
  return (principal * i) / (1 - Math.pow(1 + i, -months));
}

export interface AmortRow {
  /** payment number, 1-based */
  n: number;
  /** actual amount paid this period (final row may be smaller) */
  payment: number;
  /** interest portion */
  interest: number;
  /** principal portion (includes any extra payment) */
  principal: number;
  /** balance remaining after this payment */
  balance: number;
}

export interface AmortSummary {
  rows: AmortRow[];
  /** how many periods until payoff (may be shorter than the original term with extra payments) */
  months: number;
  payment: number;
  totalInterest: number;
  totalPaid: number;
}

/**
 * Full amortization schedule with optional extra monthly principal.
 * Iterates period-by-period so extra payments shorten the loan exactly
 * like a real lender applies them.
 */
export function amortizationSchedule(
  principal: number,
  annualRatePct: number,
  months: number,
  extraMonthly = 0,
  periodsPerYear = 12,
): AmortSummary {
  const i = periodicRate(annualRatePct, periodsPerYear);
  const payment = amortizationPayment(principal, annualRatePct, months, periodsPerYear);
  const rows: AmortRow[] = [];
  let balance = principal;
  let totalInterest = 0;
  // Hard safety cap: original term + 25% headroom (or minimum 12) so a pathological
  // input (payment smaller than interest) can never hang the browser.
  const cap = Math.max(months + Math.ceil(months * 0.25), months + 12, 600);
  let n = 0;
  while (balance > 0.005 && n < cap) {
    n += 1;
    const interest = balance * i;
    let principalPart = payment - interest + extraMonthly;
    if (principalPart <= 0) {
      // Payment doesn't cover interest — the loan can never amortize.
      // Report the number of periods simulated and stop.
      return { rows, months: n, payment, totalInterest, totalPaid: totalInterest + (principal - balance) };
    }
    if (principalPart > balance) principalPart = balance;
    const actual = interest + principalPart;
    balance -= principalPart;
    totalInterest += interest;
    rows.push({ n, payment: actual, interest, principal: principalPart, balance: Math.max(0, balance) });
  }
  return { rows, months: rows.length, payment, totalInterest, totalPaid: principal + totalInterest };
}

/** Future value of a lump sum: FV = PV·(1+i)^n. */
export function futureValueLump(pv: number, annualRatePct: number, years: number, periodsPerYear = 12): number {
  const i = periodicRate(annualRatePct, periodsPerYear);
  return pv * Math.pow(1 + i, years * periodsPerYear);
}

/** Present value of a lump sum: PV = FV/(1+i)^n. */
export function presentValueLump(fv: number, annualRatePct: number, years: number, periodsPerYear = 12): number {
  const i = periodicRate(annualRatePct, periodsPerYear);
  return fv / Math.pow(1 + i, years * periodsPerYear);
}

/**
 * Future value of a periodic contribution stream (contributions at END of each
 * period, ordinary annuity). `annualContribution` is contributed once per year
 * split across `periodsPerYear` payments; pass `contribution` directly per period
 * by setting periodsPerYear = 1 and annualContribution = per-period amount.
 */
export function futureValueAnnuity(
  contributionPerPeriod: number,
  annualRatePct: number,
  years: number,
  periodsPerYear = 12,
  initialAmount = 0,
): number {
  const i = periodicRate(annualRatePct, periodsPerYear);
  const n = years * periodsPerYear;
  const grownInitial = initialAmount * Math.pow(1 + i, n);
  if (i === 0) return grownInitial + contributionPerPeriod * n;
  return grownInitial + contributionPerPeriod * ((Math.pow(1 + i, n) - 1) / i);
}

/** Present value of an ordinary annuity: PV = PMT·(1−(1+i)^−n)/i. */
export function presentValueAnnuity(
  paymentPerPeriod: number,
  annualRatePct: number,
  years: number,
  periodsPerYear = 12,
): number {
  const i = periodicRate(annualRatePct, periodsPerYear);
  const n = years * periodsPerYear;
  if (i === 0) return paymentPerPeriod * n;
  return paymentPerPeriod * ((1 - Math.pow(1 + i, -n)) / i);
}

/** Net present value of a cashflow list where index 0 is time 0. */
export function npv(ratePerPeriod: number, cashflows: number[]): number {
  return cashflows.reduce((acc, cf, t) => acc + cf / Math.pow(1 + ratePerPeriod, t), 0);
}

/**
 * Internal rate of return — the periodic rate where NPV = 0.
 * Newton-Raphson with a bisection fallback. Returns NaN when no sign change
 * exists in (-0.9999, 10) (i.e. the cashflows never turn profitable).
 */
export function irr(cashflows: number[]): number {
  if (cashflows.length < 2) return NaN;
  const f = (r: number) => npv(r, cashflows);
  // Derivative for Newton
  const df = (r: number) =>
    cashflows.reduce((acc, cf, t) => (t === 0 ? acc : acc - (t * cf) / Math.pow(1 + r, t + 1)), 0);
  let r = 0.1;
  for (let k = 0; k < 100; k++) {
    const y = f(r);
    if (Math.abs(y) < 1e-9) return r;
    const d = df(r);
    if (!isFinite(d) || d === 0) break;
    const next = r - y / d;
    if (!isFinite(next) || next <= -0.9999) break;
    if (Math.abs(next - r) < 1e-12) return next;
    r = next;
  }
  // Bisection fallback — scan for a sign change in (-0.9999, 10)
  let lo = -0.9999;
  let flo = f(lo);
  const steps = 2000;
  for (let s = 1; s <= steps; s++) {
    const hi = -0.9999 + (10.9999 * s) / steps;
    const fhi = f(hi);
    if (flo === 0) return lo;
    if (flo * fhi < 0) {
      let a = lo;
      let b = hi;
      for (let it = 0; it < 200; it++) {
        const m = (a + b) / 2;
        const fm = f(m);
        if (Math.abs(fm) < 1e-10) return m;
        if (f(a) * fm < 0) b = m;
        else a = m;
      }
      return (a + b) / 2;
    }
    lo = hi;
    flo = fhi;
  }
  return NaN;
}

/** Compound annual growth rate: (end/begin)^(1/years) − 1, in percent. */
export function cagr(begin: number, end: number, years: number): number {
  if (begin <= 0 || years <= 0) return NaN;
  return (Math.pow(end / begin, 1 / years) - 1) * 100;
}

/**
 * APR solver — the effective annual rate when financing costs (fees) reduce
 * the amount actually received. Finds the periodic rate i such that:
 *   amountReceived = payment·(1−(1+i)^−n)/i
 * Bisection over [0, 100%] periodic.
 */
export function solveApr(amountReceived: number, payment: number, nPeriods: number, periodsPerYear = 12): number {
  if (amountReceived <= 0 || payment <= 0 || nPeriods <= 0) return NaN;
  const pv = (i: number) => (i === 0 ? payment * nPeriods : payment * ((1 - Math.pow(1 + i, -nPeriods)) / i));
  let lo = 0;
  let hi = 1; // 100% per period — far above any legal APR
  if (pv(hi) > amountReceived) return NaN; // even 100%/period can't reconcile
  for (let it = 0; it < 200; it++) {
    const mid = (lo + hi) / 2;
    if (pv(mid) > amountReceived) lo = mid;
    else hi = mid;
  }
  return ((lo + hi) / 2) * periodsPerYear * 100;
}

/**
 * Months to pay off a balance with a fixed payment; null when the payment
 * never covers the interest (loan never amortizes).
 */
export function payoffMonths(balance: number, annualRatePct: number, monthlyPayment: number): number | null {
  const i = periodicRate(annualRatePct);
  if (balance <= 0) return 0;
  if (monthlyPayment <= balance * i) return null;
  const n = -Math.log(1 - (i * balance) / monthlyPayment) / Math.log(1 + i);
  return Math.ceil(n);
}

/** Total interest paid with a fixed monthly payment until payoff. */
export function payoffTotalInterest(balance: number, annualRatePct: number, monthlyPayment: number): number | null {
  const i = periodicRate(annualRatePct);
  if (balance <= 0) return 0;
  if (monthlyPayment <= balance * i) return null;
  const months = payoffMonths(balance, annualRatePct, monthlyPayment)!;
  // Closed form: total = payments×n − balance, last payment prorated
  const nExact = -Math.log(1 - (i * balance) / monthlyPayment) / Math.log(1 + i);
  const nFull = Math.floor(nExact);
  const partial = nExact - nFull;
  // Balance after nFull full payments:
  const balAfter = balance * Math.pow(1 + i, nFull) - monthlyPayment * ((Math.pow(1 + i, nFull) - 1) / i);
  const lastPayment = balAfter * (1 + i);
  const paid = nFull * monthlyPayment + lastPayment;
  void partial;
  void months;
  return paid - balance;
}

/**
 * Bond price (per $100 face is avoided — full money units):
 * returns PV of coupon stream + PV of face at the market yield.
 */
export function bondPrice(
  faceValue: number,
  couponAnnualPct: number,
  yearsToMaturity: number,
  marketAnnualPct: number,
  periodsPerYear = 2,
): number {
  const c = periodicRate(couponAnnualPct, periodsPerYear);
  const y = periodicRate(marketAnnualPct, periodsPerYear);
  const n = yearsToMaturity * periodsPerYear;
  const coupon = faceValue * c;
  if (y === 0) return coupon * n + faceValue;
  const pvCoupons = coupon * ((1 - Math.pow(1 + y, -n)) / y);
  const pvFace = faceValue / Math.pow(1 + y, n);
  return pvCoupons + pvFace;
}

/** Payback period in years with fractional interpolation; null if never repaid. */
export function paybackPeriod(cashflows: number[]): number | null {
  let cumulative = 0;
  for (let t = 0; t < cashflows.length; t++) {
    const prev = cumulative;
    cumulative += cashflows[t];
    if (cumulative >= 0 && prev < 0 && t > 0) {
      const needed = -prev;
      const frac = cashflows[t] !== 0 ? needed / cashflows[t] : 0;
      return t - 1 + frac;
    }
    if (t === 0 && cashflows[0] >= 0) return 0;
  }
  return null;
}

/**
 * Depreciation — straight line / declining balance / sum-of-years-digits.
 * Returns year-by-year book values. rate 2 = double declining.
 */
export interface DepreciationYear { year: number; depreciation: number; accumulated: number; bookValue: number }
export function depreciation(
  cost: number,
  salvage: number,
  lifeYears: number,
  method: 'straight-line' | 'declining-balance' | 'sum-of-years-digits',
  decliningFactor = 2,
): DepreciationYear[] {
  const out: DepreciationYear[] = [];
  let book = cost;
  let accumulated = 0;
  const syd = (lifeYears * (lifeYears + 1)) / 2;
  for (let y = 1; y <= lifeYears; y++) {
    let dep = 0;
    if (method === 'straight-line') {
      dep = Math.max(0, (cost - salvage) / lifeYears);
      if (book - dep < salvage) dep = book - salvage;
    } else if (method === 'declining-balance') {
      dep = book * (decliningFactor / lifeYears);
      if (book - dep < salvage) dep = book - salvage;
    } else {
      dep = ((cost - salvage) * (lifeYears - y + 1)) / syd;
    }
    if (dep <= 0) break;
    book -= dep;
    accumulated += dep;
    out.push({ year: y, depreciation: dep, accumulated, bookValue: book });
  }
  return out;
}

/** Rule-of-78 style comparison helper: simple interest total. */
export function simpleInterestTotal(principal: number, annualRatePct: number, years: number): number {
  return principal * (annualRatePct / 100) * years;
}

/**
 * 2025 IRS federal income brackets (Rev. Proc. 2024-40) — published figures.
 * Used by marriage-tax-calculator. [upperBound, ratePct]
 */
export const TAX_BRACKETS_2025: Record<'single' | 'mfj' | 'hoh', Array<[number, number]>> = {
  single: [
    [11925, 10], [48475, 12], [103350, 22], [197300, 24],
    [250525, 32], [626350, 35], [Infinity, 37],
  ],
  mfj: [
    [23850, 10], [96950, 12], [206700, 22], [394600, 24],
    [501050, 32], [751600, 35], [Infinity, 37],
  ],
  hoh: [
    [17000, 10], [64850, 12], [103350, 22], [197300, 24],
    [250500, 32], [626350, 35], [Infinity, 37],
  ],
};

export const STANDARD_DEDUCTION_2025: Record<'single' | 'mfj' | 'hoh', number> = {
  single: 15000,
  mfj: 30000,
  hoh: 22500,
};

/** Federal tax on taxable income using the published brackets. */
export function federalTax2025(taxableIncome: number, status: 'single' | 'mfj' | 'hoh'): number {
  const brackets = TAX_BRACKETS_2025[status];
  let tax = 0;
  let lower = 0;
  for (const [upper, rate] of brackets) {
    if (taxableIncome > lower) {
      tax += (Math.min(taxableIncome, upper) - lower) * (rate / 100);
      lower = upper;
    } else break;
  }
  return tax;
}

/**
 * IRS Uniform Lifetime Table (Pub 590-B, effective 2022) — RMD divisors.
 */
export const RMD_UNIFORM_LIFETIME_TABLE: Record<number, number> = {
  72: 27.4, 73: 26.5, 74: 25.5, 75: 24.6, 76: 23.7, 77: 22.9, 78: 22.0, 79: 21.1,
  80: 20.2, 81: 19.4, 82: 18.5, 83: 17.7, 84: 16.8, 85: 16.0, 86: 15.2, 87: 14.4,
  88: 13.7, 89: 12.9, 90: 12.2, 91: 11.5, 92: 10.8, 93: 10.1, 94: 9.5, 95: 8.9,
  96: 8.4, 97: 7.8, 98: 7.3, 99: 6.8, 100: 6.4, 101: 6.0, 102: 5.6, 103: 5.3,
  104: 4.9, 105: 4.6, 106: 4.3, 107: 4.1, 108: 3.9, 109: 3.7, 110: 3.5, 111: 3.4,
  112: 3.3, 113: 3.1, 114: 3.0, 115: 2.9, 116: 2.8, 117: 2.7, 118: 2.5, 119: 2.3,
  120: 2.0,
};

/** RMD = balance ÷ divisor for the age (min age 72). */
export function rmd(balance: number, age: number): { divisor: number; rmd: number } | null {
  const a = Math.max(72, Math.floor(age));
  const divisor = RMD_UNIFORM_LIFETIME_TABLE[a] ?? 2.0;
  if (!balance || balance <= 0) return null;
  return { divisor, rmd: balance / divisor };
}

/**
 * Social Security claiming factors — monthly benefit as % of PIA (primary
 * insurance amount) by claiming age, FRA = 67 (born 1960+). Published SSA figures.
 */
export const SSA_CLAIM_FACTORS: Record<number, number> = {
  62: 70, 63: 75, 64: 80, 65: 86.7, 66: 93.3, 67: 100, 68: 108, 69: 116, 70: 124,
};

/**
 * Cumulative benefits crossing point between two claiming ages:
 * monthly benefit = PIA × factor/100. Returns the break-even age (decimal years
 * from age 62) where the later-claiming strategy overtakes the earlier one.
 */
export function ssaBreakEvenYears(piaMonthly: number, earlyAge: number, lateAge: number, colaPct = 0): number | null {
  const fe = SSA_CLAIM_FACTORS[earlyAge];
  const fl = SSA_CLAIM_FACTORS[lateAge];
  if (!fe || !fl) return null;
  const me = piaMonthly * (fe / 100);
  const ml = piaMonthly * (fl / 100);
  // Simulate monthly from earlyAge to 100
  const start = earlyAge * 12;
  const end = 100 * 12;
  let cumEarly = 0;
  let cumLate = 0;
  let m = start;
  while (m <= end) {
    const yearsFrom62 = m / 12;
    const cola = Math.pow(1 + colaPct / 100, yearsFrom62 - earlyAge);
    if (m >= earlyAge * 12) cumEarly += me * cola;
    if (m >= lateAge * 12) cumLate += ml * cola;
    if (cumLate > cumEarly && cumLate > 0) {
      // interpolate to the month
      return yearsFrom62 - earlyAge;
    }
    m += 1;
  }
  return null;
}

/** Weighted (harmonic-style) dollar-cost average return: total gain % of invested. */
export function dcaReturn(totalValue: number, totalInvested: number): number {
  if (totalInvested <= 0) return NaN;
  return ((totalValue - totalInvested) / totalInvested) * 100;
}

/** Safe number formatter used across calculators (UI may override). */
export function fmtMoney(n: number, currency = 'USD'): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  return new Intl.NumberFormat('en-US', { style: 'currency', currency, maximumFractionDigits: 2 }).format(n);
}
