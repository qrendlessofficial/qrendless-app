'use client';

import { useState, useMemo, useCallback } from 'react';
import dynamic from 'next/dynamic';
import { safeCopyToClipboard } from '@/lib/clipboard';
import { toast } from 'sonner';
import ContentPageShell from '@/components/shared/ContentPageShell';
import ToolMoreNav from '@/components/shared/ToolMoreNav';
import { ALL_CALCULATOR_TOOLS } from '@/components/shared/RelatedCalculatorTools';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { NumberInput } from '@/components/ui/number-input';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Select, SelectTrigger, SelectValue, SelectContent, SelectItem,
} from '@/components/ui/select';
import {
  GraduationCap,
  Plus,
  Trash2,
  Shield,
  Zap,
  Award,
  Copy,
  Check,
  ArrowRight,
  Calculator,
  BarChart3,
  BookOpen,
  Users,
  ClipboardList,
} from '@/components/shared/sprite-icons';
import { ToolDemoImage } from '@/components/shared/ToolDemoImage';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));


const FEATURE_CARDS = [
        { icon: GraduationCap, title: 'Standard 4.0 Scale', desc: 'Letter grades A+/A/A-/B+/B/B-/C+/C/C-/D+/D/D-/F map to 4.0/4.0/3.7/3.3/3.0/2.7/2.3/2.0/1.7/1.3/1.0/0.7/0.0. Credits are weighted into the GPA.' },
        { icon: Award, title: 'Weighted GPA (Honors)', desc: 'Toggle on weighted mode and mark AP/IB honors courses — each gets +1 grade point (capped at the chosen scale ceiling). Choose between the 4.0 and 5.0 weighted scales.' },
        { icon: Zap, title: 'Live Recalculation', desc: 'Add, edit, or remove any course and watch the total credits, total grade points, and GPA update instantly. No submit button needed.' },
        { icon: Shield, title: '100% Private', desc: 'Course names and grades stay entirely in your browser. Nothing is uploaded to any server, and there is no signup or limit.' },
      ];

const HOW_IT_WORKS = [
  {
    icon: Plus,
    title: "1. Add Your Courses",
    desc: "Click 'Add Course' for each class. Enter the course name (optional), letter grade, and credit hours.",
  },
  {
    icon: GraduationCap,
    title: "2. Pick Grade Scale",
    desc: "Choose standard 4.0 (A=4, B=3, etc.) or 4.0 with +/- (A+=4.3, A=4, A-=3.7, etc.).",
  },
  {
    icon: BarChart3,
    title: "3. See Your GPA",
    desc: "Semester GPA, total credits, and grade points appear instantly as you type. Add or remove courses freely.",
  },
];

const USE_CASES = [
  {
    icon: GraduationCap,
    name: "College Students",
    desc: "Track semester GPA in real time as grades come in \u2014 know before the transcript posts whether you made the dean's list.",
  },
  {
    icon: BookOpen,
    name: "High School Students",
    desc: "Compute unweighted GPA for college applications and see how each class affects it.",
  },
  {
    icon: Award,
    name: "Scholarship Tracking",
    desc: "Verify you are above the GPA cutoff for merit scholarships before the registrar's office posts official numbers.",
  },
  {
    icon: BarChart3,
    name: "Grad School Applicants",
    desc: "Compute your GPA on different scales \u2014 4.0, 4.3, percentage \u2014 to fill out graduate applications.",
  },
  {
    icon: Users,
    name: "Parents & Advisors",
    desc: "Quickly explain how one bad grade affects a semester GPA \u2014 and what it would take to recover.",
  },
  {
    icon: ClipboardList,
    name: "What-If Scenarios",
    desc: "Plan next semester's schedule \u2014 see what grades you need in each class to hit a target GPA.",
  },
];

const FAQ_ITEMS = [
        { q: 'What is the standard GPA scale?', a: 'On the standard 4.0 scale, A+ and A both count as 4.0, A- as 3.7, B+ as 3.3, B as 3.0, B- as 2.7, C+ as 2.3, C as 2.0, C- as 1.7, D+ as 1.3, D as 1.0, D- as 0.7, and F as 0.0.' },
        { q: 'How is GPA calculated?', a: 'GPA = (sum of grade-point × credit-hours) ÷ (sum of credit-hours). Each course contributes its grade-point value multiplied by the number of credits, and the total is divided by the total credits attempted.' },
        { q: 'What is a weighted GPA?', a: 'A weighted GPA adds a +1 bonus (per credit) to honors, AP, or IB courses. On a 4.0 scale the bonus is capped at 4.0; on a 5.0 scale the cap is 5.0 — so an A in an AP course counts as 5.0 on the 5.0 scale.' },
        { q: 'What is the difference between the 4.0 and 5.0 weighted scale?', a: 'The 5.0 scale lets an honors/AP A count as 5.0 (the full +1 bonus), while the 4.0 scale still caps every grade at 4.0. Many U.S. high schools use the 5.0 scale for honors, while most colleges use the 4.0 scale.' },
        { q: 'Are course names required?', a: 'No. Course name is optional — it only helps you keep track of which row is which. Grades and credit hours are what actually drive the GPA.' },
      ];



/**
 * GPA Calculator — 100% browser-based, pure JS math.
 * Dynamic list of courses (course name optional, grade A+/A/A-.../F, credit hours).
 * Optional weighted GPA toggle (honors/AP/IB +1 to the grade, capped per scale).
 * Output: total credits, total grade points, GPA (2 decimals).
 */

const GRADE_POINTS: Record<string, number> = {
  'A+': 4.0, 'A': 4.0, 'A-': 3.7,
  'B+': 3.3, 'B': 3.0, 'B-': 2.7,
  'C+': 2.3, 'C': 2.0, 'C-': 1.7,
  'D+': 1.3, 'D': 1.0, 'D-': 0.7,
  'F': 0.0,
};

const GRADE_ORDER = ['A+', 'A', 'A-', 'B+', 'B', 'B-', 'C+', 'C', 'C-', 'D+', 'D', 'D-', 'F'] as const;
type Grade = typeof GRADE_ORDER[number];

interface Course {
  id: number;
  name: string;
  grade: Grade;
  credits: string; // keep as string for the input value
  honors: boolean; // AP/IB honors bump
}

let _nextId = 1;
function nextId(): number { return _nextId++; }

function defaultCourses(): Course[] {
  return [
    { id: nextId(), name: '', grade: 'A', credits: '3', honors: false },
    { id: nextId(), name: '', grade: 'B+', credits: '3', honors: false },
    { id: nextId(), name: '', grade: 'A-', credits: '4', honors: false },
  ];
}

interface GpaResult {
  totalCredits: number;
  totalGradePoints: number;
  gpa: number;
  weightedGpa: number;
  hasHonors: boolean;
  courseCount: number;
}

function compute(courses: Course[], scale: 4 | 5): GpaResult {
  let totalCredits = 0;
  let totalGradePoints = 0;       // unweighted (base grade points × credits)
  let totalWeightedPoints = 0;    // weighted (with honors +1 per credit, capped)
  let hasHonors = false;

  for (const c of courses) {
    const credits = parseFloat(c.credits);
    if (!isFinite(credits) || credits <= 0) continue;
    const base = GRADE_POINTS[c.grade] ?? 0;

    totalCredits += credits;
    totalGradePoints += base * credits;

    if (c.honors) {
      hasHonors = true;
      // honors bump: +1 grade point per credit, capped at the scale ceiling (4.0 or 5.0)
      const capped = Math.min(base + 1, scale);
      totalWeightedPoints += capped * credits;
    } else {
      totalWeightedPoints += base * credits;
    }
  }

  const gpa = totalCredits > 0 ? totalGradePoints / totalCredits : 0;
  const weightedGpa = totalCredits > 0 ? totalWeightedPoints / totalCredits : 0;
  return {
    totalCredits,
    totalGradePoints,
    gpa,
    weightedGpa,
    hasHonors,
    courseCount: courses.length,
  };
}

export default function GpaCalculatorClient() {
  const [courses, setCourses] = useState<Course[]>(defaultCourses);
  const [weighted, setWeighted] = useState(false);
  const [scale, setScale] = useState<4 | 5>(4);
  const [copied, setCopied] = useState(false);

  const result = useMemo(() => compute(courses, scale), [courses, scale]);
  const displayGpa = weighted ? result.weightedGpa : result.gpa;

  const addCourse = useCallback(() => {
    setCourses((cs) => [...cs, { id: nextId(), name: '', grade: 'A', credits: '3', honors: false }]);
  }, []);

  const removeCourse = useCallback((id: number) => {
    setCourses((cs) => cs.length > 1 ? cs.filter((c) => c.id !== id) : cs);
  }, []);

  const updateCourse = useCallback((id: number, patch: Partial<Course>) => {
    setCourses((cs) => cs.map((c) => c.id === id ? { ...c, ...patch } : c));
  }, []);

  const handleCopy = useCallback(async () => {
    const text = `GPA: ${displayGpa.toFixed(2)} / ${scale.toFixed(1)} (${result.totalCredits} credits, ${result.courseCount} courses)`;
    const ok = await safeCopyToClipboard(text);
    setCopied(ok);
    if (ok) {
      setTimeout(() => setCopied(false), 1800);
    } else {
      toast.error('Copy failed — please copy manually.');
    }
  }, [displayGpa, scale, result]);

  return (
  <ContentPageShell>
    <div className="flex min-h-dvh flex-col">

        <section className="qre-grid">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-6 sm:py-8">
            <div className="max-w-4xl">
              <span className="mb-2.5 inline-flex items-center gap-1.5 font-mono text-[11px] font-bold text-emerald-600 dark:text-emerald-400"><span className="relative flex h-1.5 w-1.5"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-60"></span><span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500"></span></span>100% on-device</span>
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground"><GraduationCap className="h-5 w-5" /></div>
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground leading-[1.15] sm:mb-1.5">
                GPA Calculator
              </h1>
              </div>
              <p className="mt-1.5 text-[13px] sm:text-sm text-muted-foreground max-w-xl leading-relaxed">
                Compute your Grade Point Average from any number of courses. Enter the letter grade and credit hours for each class — see your semester and cumulative GPA instantly.
              </p>
            </div>
          </div>
        </section>

        <section className="qre-grid scroll-mt-14" id="tool">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="max-w-4xl mx-auto">

              {/* Premium tool card — same rounded-[28px] shell as QR generator /
                  GeneratorToolShell landing pages (unified gold-standard UI) */}
              <Card className="rounded-[28px] border border-border bg-card shadow-[0_8px_30px_rgb(0,0,0,0.12)] ring-1 ring-black/[0.04] dark:ring-white/[0.04] overflow-hidden">
                <CardContent className="p-4 sm:p-6">
                  <div className="space-y-5">
                {/* Weighted mode toggle + scale selector */}
                <div className="flex flex-wrap items-center gap-3">
                  <label className="flex items-center gap-2 cursor-pointer rounded-md border border-border/40 px-2.5 py-2 hover:bg-muted/40 transition-colors">
                    <Checkbox checked={weighted} onCheckedChange={(v) => setWeighted(v === true)} />
                    <span className="text-[11px] font-medium text-foreground">Weighted GPA (honors +1)</span>
                  </label>
                  {weighted && (
                    <Select value={String(scale)} onValueChange={(v) => setScale(v === '5' ? 5 : 4)}>
                      <SelectTrigger className="w-32" aria-label="Weighted GPA scale">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="4">4.0 scale</SelectItem>
                        <SelectItem value="5">5.0 scale</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                </div>

                {/* Courses list */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Courses</label>
                    <span className="text-[10px] text-muted-foreground/70">{courses.length} course{courses.length === 1 ? '' : 's'}</span>
                  </div>
                  <div className="space-y-2">
                    {/* Column header (sm+) */}
                    <div className="hidden sm:grid grid-cols-[1fr_88px_88px_56px_36px] gap-2 px-1 text-[9px] font-semibold text-muted-foreground/70 uppercase tracking-wider">
                      <div>Course</div>
                      <div>Grade</div>
                      <div>Credits</div>
                      <div className="text-center">Honors</div>
                      <div />
                    </div>

                    {courses.map((c) => (
                      <div key={c.id} className="grid grid-cols-1 sm:grid-cols-[1fr_88px_88px_56px_36px] gap-2 items-center">
                        <Input
                          value={c.name}
                          onChange={(e) => updateCourse(c.id, { name: e.target.value })}
                          placeholder="Course name (optional)"
                          className="text-xs"
                          aria-label="Course name"
                        />
                        <Select value={c.grade} onValueChange={(v) => updateCourse(c.id, { grade: v as Grade })}>
                          <SelectTrigger className="w-full sm:w-22 text-xs" aria-label="Grade">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {GRADE_ORDER.map((g) => (
                              <SelectItem key={g} value={g}>{g}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <NumberInput
                          type="number" inputMode="numeric" min="0" step="0.5"
                          value={c.credits}
                          onChange={(e) => updateCourse(c.id, { credits: e.target.value })}
                          className="text-xs"
                          aria-label="Credit hours"
                        />
                        <label className="flex items-center justify-center cursor-pointer">
                          <Checkbox
                            checked={c.honors}
                            onCheckedChange={(v) => updateCourse(c.id, { honors: v === true })}
                            aria-label={`Mark ${c.name || 'this course'} as honors/AP/IB`}
                          />
                        </label>
                        <Button
                          onClick={() => removeCourse(c.id)}
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-muted-foreground hover:text-red-500"
                          aria-label="Remove course"
                          disabled={courses.length === 1}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                  <Button onClick={addCourse} variant="outline" size="sm" className="mt-3 text-xs">
                    <Plus className="h-4 w-4 mr-1.5" /> Add course
                  </Button>
                </div>

                {/* Result */}
                <div className="border-t border-border/40 pt-4 space-y-3">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <Stat label="Courses" value={String(result.courseCount)} />
                    <Stat label="Total Credits" value={result.totalCredits.toFixed(1)} />
                    <Stat label="Grade Points" value={result.totalGradePoints.toFixed(2)} />
                    <Stat
                      label={weighted ? `Weighted GPA (/${scale.toFixed(1)})` : 'GPA (/4.0)'}
                      value={displayGpa.toFixed(2)}
                      highlight
                    />
                  </div>

                  <div className="flex items-stretch gap-2">
                    <div className="flex-1 min-w-0 rounded-lg border border-border/60 bg-muted/30 px-3 py-3">
                      <div className="text-[10px] text-muted-foreground mb-1 uppercase tracking-wider">
                        {weighted ? `Weighted GPA (out of ${scale.toFixed(1)})` : 'GPA (out of 4.0)'}
                      </div>
                      <div className="font-mono text-2xl sm:text-3xl font-bold text-foreground break-all">
                        {displayGpa.toFixed(2)}
                      </div>
                      {weighted && result.hasHonors && (
                        <div className="text-[10px] text-amber-600 dark:text-amber-400 font-semibold mt-1">
                          Includes +1 honors bump per credit (capped at {scale.toFixed(1)})
                        </div>
                      )}
                    </div>
                    <Button onClick={handleCopy} variant="default" className="shrink-0 h-auto px-3" aria-label="Copy GPA">
                      {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
                    </Button>
                  </div>
                  {copied && <p className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1"><Check className="h-3 w-3" /> Copied to clipboard</p>}
                </div>
              </div>
                </CardContent>
              </Card>

            </div>
          </div>
        </section>

        {/* More-in + Prev/Next — right after the tool (reference position) */}
        <section className="qre-grid">
          <div className="px-4 py-5 sm:px-6 sm:py-6 lg:px-8 xl:px-12 2xl:px-16">
            <ToolMoreNav tools={ALL_CALCULATOR_TOOLS} currentHref="/gpa-calculator/" family="Calculators" />
          </div>
        </section>

                <ToolDemoImage src="/images/calculator-tools/gpa-calculator.webp" alt="Free online GPA calculator computing grade point average from letter grades and credit hours" ariaLabel="gpa calculator illustration" />

        <section className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                Why Choose Us
              </div>
              <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                The Best GPA Calculator
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                Standard 4.0 scale with +/-. Weighted and unweighted. Plus or minus grades. Pure JavaScript.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              {FEATURE_CARDS.map((card) => {
                const Icon = card.icon;
                return (
                  <Card key={card.title} className="border-border/40 hover:border-border/80 transition-all">
                    <CardContent className="p-3 sm:p-5">
                      <div className="inline-flex h-9 w-9 sm:h-11 sm:w-11 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm mb-2 sm:mb-3">
                        <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
                      </div>
                      <h3 className="text-xs sm:text-sm font-bold text-foreground mb-1">{card.title}</h3>
                      <p className="text-[10px] sm:text-[11px] text-muted-foreground leading-relaxed">{card.desc}</p>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        <section className="bg-muted/20 scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                How It Works
              </div>
              <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                Calculate Your GPA in 3 Steps
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
              {HOW_IT_WORKS.map((step, i) => {
                const Icon = step.icon;
                return (
                  <Card key={i} className="border-border/40">
                    <CardContent className="p-4 sm:p-5">
                      <div className="inline-flex h-9 w-9 sm:h-11 sm:w-11 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm mb-2 sm:mb-3">
                        <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
                      </div>
                      <h3 className="text-xs sm:text-sm font-bold text-foreground mb-1">{step.title}</h3>
                      <p className="text-[10px] sm:text-[11px] text-muted-foreground leading-relaxed">{step.desc}</p>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        <section className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                Use Cases
              </div>
              <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                GPA Math for Every Student
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
              {USE_CASES.map((uc) => {
                const Icon = uc.icon;
                return (
                  <Card key={uc.name} className="border-border/40 hover:border-border/80 transition-all">
                    <CardContent className="p-4">
                      <div className="flex items-start gap-3">
                        <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-muted/60 shrink-0">
                          <Icon className="h-4 w-4 text-primary" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="text-xs sm:text-sm font-bold text-foreground">{uc.name}</h3>
                          <p className="text-[10px] sm:text-[11px] text-muted-foreground leading-relaxed mt-1">
                            {uc.desc}
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        <section className="bg-muted/20 scroll-mt-14" aria-label="Complete guide to gpa calculator">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="max-w-4xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                  Complete Guide
                </div>
                <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                  GPA Calculator: The Complete A-to-Z Guide
                </h2>
                <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                  Everything you need to know about GPA math, the 4.0 scale, weighted vs unweighted, plus/minus grades, and how to recover from a bad grade.
                </p>
              </div>

              <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-bold prose-headings:tracking-[-0.03em] prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-li:text-muted-foreground prose-li:leading-relaxed prose-strong:text-foreground">
                <h3>What Is a GPA Calculator?</h3>
                <p>A <strong>GPA calculator</strong> computes your grade point average from a list of courses, each with a letter grade and credit hours. The formula is <code>GPA = total_grade_points / total_credit_hours</code>, where grade points = grade_value × credit_hours.</p>

                <h3>Why Use Our GPA Calculator?</h3>
                <p>Here is what makes this the right tool for GPA math:</p>
                <ul>
                  <li><strong>Standard 4.0 scale</strong> — A=4, B=3, C=2, D=1, F=0.</li>
                  <li><strong>Plus/minus grades</strong> — A+=4.0/4.3, A=4, A-=3.7, B+=3.3, B=3, B-=2.7, etc.</li>
                  <li><strong>Weighted GPA</strong> — honors and AP/IB classes add 0.5 or 1.0 to the grade value.</li>
                  <li><strong>Any number of courses</strong> — add or remove rows as you go.</li>
                  <li><strong>Instant</strong> — GPA updates as you type grades and credits.</li>
                  <li><strong>Private</strong> — your transcript data never leaves your browser.</li>
                </ul>

                <h3>How the GPA Math Works</h3>
                <p>For a semester with 4 classes: <code>A (4 credits) + B+ (3 credits) + B (3 credits) + C+ (4 credits) = 4×4 + 3.3×3 + 3×3 + 2.3×4 = 16 + 9.9 + 9 + 9.2 = 44.1 grade points</code> over <code>4+3+3+4 = 14 credits</code>. GPA = 44.1 / 14 = 3.15.</p>

                <h3>Weighted vs Unweighted GPA</h3>
                <p><strong>Unweighted GPA</strong> — letter grades on the 4.0 scale only. An A in AP Calculus counts the same as an A in gym. <strong>Weighted GPA</strong> — adds a bonus (typically +0.5 for honors, +1.0 for AP/IB) to the grade value of advanced classes. So an A in AP Calculus might be worth 5.0, not 4.0. Weighted GPA can exceed 4.0; unweighted caps at 4.0.</p>

                <h3>Who Uses a GPA Calculator?</h3>
                <p>Many people run GPA math every day:</p>
                <ul>
                  <li><strong>College students</strong> — track semester GPA in real time as grades come in.</li>
                  <li><strong>High school students</strong> — compute unweighted GPA for college applications.</li>
                  <li><strong>Scholarship applicants</strong> — verify they are above the GPA cutoff before applying.</li>
                  <li><strong>Grad school applicants</strong> — compute GPA on different scales for applications.</li>
                  <li><strong>Parents and advisors</strong> — explain how one bad grade affects a semester.</li>
                  <li><strong>Registration planners</strong> — what-if scenarios for next semester's schedule.</li>
                </ul>

                <h3>Plus/Minus Grading: How It Affects GPA</h3>
                <p>Plus/minus grading gives finer resolution but typically lowers GPA by 0.1-0.2 compared to flat A/B/C grading. A typical plus/minus scale:</p>
                <ul>
                  <li><strong>A+ = 4.0</strong> (some schools cap at 4.0, others use 4.3)</li>
                  <li><strong>A = 4.0, A- = 3.7</strong></li>
                  <li><strong>B+ = 3.3, B = 3.0, B- = 2.7</strong></li>
                  <li><strong>C+ = 2.3, C = 2.0, C- = 1.7</strong></li>
                  <li><strong>D+ = 1.3, D = 1.0, D- = 0.7</strong></li>
                  <li><strong>F = 0.0</strong> (no F+ or F-)</li>
                </ul>

                <h3>Tips for Accurate GPA Math</h3>
                <ol>
                  <li>Use your school's official grade scale — some cap A+ at 4.0, others use 4.3.</li>
                  <li>For weighted GPA, check whether your school adds 0.5 (honors) or 1.0 (AP/IB) — or both.</li>
                  <li>Cumulative GPA includes all semesters; semester GPA is the current term only.</li>
                  <li>Withdrawals (W) usually do not affect GPA; pass/fail (P/F) typically does not either.</li>
                  <li>For transfer students, GPA usually restarts at the new school — the old GPA does not transfer.</li>
                </ol>

                <h3>Frequently Asked Questions About GPA</h3>
                <p><strong>What is a 4.0 GPA?</strong> — All A's, the highest possible unweighted GPA. A B average is 3.0; C average is 2.0.</p>
                <p><strong>How do I recover from a bad grade?</strong> — Re-take the class if your school allows grade replacement. Otherwise, take more credits in stronger subjects to dilute the impact.</p>
                <p><strong>What GPA do I need for grad school?</strong> — Most master's programs want 3.0+. Top-tier PhD programs want 3.7+. Law and med schools have their own weighted formulas.</p>
                <p><strong>Does my high school GPA carry to college?</strong> — No. College GPA starts fresh at 0.0. But high school GPA matters for college admissions.</p>

                <h3>Comparing GPA Calculators</h3>
                <p>When picking a GPA calculator, look for one that supports:</p>
                <ul>
                  <li><strong>Plus/minus grades</strong> (A+, A, A-, etc.).</li>
                  <li><strong>Weighted GPA</strong> for honors/AP/IB classes.</li>
                  <li><strong>Any number of courses</strong>.</li>
                  <li><strong>Total credits and grade points</strong> alongside the GPA.</li>
                  <li><strong>Browser-only math</strong> — your transcript is private.</li>
                </ul>

                <h3>Ready to Calculate Your GPA?</h3>
                <p>Add your courses, enter letter grades and credit hours above to see your semester GPA and total grade points instantly. <a href="#tool">Jump back to the calculator above ↑</a></p>
              </article>
            </div>
          </div>
        </section>


        <section className="bg-muted/20 scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 pt-8 sm:pt-12 pb-0 sm:pb-0">
            <div className="max-w-3xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                  FAQ
                </div>
                <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                  Frequently Asked Questions
                </h2>
                <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                  Everything you need to know about GPA math and grading scales.
                </p>
              </div>
              <div className="space-y-2">
                {FAQ_ITEMS.map((item, i) => (
                  <details
                    key={i}
                    className="group rounded-lg border border-border/40 bg-card p-3 sm:p-4 hover:border-border/80 transition-colors"
                  >
                    <summary className="cursor-pointer list-none flex items-start justify-between gap-3">
                      <span className="text-sm sm:text-base font-semibold text-foreground flex-1">{item.q}</span>
                      <ArrowRight className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5 group-open:rotate-90 transition-transform" />
                    </summary>
                    <p className="mt-2 text-[13px] sm:text-sm text-muted-foreground leading-relaxed">{item.a}</p>
                  </details>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="relative scroll-clip bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12 text-center">
            <h2 className="text-lg sm:text-2xl font-bold text-white mb-2">Ready to Calculate Your GPA?</h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Standard 4.0 scale. Plus/minus grades. Weighted GPA for honors and AP. No signup.
            </p>

            <a
              href="#tool"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline"
            >
              <Calculator className="h-4 w-4" /> Open the Calculator
              <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </a>
          </div>
        </section>

        <div className="mt-auto">
          <PremiumFooter />
        </div>
    </div>
  </ContentPageShell>
);

}

function Stat({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div className={`rounded-lg border px-2.5 py-2 ${highlight ? 'border-primary/40 bg-primary/10' : 'border-border/40 bg-muted/20'}`}>
      <div className="text-[9px] text-muted-foreground uppercase tracking-wider">{label}</div>
      <div className={`font-mono text-base font-bold ${highlight ? 'text-primary' : 'text-foreground'}`}>{value}</div>
    </div>
  );
}
