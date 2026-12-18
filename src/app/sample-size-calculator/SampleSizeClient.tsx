'use client';

import { useState, useMemo } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { NumberInput } from '@/components/ui/number-input';
import { Slider } from '@/components/ui/slider';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { ChartLabel } from '@/components/shared/ToolCharts';
import { Scan, Users, Sigma, Scale } from '@/components/shared/sprite-icons';

/**
 * Sample Size Calculator — pure JS, no libraries.
 *
 * Proportion:  n0 = z²·p̂(1−p̂)/e²   (e as a decimal, ±5% → 0.05)
 *              with finite population correction (N given):
 *                n = n0 / (1 + (n0 − 1)/N)
 * Mean:        n = (z·σ/e)²
 * Required respondents = Math.ceil(n).
 * z quantiles per spec: 90% → 1.6449, 95% → 1.96, 99% → 2.5758.
 */

const LABEL = 'font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block';

const Z_BY_CONF = { '90': 1.6449, '95': 1.96, '99': 2.5758 } as const;
type Conf = keyof typeof Z_BY_CONF;
const CONF_ORDER: Conf[] = ['90', '95', '99'];

/** Parse a decimal input; blank or malformed → NaN. */
function parseNum(s: string): number {
  if (s.trim() === '') return NaN;
  return Number(s);
}

function parseInteger(s: string): number {
  const t = s.trim();
  if (!/^-?\d+$/.test(t)) return NaN;
  return parseInt(t, 10);
}

function fmtNum(n: number, dp = 2): string {
  if (isNaN(n) || !isFinite(n)) return '—';
  return new Intl.NumberFormat('en-US', { maximumFractionDigits: dp }).format(n);
}

/** Required n for one (z, mode, inputs) combination — no validation, memo-side helper. */
function requiredFor(z: number, mode: 'proportion' | 'mean', p: number, eDec: number, sigma: number, eAbs: number, popN: number | null): number {
  if (mode === 'proportion') {
    const n0 = (z * z * p * (1 - p)) / (eDec * eDec);
    const n = popN && popN >= 1 ? n0 / (1 + (n0 - 1) / popN) : n0;
    return Math.ceil(n);
  }
  return Math.ceil(Math.pow((z * sigma) / eAbs, 2));
}

type Result =
  | {
      ok: true;
      required: number;
      unrounded: number;
      z: number;
      formulaSub: string;
      fpcApplied: boolean;
      popN: number | null;
      byConf: { conf: string; required: number }[];
      isProportion: boolean;
    }
  | { ok: false; reason: string };

export default function SampleSizeClient({ faqs }: { faqs: { q: string; a: string }[] }) {
  const [mode, setMode] = useState<'proportion' | 'mean'>('proportion');
  const [conf, setConf] = useState<Conf>('95');
  const [ePct, setEPct] = useState(5); // proportion margin of error, %
  const [pStr, setPStr] = useState('0.5');
  const [popStr, setPopStr] = useState(''); // blank = infinite population
  const [sdStr, setSdStr] = useState('15');
  const [eAbsStr, setEAbsStr] = useState('3');

  const result = useMemo<Result>(() => {
    const confIdx = CONF_ORDER.indexOf(conf);
    if (mode === 'proportion') {
      const p = parseNum(pStr);
      if (Number.isNaN(p) || p <= 0 || p >= 1) {
        return { ok: false, reason: 'Proportion p̂ must be strictly between 0 and 1 — 0.5 is the safe, conservative default.' };
      }
      const eDec = ePct / 100;
      if (eDec <= 0) return { ok: false, reason: 'Margin of error must be greater than 0.' };
      let popN: number | null = null;
      if (popStr.trim() !== '') {
        const N = parseInteger(popStr);
        if (Number.isNaN(N) || N < 1) return { ok: false, reason: 'Population N must be a whole number of at least 1 — or leave it blank for an infinite population.' };
        popN = N;
      }
      const z = Z_BY_CONF[conf];
      const n0 = (z * z * p * (1 - p)) / (eDec * eDec);
      const unrounded = popN ? n0 / (1 + (n0 - 1) / popN) : n0;
      const required = Math.ceil(unrounded);
      const byConf = CONF_ORDER.map((c) => ({
        conf: c,
        required: requiredFor(Z_BY_CONF[c], 'proportion', p, eDec, 0, 0, popN),
      }));
      return {
        ok: true,
        required,
        unrounded,
        z,
        formulaSub:
          popN === null
            ? `n₀ = ${z.toFixed(4)}² × ${fmtNum(p, 2)} × ${fmtNum(1 - p, 2)} ÷ ${fmtNum(eDec, 2)}² = ${fmtNum(n0)}`
            : `n₀ = ${fmtNum(n0)} → n = ${fmtNum(n0)} ÷ (1 + (${fmtNum(n0)} − 1)/${popN.toLocaleString()}) = ${fmtNum(unrounded)}`,
        fpcApplied: popN !== null,
        popN,
        byConf,
        isProportion: true,
      };
    }
    // Mean mode.
    const sigma = parseNum(sdStr);
    const eAbs = parseNum(eAbsStr);
    if (Number.isNaN(sigma) || sigma <= 0) return { ok: false, reason: 'Std dev σ must be a positive number.' };
    if (Number.isNaN(eAbs) || eAbs <= 0) return { ok: false, reason: 'Margin of error must be a positive number in the same units as σ.' };
    const z = Z_BY_CONF[conf];
    const unrounded = Math.pow((z * sigma) / eAbs, 2);
    const required = Math.ceil(unrounded);
    const byConf = CONF_ORDER.map((c) => ({
      conf: c,
      required: requiredFor(Z_BY_CONF[c], 'mean', 0, 0, sigma, eAbs, null),
    }));
    return {
      ok: true,
      required,
      unrounded,
      z,
      formulaSub: `n = (${z.toFixed(4)} × ${fmtNum(sigma, 2)} ÷ ${fmtNum(eAbs, 2)})² = ${fmtNum(unrounded)}`,
      fpcApplied: false,
      popN: null,
      byConf,
      isProportion: false,
    };
  }, [mode, conf, ePct, pStr, popStr, sdStr, eAbsStr]);

  return (
    <GeneratorToolShell
      bareTool={true}
      toolFirst={true}
      title="Sample Size Calculator"
      seoTitle="Sample Size Calculator"
      seoDescription="Compute the minimum sample size for a survey or study from margin of error, confidence level, and expected spread — with finite population correction. 100% in-browser."
      icon={Scan}
      statusNote="100% on-device"
      tagline="How many people (or measurements) do you need before the numbers mean anything?"
      features={[
        { icon: Scan, title: 'Proportion & Mean Modes', desc: 'Surveys use n₀ = z²p̂(1−p̂)/e²; measurement studies use n = (zσ/e)². Defaults reproduce the classic 385 respondents at ±5% / 95%.' },
        { icon: Users, title: 'Finite Population Correction', desc: 'Enter N and the requirement shrinks — 385 becomes 278 for a population of 1,000, because sampling without replacement carries more information.' },
        { icon: Sigma, title: 'Slider-Tuned Margin', desc: 'Drag the margin of error from ±1% to ±10% and watch the required n react — halving e quadruples the sample.' },
        { icon: Scale, title: 'Assumptions in Plain English', desc: 'The right panel states the exact formula, critical z, and every assumption, so the plan survives a methods review.' },
      ]}
      faqs={faqs}
      howItWorks={[
        { icon: Scan, title: '1. Pick the Mode', desc: 'Proportion for yes/no survey questions, Mean for measured values like hours or millimeters. Set the confidence level.' },
        { icon: Sigma, title: '2. Set Tolerance', desc: 'Proportion mode: drag the margin slider and set p̂ (0.5 if unsure), optionally N. Mean mode: enter σ and the margin you can tolerate.' },
        { icon: Users, title: '3. Recruit n People', desc: 'The ceiling-rounded sample size is your target — invite extra for expected non-response.' },
      ]}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — inputs + results */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="ss-mode" className={LABEL}>Mode</label>
                  <Select value={mode} onValueChange={(v) => setMode(v as 'proportion' | 'mean')}>
                    <SelectTrigger id="ss-mode" className="h-11 w-full text-sm" aria-label="Sample size mode">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="proportion">Proportion</SelectItem>
                      <SelectItem value="mean">Mean</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label htmlFor="ss-conf" className={LABEL}>Confidence</label>
                  <Select value={conf} onValueChange={(v) => setConf(v as Conf)}>
                    <SelectTrigger id="ss-conf" className="h-11 w-full text-sm" aria-label="Confidence level">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="90">90% (z = 1.6449)</SelectItem>
                      <SelectItem value="95">95% (z = 1.96)</SelectItem>
                      <SelectItem value="99">99% (z = 2.5758)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {mode === 'proportion' ? (
                <>
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className={LABEL}>Margin of Error</label>
                      <span className="text-sm font-bold text-foreground tabular-nums">±{ePct}%</span>
                    </div>
                    <Slider value={[ePct]} min={1} max={10} step={1} onValueChange={(v) => setEPct(v[0] ?? 5)} aria-label="Margin of error percent" />
                    <div className="flex justify-between text-[9px] text-muted-foreground/60 mt-1"><span>±1%</span><span>±5%</span><span>±10%</span></div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="ss-p" className={LABEL}>Proportion p̂ (0–1)</label>
                      <NumberInput id="ss-p" type="number" inputMode="decimal" step="0.01" min={0} max={1} value={pStr} onChange={(e) => setPStr(e.target.value)} className="h-11 text-sm" placeholder="0.5" />
                    </div>
                    <div>
                      <label htmlFor="ss-pop" className={LABEL}>Population N (optional)</label>
                      <NumberInput id="ss-pop" type="number" inputMode="numeric" min={1} step={1} value={popStr} onChange={(e) => setPopStr(e.target.value)} className="h-11 text-sm" placeholder="blank = infinite" />
                    </div>
                  </div>
                </>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="ss-sd" className={LABEL}>Std Dev σ</label>
                    <NumberInput id="ss-sd" type="number" inputMode="decimal" step="0.01" min={0} value={sdStr} onChange={(e) => setSdStr(e.target.value)} className="h-11 text-sm" placeholder="15" />
                  </div>
                  <div>
                    <label htmlFor="ss-eabs" className={LABEL}>Margin of Error (±, same units)</label>
                    <NumberInput id="ss-eabs" type="number" inputMode="decimal" step="0.01" min={0} value={eAbsStr} onChange={(e) => setEAbsStr(e.target.value)} className="h-11 text-sm" placeholder="3" />
                  </div>
                </div>
              )}

              {!result.ok && (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-center">
                  <p className="text-sm font-semibold text-red-500">{result.reason}</p>
                </div>
              )}

              {result.ok && (
                <>
                  {/* Primary result */}
                  <div className="rounded-lg border border-primary/30 bg-primary/5 p-4 text-center">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Required Sample Size</div>
                    <div className="mt-1 font-mono text-4xl font-bold text-signal tabular-nums">{result.required.toLocaleString()}</div>
                    <div className="mt-1.5 text-[11px] text-muted-foreground">
                      exact figure {fmtNum(result.unrounded)} — rounded up to a whole {result.isProportion ? 'respondent' : 'measurement'}
                    </div>
                  </div>

                  {/* Context cards */}
                  <div className="grid grid-cols-3 gap-2.5 border-t border-border pt-4">
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Critical z</div>
                      <div className="mt-0.5 text-[15px] font-bold text-foreground tabular-nums sm:text-lg">{result.z.toFixed(4)}</div>
                      <div className="text-[9px] text-muted-foreground/70">at {conf}% confidence</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Margin</div>
                      <div className="mt-0.5 text-[15px] font-bold text-foreground tabular-nums sm:text-lg">{result.isProportion ? `±${ePct}%` : `±${fmtNum(parseNum(eAbsStr), 2)}`}</div>
                      <div className="text-[9px] text-muted-foreground/70">{result.isProportion ? 'of the proportion' : 'of the mean'}</div>
                    </div>
                    <div className="rounded-lg border border-border/40 bg-muted/30 px-3 py-3">
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Population</div>
                      <div className="mt-0.5 text-[15px] font-bold text-foreground tabular-nums sm:text-lg">{result.popN ? result.popN.toLocaleString() : '∞'}</div>
                      <div className="text-[9px] text-muted-foreground/70">{result.fpcApplied ? 'correction applied' : 'no correction'}</div>
                    </div>
                  </div>

                  {/* Note */}
                  <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                    <span className="font-bold text-foreground">{result.formulaSub}</span>
                    {result.isProportion && !result.fpcApplied ? ' — leave N blank for large or unknown populations.' : result.fpcApplied ? ' — the finite population correction shrinks n because sampling without replacement is more efficient.' : ''}
                  </p>
                </>
              )}
            </div>
          </div>

          {/* RIGHT — assumptions card */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Assumptions</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-center gap-3 py-2">
              <div className="rounded-lg border border-border/40 bg-muted/30 p-4">
                <div className="mb-2 text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Formula in use</div>
                <div className="font-mono text-sm font-bold text-foreground sm:text-base">
                  {result.ok ? (result.isProportion ? 'n₀ = z² · p̂(1−p̂) / e²' : 'n = (z · σ / e)²') : '—'}
                  {result.ok && result.isProportion && result.fpcApplied && <div className="mt-1 text-[11px] font-semibold text-muted-foreground">n = n₀ / (1 + (n₀ − 1)/N)</div>}
                </div>
              </div>
              <div className="rounded-lg border border-border/40 bg-muted/30 p-4 text-[12px] leading-relaxed text-muted-foreground">
                <div className="mb-2 text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">What this plan assumes</div>
                <ul className="list-disc space-y-1 pl-4">
                  <li>A <span className="font-semibold text-foreground">simple random sample</span> — every member equally likely, responses independent.</li>
                  <li>
                    {result.ok && result.isProportion ? (
                      <>
                        p̂ = <span className="font-semibold text-foreground">{fmtNum(parseNum(pStr), 2)}</span> — 0.5 is the most conservative choice; any true value closer to 0 or 1 beats this margin.
                      </>
                    ) : (
                      <>
                        σ ≈ <span className="font-semibold text-foreground">{fmtNum(parseNum(sdStr), 2)}</span> — a pilot study or prior literature estimate of the spread.
                      </>
                    )}
                  </li>
                  <li>The estimate is approximately normal — reliable once n ≥ 30.</li>
                  <li>Non-response is planned separately: invite 20–40% more than n.</li>
                </ul>
              </div>
              {result.ok && (
                <div className="rounded-lg border border-border/40 bg-muted/30 p-4">
                  <div className="mb-2 text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Required n by confidence level</div>
                  <div className="grid grid-cols-3 gap-2">
                    {result.byConf.map((row) => (
                      <div key={row.conf} className={`rounded-md px-2 py-2 text-center ${row.conf === conf ? 'border border-primary/30 bg-primary/5' : 'bg-muted/40'}`}>
                        <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">{row.conf}%</div>
                        <div className={`font-mono text-sm font-bold tabular-nums ${row.conf === conf ? 'text-signal' : 'text-foreground'}`}>{row.required.toLocaleString()}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Updates live as you edit — the assumptions, formula substitution, and per-level targets always match the inputs on the left.
            </p>
          </div>
        </div>
      }
    />
  );
}
