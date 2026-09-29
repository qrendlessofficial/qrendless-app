'use client';

import { useState, useMemo, useCallback } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Select, SelectTrigger, SelectValue, SelectContent, SelectItem,
} from '@/components/ui/select';
import {
  GraduationCap, Plus, Trash2, Shield, Zap, Award, Copy, Check,
} from 'lucide-react';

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
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch { /* ignore */ }
  }, [displayGpa, scale, result]);

  return (
    <GeneratorToolShell toolFirst={true}
      title="GPA Calculator"
      seoTitle="GPA Calculator"
      seoDescription="Calculate your college GPA online. Add courses with letter grades (A+ through F) and credit hours. Optional weighted GPA on a 4.0 or 5.0 scale for AP/IB honors courses. 100% browser-based, no signup."
      features={[
        { icon: GraduationCap, title: 'Standard 4.0 Scale', desc: 'Letter grades A+/A/A-/B+/B/B-/C+/C/C-/D+/D/D-/F map to 4.0/4.0/3.7/3.3/3.0/2.7/2.3/2.0/1.7/1.3/1.0/0.7/0.0. Credits are weighted into the GPA.' },
        { icon: Award, title: 'Weighted GPA (Honors)', desc: 'Toggle on weighted mode and mark AP/IB honors courses — each gets +1 grade point (capped at the chosen scale ceiling). Choose between the 4.0 and 5.0 weighted scales.' },
        { icon: Zap, title: 'Live Recalculation', desc: 'Add, edit, or remove any course and watch the total credits, total grade points, and GPA update instantly. No submit button needed.' },
        { icon: Shield, title: '100% Private', desc: 'Course names and grades stay entirely in your browser. Nothing is uploaded to any server, and there is no signup or limit.' },
      ]}
      faqs={[
        { q: 'What is the standard GPA scale?', a: 'On the standard 4.0 scale, A+ and A both count as 4.0, A- as 3.7, B+ as 3.3, B as 3.0, B- as 2.7, C+ as 2.3, C as 2.0, C- as 1.7, D+ as 1.3, D as 1.0, D- as 0.7, and F as 0.0.' },
        { q: 'How is GPA calculated?', a: 'GPA = (sum of grade-point × credit-hours) ÷ (sum of credit-hours). Each course contributes its grade-point value multiplied by the number of credits, and the total is divided by the total credits attempted.' },
        { q: 'What is a weighted GPA?', a: 'A weighted GPA adds a +1 bonus (per credit) to honors, AP, or IB courses. On a 4.0 scale the bonus is capped at 4.0; on a 5.0 scale the cap is 5.0 — so an A in an AP course counts as 5.0 on the 5.0 scale.' },
        { q: 'What is the difference between the 4.0 and 5.0 weighted scale?', a: 'The 5.0 scale lets an honors/AP A count as 5.0 (the full +1 bonus), while the 4.0 scale still caps every grade at 4.0. Many U.S. high schools use the 5.0 scale for honors, while most colleges use the 4.0 scale.' },
        { q: 'Are course names required?', a: 'No. Course name is optional — it only helps you keep track of which row is which. Grades and credit hours are what actually drive the GPA.' },
      ]}
      toolArea={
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
                  <Input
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
      }
    />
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
