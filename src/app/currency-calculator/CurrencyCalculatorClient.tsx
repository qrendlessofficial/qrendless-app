'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ChartLabel } from '@/components/shared/ToolCharts';
import { ArrowRightLeft, DollarSign, Globe, Scale } from '@/components/shared/sprite-icons';

/**
 * Currency Calculator — static ECB-reference conversion with rate override.
 *
 * All rates are stored per 1 USD. Cross rate between any pair:
 *   converted = amount × rate(to) ÷ rate(from)
 *   inverse   = 1 ÷ crossRate
 * The override field replaces the table cross rate with a user-supplied
 * (e.g. live bank) rate without touching the baked-in reference table.
 */

interface Props { faqs: { q: string; a: string }[] }

/** Reference rates per 1 USD — ECB via USD, November 2026 (static, dated). */
const RATES: Record<string, { name: string; perUsd: number }> = {
  USD: { name: 'US Dollar', perUsd: 1 },
  EUR: { name: 'Euro', perUsd: 0.92 },
  GBP: { name: 'British Pound', perUsd: 0.79 },
  JPY: { name: 'Japanese Yen', perUsd: 157.2 },
  CAD: { name: 'Canadian Dollar', perUsd: 1.36 },
  AUD: { name: 'Australian Dollar', perUsd: 1.51 },
  CHF: { name: 'Swiss Franc', perUsd: 0.88 },
  CNY: { name: 'Chinese Yuan', perUsd: 7.24 },
  INR: { name: 'Indian Rupee', perUsd: 84.5 },
  MXN: { name: 'Mexican Peso', perUsd: 20.1 },
  BRL: { name: 'Brazilian Real', perUsd: 5.8 },
  ZAR: { name: 'South African Rand', perUsd: 18.2 },
  SGD: { name: 'Singapore Dollar', perUsd: 1.34 },
  NZD: { name: 'New Zealand Dollar', perUsd: 1.66 },
  THB: { name: 'Thai Baht', perUsd: 34.5 },
  SEK: { name: 'Swedish Krona', perUsd: 10.6 },
  NOK: { name: 'Norwegian Krone', perUsd: 10.9 },
  PLN: { name: 'Polish Zloty', perUsd: 3.98 },
  TRY: { name: 'Turkish Lira', perUsd: 34.6 },
  KRW: { name: 'South Korean Won', perUsd: 1385 },
};

const CURRENCY_CODES = Object.keys(RATES);
const POPULAR = ['EUR', 'GBP', 'JPY', 'CAD', 'AUD', 'CNY', 'CHF', 'MXN'];
const RATE_DATE_NOTE = 'Reference rates, ECB via USD, as of Nov 2026 — static reference points, not live quotes.';

function tableCrossRate(from: string, to: string): number {
  return RATES[to].perUsd / RATES[from].perUsd;
}

function fmtRate(r: number): string {
  if (!isFinite(r) || isNaN(r) || r <= 0) return '—';
  return new Intl.NumberFormat('en-US', { maximumSignificantDigits: 6 }).format(r);
}

function fmtCur(v: number, code: string): string {
  if (!isFinite(v) || isNaN(v)) return '—';
  try {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: code }).format(v);
  } catch {
    return new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(v);
  }
}

const LABEL_CLS = 'font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block';

export default function CurrencyCalculatorClient({ faqs }: Props) {
  const [from, setFrom] = useState<string>('USD');
  const [to, setTo] = useState<string>('EUR');
  const [amount, setAmount] = useState<number>(100);
  // Effective cross rate as a string; reset to the table value whenever the pair changes.
  const [overrideStr, setOverrideStr] = useState<string>(String(+tableCrossRate('USD', 'EUR').toPrecision(6)));

  const parseNum = (s: string): number => {
    if (s === '') return 0;
    const n = parseFloat(s);
    return isNaN(n) ? 0 : n;
  };

  const parseRate = (s: string): number => {
    const n = parseFloat(s);
    return isNaN(n) || n <= 0 ? NaN : n;
  };

  const selectFrom = (code: string) => {
    setFrom(code);
    setOverrideStr(String(+tableCrossRate(code, to).toPrecision(6)));
  };
  const selectTo = (code: string) => {
    setTo(code);
    setOverrideStr(String(+tableCrossRate(from, code).toPrecision(6)));
  };
  const swap = () => {
    setFrom(to);
    setTo(from);
    setOverrideStr(String(+tableCrossRate(to, from).toPrecision(6)));
  };

  const calc = useMemo(() => {
    const amt = Math.max(0, amount);
    const tableRate = tableCrossRate(from, to);
    const parsed = parseRate(overrideStr);
    // Compare against the 6-significant-digit rounding of the table rate —
    // the prefilled override is stored at that precision, so an untouched
    // field must not be reported as a "custom" rate.
    const round6 = Number(tableRate.toPrecision(6));
    const usingOverride = !isNaN(parsed) && parsed !== round6;
    const effective = isNaN(parsed) ? tableRate : parsed;
    const converted = amt * effective;
    const inverse = effective > 0 ? 1 / effective : NaN;
    return {
      amt,
      tableRate,
      effective,
      usingOverride,
      converted,
      inverse,
      valid: isFinite(effective) && effective > 0 && isFinite(amt),
    };
  }, [amount, from, to, overrideStr]);

  // Six popular conversions for the entered amount (from-currency base).
  // Honors the rate override: the custom rate applies to the From→To pair,
  // so every other table cross rate is scaled by the same factor (k) to keep
  // the whole panel consistent with the main conversion. k = 1 when the
  // table rate is in use.
  const popularRows = useMemo(() => {
    const pool = POPULAR.filter((c) => c !== from);
    const rows = pool.slice(0, 6);
    if (to !== from && !rows.includes(to)) rows[rows.length - 1] = to;
    const k = calc.tableRate > 0 ? calc.effective / calc.tableRate : 1;
    return rows.map((c) => ({
      code: c,
      name: RATES[c].name,
      value: calc.amt * (RATES[c].perUsd / RATES[from].perUsd) * k,
    }));
  }, [from, to, calc.amt, calc.effective, calc.tableRate]);

  const currencySelect = (id: string, value: string, onValue: (v: string) => void, label: string) => (
    <div>
      <label htmlFor={id} className={LABEL_CLS}>{label}</label>
      <Select value={value} onValueChange={onValue}>
        <SelectTrigger id={id} className="h-11 w-full text-sm"><SelectValue /></SelectTrigger>
        <SelectContent>
          {CURRENCY_CODES.map((c) => (
            <SelectItem key={c} value={c}>{c} — {RATES[c].name}</SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );

  return (
    <GeneratorToolShell bareTool={true} toolFirst={true}
      title="Currency Calculator"
      seoTitle="Currency Calculator"
      seoDescription="Convert 20 currencies at dated ECB reference rates, with a live-rate override."
      icon={ArrowRightLeft}
      statusNote="100% on-device"
      tagline="Cross-rate conversion across 20 currencies — with a field for your bank's real rate."
      features={[
        { icon: Globe, title: '20 Currencies, Any Pair', desc: 'USD, EUR, GBP, JPY, CNY and 15 more convert in either direction via USD-based cross rates — the full table is baked into the page, so conversions are instant and fully local.' },
        { icon: ArrowRightLeft, title: 'Editable Rate Override', desc: 'The rate field comes prefilled with the table value — paste your bank\u2019s live quote over it and every figure, including the popular-conversions table, recalculates instantly.' },
        { icon: Scale, title: 'Inverse Rate + Rate Line', desc: 'See the converted amount, the reverse rate (what 1 unit of the target buys back), and an explicit "1 USD = 0.92 EUR" style line so you can sanity-check the direction.' },
        { icon: DollarSign, title: 'Honest, Dated Rates', desc: 'The reference table is clearly dated (ECB via USD, Nov 2026) and the FAQ explains it is static — no pretending a baked-in table is a live market feed.' },
      ]}
      faqs={faqs}
      howItWorks={[
        { icon: DollarSign, title: '1. Enter the Amount', desc: 'Type the amount you want to convert in the source currency (default 100).' },
        { icon: ArrowRightLeft, title: '2. Pick From / To', desc: 'Choose both currencies from the dropdowns — the cross rate and inverse rate update immediately, and the swap button flips the pair.' },
        { icon: Scale, title: '3. Fine-Tune the Rate', desc: 'For a real quote, paste your bank\u2019s rate into the override field; otherwise read the converted value and the six popular conversions at the reference rates.' },
      ]}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — inputs + results */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              {/* Amount */}
              <div>
                <label htmlFor="fx-amount" className={LABEL_CLS}>Amount</label>
                <div className="relative">
                  <DollarSign className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                  <NumberInput
                    id="fx-amount"
                    type="number" inputMode="decimal" step="0.01" min={0}
                    value={amount || ''}
                    onChange={(e) => setAmount(parseNum(e.target.value))}
                    className="h-11 pl-8 text-sm"
                    placeholder="100"
                  />
                </div>
              </div>

              {/* From / To + swap */}
              <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-2">
                {currencySelect('fx-from', from, selectFrom, 'From')}
                <Button type="button" variant="outline" size="sm" className="h-11 w-11 shrink-0 p-0" onClick={swap} aria-label="Swap currencies">
                  <ArrowRightLeft className="h-4 w-4" />
                </Button>
                {currencySelect('fx-to', to, selectTo, 'To')}
              </div>

              {/* Rate override */}
              <div>
                <label htmlFor="fx-override" className={LABEL_CLS}>Rate Override — 1 {from} = ? {to}</label>
                <NumberInput
                  id="fx-override"
                  type="number" inputMode="decimal" step="0.0001" min={0}
                  value={overrideStr}
                  onChange={(e) => setOverrideStr(e.target.value)}
                  className="h-11 text-sm"
                  placeholder={fmtRate(calc.tableRate)}
                />
                <p className="mt-1 text-[10px] text-muted-foreground/70">
                  {calc.usingOverride
                    ? 'Using your custom rate — the table value is ' + fmtRate(calc.tableRate) + '.'
                    : 'Using the table rate. Paste your bank\u2019s live rate here for a real-world quote.'}
                </p>
              </div>

              {/* Result stat cards */}
              <div className="grid grid-cols-3 gap-2.5 border-t border-border pt-4">
                <div className="rounded-lg border border-signal/50 bg-signal/5 px-3 py-3">
                  <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Converted</div>
                  <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-signal tabular-nums">
                    {calc.valid ? fmtCur(calc.converted, to) : '—'}
                  </div>
                  <div className="text-[9px] text-muted-foreground/70">{fmtCur(calc.amt, from)} at {fmtRate(calc.effective)}</div>
                </div>
                <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                  <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Inverse Rate</div>
                  <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">
                    {calc.valid ? fmtRate(calc.inverse) : '—'}
                  </div>
                  <div className="text-[9px] text-muted-foreground/70">1 {to} = ? {from}</div>
                </div>
                <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                  <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Rate Used</div>
                  <div className="mt-0.5 break-all text-[15px] sm:text-lg font-bold text-foreground tabular-nums">
                    {calc.valid ? fmtRate(calc.effective) : '—'}
                  </div>
                  <div className="text-[9px] text-muted-foreground/70">{calc.usingOverride ? 'custom' : 'table'}</div>
                </div>
              </div>

              {/* Rate line note */}
              <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                <span className="font-bold text-foreground">1 {from} = {calc.valid ? fmtRate(calc.effective) : '—'} {to}</span> — so{' '}
                <span className="font-bold text-signal">{fmtCur(calc.amt, from)}</span> becomes{' '}
                <span className="font-bold text-signal">{calc.valid ? fmtCur(calc.converted, to) : '—'}</span>.
                {' '}Banks add a 1–3% margin on top of any mid-market rate, so expect slightly less in hand.
              </p>

              {/* Dated reference note */}
              <p className="text-[11px] leading-relaxed text-muted-foreground/80">
                {RATE_DATE_NOTE}
              </p>
            </div>
          </div>

          {/* RIGHT — rate display card + popular conversions */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Live Conversion</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center py-2">
              <div className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3">
                <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">Popular conversions for {fmtCur(calc.amt, from)}</div>
                <ul className="space-y-1">
                  {popularRows.map((r) => (
                    <li key={r.code} className="flex items-baseline justify-between gap-3 border-b border-border/40 py-1.5 last:border-0 last:pb-0">
                      <span className="text-[12px]">
                        <span className="font-bold text-foreground">{r.code}</span>
                        <span className="text-muted-foreground"> · {r.name}</span>
                      </span>
                      <span className="break-all text-right font-mono text-[12px] font-bold tabular-nums text-foreground">{fmtCur(r.value, r.code)}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="mt-4 rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3">
                <div className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">Reference rate snapshot</div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-md border border-border/40 bg-background/60 px-3 py-2">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-foreground">1 {from}</div>
                    <div className="mt-0.5 font-mono text-[12px] font-semibold tabular-nums text-muted-foreground">= {calc.valid ? fmtRate(calc.effective) : '—'} {to}</div>
                  </div>
                  <div className="rounded-md border border-border/40 bg-background/60 px-3 py-2">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-foreground">1 {to}</div>
                    <div className="mt-0.5 font-mono text-[12px] font-semibold tabular-nums text-muted-foreground">= {calc.valid ? fmtRate(calc.inverse) : '—'} {from}</div>
                  </div>
                </div>
                <p className="mt-2 text-[10px] leading-relaxed text-muted-foreground/70">{RATE_DATE_NOTE}</p>
              </div>
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Updates live as you edit — the six-row table reconverts your amount at the table rates (or your override, applied proportionally) every keystroke.
            </p>
          </div>
        </div>
      }
    />
  );
}
