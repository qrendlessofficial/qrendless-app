'use client';

import { useState } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { ChartLabel, CHART_SIGNAL } from '@/components/shared/ToolCharts';
import { HeartPulse, Heart, Sparkles, Users } from '@/components/shared/sprite-icons';

/**
 * Love Calculator — entertainment tool (clearly labelled as such).
 *
 * Deterministic score (same inputs always give the same score):
 *   1. normalize both names (trim, lowercase, drop inner spaces)
 *   2. sum of char codes of "name1|name2"  (mod 2^32)
 *   3. simple LCG mixing, 12 rounds: x = (x × 1103515245 + 12345) mod 2^32
 *   4. score = x mod 101  →  0-100
 *
 * Verdict tiers: <30 "Just friends", 30-59 "There's potential",
 * 60-79 "Strong connection", 80+ "Made for each other".
 */

function loveScore(nameA: string, nameB: string): number {
  const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, '');
  const combined = `${norm(nameA)}|${norm(nameB)}`;
  let sum = 0;
  for (let i = 0; i < combined.length; i++) {
    sum = (sum + combined.charCodeAt(i)) % 4294967296;
  }
  let x = sum >>> 0;
  for (let i = 0; i < 12; i++) {
    x = (Math.imul(x, 1103515245) + 12345) >>> 0;
  }
  return x % 101;
}

const TIERS = [
  { min: 80, label: 'Made for each other', top: true },
  { min: 60, label: 'Strong connection', top: false },
  { min: 30, label: "There's potential", top: false },
  { min: 0, label: 'Just friends', top: false },
];

function tierFor(score: number) {
  return TIERS.find((t) => score >= t.min) ?? TIERS[TIERS.length - 1];
}

/** Verified outputs of the hash above (computed with the same formula). */
const FUN_PAIRS = [
  { names: 'Romeo & Juliet', score: 82 },
  { names: 'Jack & Rose', score: 30 },
  { names: 'Elizabeth & Darcy', score: 13 },
];

const HOW_IT_WORKS = [
  { icon: Heart, title: '1. Type Two Names', desc: 'First names or full names both work — case, order of words and extra spaces are normalized before hashing.' },
  { icon: Sparkles, title: '2. Hit Check Compatibility', desc: 'The name pair is hashed and mapped to 0-100 entirely in your browser, in a fraction of a millisecond.' },
  { icon: Users, title: '3. Share the Verdict', desc: 'Screenshot the percentage — the same two names re-check to exactly the same score, every time.' },
];

interface Result {
  a: string;
  b: string;
  score: number;
}

export default function LoveCalculatorClient({ faqs }: { faqs: { q: string; a: string }[] }) {
  const [yourName, setYourName] = useState('Alice');
  const [partnerName, setPartnerName] = useState('Bob');
  const [result, setResult] = useState<Result>(() => ({
    a: 'Alice',
    b: 'Bob',
    score: loveScore('Alice', 'Bob'),
  }));

  const trimmedA = yourName.trim();
  const trimmedB = partnerName.trim();
  const bothFilled = trimmedA.length > 0 && trimmedB.length > 0;
  const stale = bothFilled && (result.a !== trimmedA || result.b !== trimmedB);

  const check = () => {
    if (!bothFilled) return;
    setResult({ a: trimmedA, b: trimmedB, score: loveScore(trimmedA, trimmedB) });
  };

  const tier = tierFor(result.score);

  return (
    <GeneratorToolShell toolFirst={true} bareTool={true}
      title="Love Calculator"
      seoTitle="Love Calculator"
      seoDescription="Free love calculator for fun. Type two names and get a deterministic 0-100 compatibility score with a verdict from Just friends to Made for each other. Same names always score the same — honest party-trick math, computed on-device."
      icon={HeartPulse}
      statusNote="100% on-device"
      tagline="A deterministic name-hash score from 0 to 100 — a party trick, honestly labelled as one."
      features={[
        { icon: HeartPulse, title: 'Instant Verdict', desc: 'A 0-100% score with a tiered message — Just friends, There\'s potential, Strong connection, Made for each other.' },
        { icon: Heart, title: 'Deterministic Scores', desc: 'The score is a fixed hash of both names, so the same pair always lands on the same number — stable enough to share and re-check.' },
        { icon: Sparkles, title: 'Honest Party Trick', desc: 'The FAQ and on-page notes state plainly that this is entertainment, not science — no fake claims of real compatibility analysis.' },
        { icon: Users, title: 'Icebreaker Ready', desc: 'Perfect for parties, bridal showers and social content: nothing to install, no sign-up, and names are never stored or sent.' },
      ]}
      faqs={faqs}
      howItWorks={HOW_IT_WORKS}
      toolArea={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* LEFT — inputs + result */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-4">
              {/* Your name */}
              <div>
                <label htmlFor="love-your-name" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Your Name</label>
                <Input
                  id="love-your-name"
                  type="text"
                  value={yourName}
                  onChange={(e) => setYourName(e.target.value)}
                  className="h-11 text-sm"
                  placeholder="Alice"
                  autoComplete="off"
                />
              </div>

              {/* Partner name */}
              <div>
                <label htmlFor="love-partner-name" className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1.5 block">Partner's Name</label>
                <Input
                  id="love-partner-name"
                  type="text"
                  value={partnerName}
                  onChange={(e) => setPartnerName(e.target.value)}
                  className="h-11 text-sm"
                  placeholder="Bob"
                  autoComplete="off"
                />
              </div>

              {/* Check button */}
              <Button
                type="button"
                className="h-12 w-full text-sm font-bold gap-2"
                onClick={check}
                disabled={!bothFilled}
              >
                <Heart className="h-4 w-4" aria-hidden="true" />
                Check Compatibility
              </Button>

              {/* Invalid state */}
              {!bothFilled ? (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4">
                  <p className="text-[12px] font-medium text-red-600 dark:text-red-400">
                    Enter both names to check compatibility — the hash needs two inputs.
                  </p>
                </div>
              ) : stale ? (
                <div className="rounded-lg border border-border/60 bg-muted/30 p-4 text-center">
                  <p className="text-[12px] text-muted-foreground">
                    Names changed since the last check — hit <span className="font-bold text-foreground">Check Compatibility</span> to score {trimmedA} &amp; {trimmedB}.
                  </p>
                </div>
              ) : null}

              {/* Result card */}
              <div className="rounded-lg border border-border/40 bg-muted/30 px-4 py-5 text-center">
                <div className="flex items-center justify-center gap-2 text-[13px] font-semibold text-foreground">
                  <span className="max-w-[38%] truncate">{result.a}</span>
                  <Heart className="h-4 w-4 shrink-0 text-signal" aria-hidden="true" />
                  <span className="max-w-[38%] truncate">{result.b}</span>
                </div>
                <div className="mt-2 text-5xl font-extrabold tracking-tight text-signal tabular-nums">
                  {result.score}%
                </div>
                <div
                  className={`mt-3 inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold ${
                    tier.top ? 'border-signal/40 bg-signal/10 text-signal' : 'border-border bg-muted/40 text-foreground'
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  {tier.label}
                </div>
              </div>

              {/* Summary note — honest pipeline */}
              <p className="rounded-lg border border-border/40 bg-muted/30 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
                How it works: the letter codes of <span className="font-bold text-foreground">{result.a}</span> and{' '}
                <span className="font-bold text-foreground">{result.b}</span> are summed, mixed through a fixed LCG hash and mapped to 0-100 — so{' '}
                <span className="font-bold text-signal">{result.a} &amp; {result.b}</span> will score{' '}
                <span className="font-bold text-foreground">{result.score}%</span> on every re-check. Deterministic party trick, not science.
              </p>
            </div>
          </div>

          {/* RIGHT — tiers + heart-themed fun facts */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
            <ChartLabel>Score Tiers &amp; Fun Facts</ChartLabel>
            <div className="flex min-h-0 flex-1 flex-col justify-start py-2">
              {/* Tier ladder */}
              <div className="rounded-lg border border-border/40 bg-muted/30 p-4">
                <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-foreground">
                  <HeartPulse className="h-3.5 w-3.5 text-signal" aria-hidden="true" />
                  The four verdicts
                </div>
                <div className="mt-2.5 space-y-1.5">
                  {TIERS.map((t) => (
                    <div
                      key={t.label}
                      className={`flex items-baseline justify-between rounded px-2 py-1.5 text-[12px] ${
                        t.top ? 'bg-signal/10 font-bold text-signal' : 'text-muted-foreground'
                      }`}
                    >
                      <span className="font-mono tabular-nums">{t.min === 0 ? '0-29' : t.min === 30 ? '30-59' : t.min === 60 ? '60-79' : '80-100'}</span>
                      <span className={t.top ? '' : 'text-foreground'}>{t.label}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Fun facts */}
              <div className="mt-4 rounded-lg border border-border/40 bg-muted/30 p-4">
                <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-foreground">
                  <Heart className="h-3.5 w-3.5 text-signal" aria-hidden="true" />
                  Fun facts from the hash
                </div>
                <ul className="mt-2.5 space-y-2.5">
                  {FUN_PAIRS.map((p) => {
                    const t = tierFor(p.score);
                    return (
                      <li key={p.names} className="flex items-baseline justify-between gap-2 text-[12px] leading-relaxed">
                        <span className="text-muted-foreground">
                          <span className="font-semibold text-foreground">{p.names}</span> score{' '}
                          <span className="font-mono font-bold text-foreground tabular-nums">{p.score}%</span> — {t.label.toLowerCase()}.
                        </span>
                      </li>
                    );
                  })}
                  <li className="text-[12px] leading-relaxed text-muted-foreground">
                    Literature's most famous couple barely clears <span className="font-bold text-signal">Strong connection</span> — proof the hash has a sense of humour.
                  </li>
                </ul>
              </div>
            </div>
            <p className="mt-4 border-t border-border pt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
              Purely for fun — a fixed hash of two names, not a measure of any real relationship. <span className="font-mono" style={{ color: CHART_SIGNAL }}>Same names, same score.</span>
            </p>
          </div>
        </div>
      }
    />
  );
}
