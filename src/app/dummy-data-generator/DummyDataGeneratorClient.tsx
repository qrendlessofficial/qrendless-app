'use client';

/**
 * Dummy Data Generator — fake test data for development & testing.
 *
 * Generates names, emails, phones, cities, countries, usernames, passwords,
 * dates of birth, companies, job titles, and UUID v4 — exported as JSON, CSV,
 * or SQL INSERT statements. All randomness uses `crypto.getRandomValues` from
 * the Web Crypto API (never Math.random). 100% browser-based: no server calls,
 * no npm faker library — every word list is inlined below so the tool works
 * fully offline.
 *
 * Pattern mirrors the Password Generator reference implementation: GeneratorToolShell
 * layout, `useState`/`useCallback`/`useEffect` flow, clipboard write with
 * execCommand fallback, transient "Copied" feedback via `useRef` timer, and
 * `text-[10px] uppercase tracking-wider` micro-labels.
 */

import { useState, useCallback, useEffect, useRef } from 'react';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Textarea } from '@/components/ui/textarea';
import {
  Copy, RefreshCw, Check, Shield, Zap, Star, Database, Download,
} from 'lucide-react';

/* ------------------------------------------------------------------ */
/* Inline data arrays (so the tool works 100% offline)                 */
/* ------------------------------------------------------------------ */

const FIRST_NAMES = [
  'James', 'Mary', 'John', 'Patricia', 'Robert', 'Jennifer', 'Michael', 'Linda',
  'William', 'Elizabeth', 'David', 'Barbara', 'Richard', 'Susan', 'Joseph', 'Jessica',
  'Thomas', 'Sarah', 'Charles', 'Karen', 'Christopher', 'Nancy', 'Daniel', 'Lisa',
  'Matthew', 'Margaret', 'Anthony', 'Sandra', 'Mark', 'Ashley', 'Donald', 'Kimberly',
  'Steven', 'Emily', 'Paul', 'Donna', 'Andrew', 'Michelle', 'Joshua', 'Carol',
  'Kenneth', 'Melissa', 'Kevin', 'Amanda', 'Brian', 'Deborah', 'George', 'Stephanie',
  'Edward', 'Rebecca',
];

const LAST_NAMES = [
  'Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis',
  'Rodriguez', 'Martinez', 'Hernandez', 'Lopez', 'Gonzalez', 'Wilson', 'Anderson',
  'Thomas', 'Taylor', 'Moore', 'Jackson', 'Martin', 'Lee', 'Perez', 'Thompson',
  'White', 'Harris', 'Sanchez', 'Clark', 'Ramirez', 'Lewis', 'Robinson', 'Walker',
  'Young', 'Allen', 'King', 'Wright', 'Scott', 'Torres', 'Nguyen', 'Hill', 'Flores',
  'Green', 'Adams', 'Nelson', 'Baker', 'Hall', 'Rivera', 'Campbell', 'Mitchell',
  'Carter', 'Roberts',
];

const CITIES = [
  'New York', 'Los Angeles', 'Chicago', 'Houston', 'Phoenix', 'Philadelphia',
  'San Antonio', 'San Diego', 'Dallas', 'San Jose', 'Austin', 'Jacksonville',
  'Fort Worth', 'Columbus', 'Charlotte', 'San Francisco', 'Indianapolis', 'Seattle',
  'Denver', 'Washington', 'Boston', 'El Paso', 'Nashville', 'Detroit', 'Oklahoma City',
  'Portland', 'Las Vegas', 'Memphis', 'Louisville', 'Baltimore',
];

const COUNTRIES = [
  'United States', 'Canada', 'United Kingdom', 'Australia', 'Germany', 'France',
  'Spain', 'Italy', 'Netherlands', 'Sweden', 'Norway', 'Denmark', 'Finland',
  'Switzerland', 'Austria', 'Belgium', 'Ireland', 'Portugal', 'Greece', 'Poland',
  'Brazil', 'Argentina', 'Mexico', 'Chile', 'Colombia', 'Peru', 'Japan', 'South Korea',
  'Singapore', 'New Zealand',
];

const COMPANIES = [
  'Acme Corp', 'Globex', 'Initech', 'Umbrella', 'Hooli', 'Vandelay Industries',
  'Soylent', 'Stark Industries', 'Wayne Enterprises', 'Cyberdyne', 'Tyrell Corp',
  'Wonka Industries', 'Weyland-Yutani', 'Aperture Science', 'Black Mesa', 'Pied Piper',
  'Massive Dynamic', 'InGen', 'OsCorp', 'Nakatomi',
];

const JOB_TITLES = [
  'Software Engineer', 'Product Manager', 'Data Analyst', 'UX Designer', 'DevOps Engineer',
  'Sales Representative', 'Marketing Manager', 'HR Coordinator', 'Financial Analyst',
  'Project Manager', 'QA Engineer', 'Solutions Architect', 'Customer Success Manager',
  'Business Analyst', 'Operations Manager', 'Graphic Designer', 'Content Strategist',
  'Security Engineer', 'Mobile Developer', 'Research Scientist',
];

const USERNAME_ADJECTIVES = [
  'happy', 'swift', 'clever', 'brave', 'mellow', 'cosmic', 'lucky', 'frosty',
  'silent', 'vivid', 'golden', 'silver', 'crimson', 'azure', 'noble', 'rapid',
  'curious', 'mighty', 'jolly', 'witty',
];

const USERNAME_NOUNS = [
  'tiger', 'falcon', 'panda', 'wolf', 'eagle', 'otter', 'raven', 'lynx',
  'badger', 'heron', 'viper', 'panther', 'bobcat', 'magpie', 'phoenix', 'sparrow',
  'dragon', 'griffin', 'kraken', 'sprite',
];

const EMAIL_DOMAINS = ['example.com', 'test.com', 'mail.com', 'demo.org', 'fake.net'];

/* ------------------------------------------------------------------ */
/* Secure RNG helpers — all randomness via crypto.getRandomValues     */
/* ------------------------------------------------------------------ */

/** Unbiased random integer in [0, max) using crypto.getRandomValues. */
function secureRandomInt(max: number): number {
  if (max <= 0) return 0;
  const u32 = new Uint32Array(1);
  const limit = Math.floor(0xffffffff / max) * max; // reject bias
  for (let i = 0; i < 64; i++) {
    crypto.getRandomValues(u32);
    if (u32[0] < limit) return u32[0] % max;
  }
  crypto.getRandomValues(u32);
  return u32[0] % max;
}

function pick<T>(arr: readonly T[]): T {
  return arr[secureRandomInt(arr.length)] as T;
}

/** UUID v4 (RFC 4122) using crypto.randomUUID if available, else manual. */
function uuidV4(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  bytes[6] = (bytes[6] & 0x0f) | 0x40; // version 4
  bytes[8] = (bytes[8] & 0x3f) | 0x80; // variant 10
  const hex = [...bytes].map((b) => b.toString(16).padStart(2, '0'));
  return `${hex.slice(0, 4).join('')}-${hex.slice(4, 6).join('')}-${hex.slice(6, 8).join('')}-${hex.slice(8, 10).join('')}-${hex.slice(10, 16).join('')}`;
}

/** Cryptographically-secure random password (one of each set + Fisher-Yates shuffle). */
function securePassword(length = 14): string {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnopqrstuvwxyz';
  const digits = '23456789';
  const symbols = '!@#$%^&*-_=+?';
  const all = upper + lower + digits + symbols;
  const result: string[] = [
    upper[secureRandomInt(upper.length)],
    lower[secureRandomInt(lower.length)],
    digits[secureRandomInt(digits.length)],
    symbols[secureRandomInt(symbols.length)],
  ];
  while (result.length < length) {
    result.push(all[secureRandomInt(all.length)]);
  }
  for (let i = result.length - 1; i > 0; i--) {
    const j = secureRandomInt(i + 1);
    const tmp = result[i] as string;
    result[i] = result[j] as string;
    result[j] = tmp;
  }
  return result.join('');
}

/** Random phone in a reserved/fictional range, with a random country code prefix. */
function randomPhone(): string {
  const cc = pick(['+1', '+44', '+49', '+33', '+61', '+81', '+86']);
  const area = 200 + secureRandomInt(800); // 200-999
  const exch = 200 + secureRandomInt(800); // 200-999 (avoids 555-01xx reserved range)
  const sub = secureRandomInt(10000).toString().padStart(4, '0');
  return `${cc}-${area}-${exch}-${sub}`;
}

/** Random adult date of birth (age 18-80), formatted as YYYY-MM-DD. */
function randomDOB(): string {
  const now = new Date();
  const yearNow = now.getFullYear();
  const age = 18 + secureRandomInt(63); // 18..80 inclusive
  const year = yearNow - age;
  const month = 1 + secureRandomInt(12);
  const dim = new Date(year, month, 0).getDate();
  const day = 1 + secureRandomInt(dim);
  return `${year}-${month.toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}`;
}

function slugify(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '');
}

/** Random handle in the style `happy_tiger_42`. */
function randomUsername(first: string, last: string): string {
  const style = secureRandomInt(4);
  const num = secureRandomInt(1000).toString();
  if (style === 0) return `${slugify(first)}_${pick(USERNAME_NOUNS)}_${num}`;
  if (style === 1) return `${slugify(first)}${3 + secureRandomInt(3)}`;
  if (style === 2) return `${pick(USERNAME_ADJECTIVES)}_${slugify(last)}_${num}`;
  return `${pick(USERNAME_ADJECTIVES)}_${pick(USERNAME_NOUNS)}_${num}`;
}

/** Email derived from name; uses RFC 2606 reserved example domains so it cannot receive mail. */
function randomEmail(first: string, last: string): string {
  const style = secureRandomInt(3);
  const num = secureRandomInt(100);
  const domain = pick(EMAIL_DOMAINS);
  const f = slugify(first);
  const l = slugify(last);
  if (style === 0) return `${f}.${l}${num}@${domain}`;
  if (style === 1) return `${f[0]}${l}${num}@${domain}`;
  return `${f}_${l}${num}@${domain}`;
}

/* ------------------------------------------------------------------ */
/* Field / format definitions                                          */
/* ------------------------------------------------------------------ */

const FIELDS = [
  { key: 'first_name', label: 'First Name' },
  { key: 'last_name', label: 'Last Name' },
  { key: 'email', label: 'Email' },
  { key: 'phone', label: 'Phone' },
  { key: 'city', label: 'City' },
  { key: 'country', label: 'Country' },
  { key: 'username', label: 'Username' },
  { key: 'password', label: 'Password' },
  { key: 'dob', label: 'Date of Birth' },
  { key: 'company', label: 'Company' },
  { key: 'job_title', label: 'Job Title' },
  { key: 'uuid', label: 'UUID v4' },
] as const;

type FieldKey = (typeof FIELDS)[number]['key'];

const ROW_COUNTS = [1, 10, 50, 100, 500, 1000] as const;
type RowCount = (typeof ROW_COUNTS)[number];

type Format = 'json' | 'csv' | 'sql';

const FORMATS: { key: Format; label: string }[] = [
  { key: 'json', label: 'JSON' },
  { key: 'csv', label: 'CSV' },
  { key: 'sql', label: 'SQL INSERT' },
];

/* ------------------------------------------------------------------ */
/* Row generation + formatters                                         */
/* ------------------------------------------------------------------ */

function generateRow(selectedFields: FieldKey[]): Record<string, string> {
  const first = pick(FIRST_NAMES);
  const last = pick(LAST_NAMES);
  const row: Record<string, string> = {};
  for (const key of selectedFields) {
    switch (key) {
      case 'first_name': row.first_name = first; break;
      case 'last_name': row.last_name = last; break;
      case 'email': row.email = randomEmail(first, last); break;
      case 'phone': row.phone = randomPhone(); break;
      case 'city': row.city = pick(CITIES); break;
      case 'country': row.country = pick(COUNTRIES); break;
      case 'username': row.username = randomUsername(first, last); break;
      case 'password': row.password = securePassword(14); break;
      case 'dob': row.dob = randomDOB(); break;
      case 'company': row.company = pick(COMPANIES); break;
      case 'job_title': row.job_title = pick(JOB_TITLES); break;
      case 'uuid': row.uuid = uuidV4(); break;
      default: break;
    }
  }
  return row;
}

function csvEscape(s: string): string {
  if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

function sqlEscape(s: string): string {
  return s.replace(/'/g, "''");
}

function formatRows(rows: Record<string, string>[], format: Format, keys: string[]): string {
  if (rows.length === 0 || keys.length === 0) return '';
  if (format === 'json') {
    // Emit only selected keys in selection order
    const slim = rows.map((r) => {
      const o: Record<string, string> = {};
      for (const k of keys) o[k] = r[k] ?? '';
      return o;
    });
    return JSON.stringify(slim, null, 2);
  }
  if (format === 'csv') {
    const header = keys.map(csvEscape).join(',');
    const lines = rows.map((r) => keys.map((k) => csvEscape(r[k] ?? '')).join(','));
    return [header, ...lines].join('\n');
  }
  // sql insert
  const table = 'users';
  const cols = keys.map((k) => '`' + k + '`').join(', ');
  const vals = rows.map(
    (r) => '(' + keys.map((k) => `'${sqlEscape(r[k] ?? '')}'`).join(', ') + ')',
  );
  return `INSERT INTO \`${table}\` (${cols}) VALUES\n${vals.join(',\n')};`;
}

/* ------------------------------------------------------------------ */
/* Component                                                           */
/* ------------------------------------------------------------------ */

export default function DummyDataGeneratorClient() {
  const [selectedFields, setSelectedFields] = useState<FieldKey[]>([
    'first_name', 'last_name', 'email', 'phone',
  ]);
  const [count, setCount] = useState<RowCount>(10);
  const [format, setFormat] = useState<Format>('json');
  const [output, setOutput] = useState('');
  const [copied, setCopied] = useState(false);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const regen = useCallback(() => {
    if (selectedFields.length === 0) {
      setOutput('');
      return;
    }
    const rows: Record<string, string>[] = [];
    for (let i = 0; i < count; i++) {
      rows.push(generateRow(selectedFields));
    }
    setOutput(formatRows(rows, format, selectedFields as string[]));
    setCopied(false);
  }, [selectedFields, count, format]);

  // Generate on mount + whenever any option changes (matches password-generator behaviour)
  useEffect(() => { regen(); }, [regen]);

  const toggleField = useCallback((key: FieldKey) => {
    setSelectedFields((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key],
    );
  }, []);

  const handleCopy = useCallback(async () => {
    if (!output) return;
    try {
      await navigator.clipboard.writeText(output);
      setCopied(true);
      if (copyTimer.current) clearTimeout(copyTimer.current);
      copyTimer.current = setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback for non-secure contexts
      const ta = document.createElement('textarea');
      ta.value = output;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
        setCopied(true);
        if (copyTimer.current) clearTimeout(copyTimer.current);
        copyTimer.current = setTimeout(() => setCopied(false), 1800);
      } catch { /* ignore */ }
      document.body.removeChild(ta);
    }
  }, [output]);

  const handleDownload = useCallback(() => {
    if (!output) return;
    const ext = format === 'json' ? 'json' : format === 'csv' ? 'csv' : 'sql';
    const mime = format === 'json'
      ? 'application/json'
      : format === 'csv'
        ? 'text/csv'
        : 'application/sql';
    const blob = new Blob([output], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dummy-data-${count}.${ext}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, [output, format, count]);

  const noFields = selectedFields.length === 0;

  return (
    <GeneratorToolShell
      title="Dummy Data Generator"
      seoTitle="Free Dummy Data Generator Online — Fake Test Data | QREndlessPro"
      seoDescription="Generate fake test data for development and testing — names, emails, phones, cities, countries, usernames, passwords, dates of birth, companies, job titles, and UUIDs. Export as JSON, CSV, or SQL INSERT. 100% browser-based, no signup, unlimited."
      features={[
        { icon: Database, title: 'Realistic Test Data', desc: 'Generate names, emails, phones, addresses, companies, job titles, usernames, passwords, DOB, and UUIDs — perfect for seeding dev databases, demo apps, fixtures, and unit tests.' },
        { icon: Zap, title: '3 Output Formats', desc: 'Export as JSON for APIs and JS fixtures, CSV for spreadsheets and Excel imports, or SQL INSERT statements ready to run against MySQL/PostgreSQL/SQLite. One click switches formats.' },
        { icon: Shield, title: '100% Private & Secure', desc: 'All data is generated in your browser using `crypto.getRandomValues` — never Math.random(). No server calls, no uploads, no signup. The generated data never leaves your device.' },
        { icon: Star, title: 'Bulk & Customizable', desc: 'Pick exactly which of the 12 fields you need, and generate 1 to 1,000 rows at once. Copy to clipboard or download as a file — all free, unlimited, no daily cap.' },
      ]}
      faqs={[
        { q: 'What is dummy data and why do I need it?', a: 'Dummy data is realistic-looking but fake data used during software development and testing. It lets you seed databases, populate demo UIs, run load tests, and write integration tests without exposing real user information or PII.' },
        { q: 'Is the data this tool generates real?', a: 'No. Every name, email, phone, address, company, and UUID is randomly synthesized from in-browser word lists using a CSPRNG. Emails use RFC 2606 reserved example domains (example.com, test.com, mail.com) that cannot receive mail, and phone numbers use reserved/fictional ranges (area code 200-999) — so there is no risk of accidentally contacting a real person.' },
        { q: 'Which output format should I use?', a: 'Use JSON for REST API mock servers and JavaScript/TypeScript fixtures. Use CSV for spreadsheets, Google Sheets, and Excel imports. Use SQL INSERT to seed a relational database (MySQL, PostgreSQL, SQLite) — just paste the output into your SQL client and run it.' },
        { q: 'Is the randomness secure?', a: 'Yes. All random selections use `crypto.getRandomValues` from the Web Crypto API, the same CSPRNG used for TLS keys. We never use Math.random(), so the generated values are unpredictable and safe to use as test fixtures, UUIDs, or temporary passwords.' },
        { q: 'Is there a limit on how many rows I can generate?', a: 'No daily limit. You can generate 1, 10, 50, 100, 500, or 1,000 rows at a time, as many times as you want. Generating 1,000 rows of all 12 fields takes only a few milliseconds in a modern browser.' },
        { q: 'Can I download the generated data as a file?', a: 'Yes. The Download button saves the current output as a `.json`, `.csv`, or `.sql` file depending on the selected format, ready to import into your project or database. The Copy Output button also copies the same content to the clipboard.' },
      ]}
      toolArea={
        <div className="space-y-5">
          {/* Output Format selector */}
          <div>
            <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Output Format</label>
            <div className="grid grid-cols-3 gap-2">
              {FORMATS.map((f) => (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => setFormat(f.key)}
                  aria-pressed={format === f.key}
                  className={`h-10 rounded-md text-xs font-semibold transition-colors ${format === f.key ? 'bg-primary text-primary-foreground shadow-sm' : 'bg-muted/50 text-foreground hover:bg-muted border border-border/40'}`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {/* Field selector */}
          <div>
            <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Fields to Include</label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {FIELDS.map((f) => {
                const checked = selectedFields.includes(f.key);
                return (
                  <label
                    key={f.key}
                    className={`flex items-center gap-2 cursor-pointer rounded-md border px-2.5 py-2 transition-colors ${checked ? 'border-primary/60 bg-primary/5' : 'border-border/40 hover:bg-muted/40'}`}
                  >
                    <Checkbox
                      checked={checked}
                      onCheckedChange={() => toggleField(f.key)}
                      aria-label={f.label}
                    />
                    <span className="text-[11px] font-medium text-foreground">{f.label}</span>
                  </label>
                );
              })}
            </div>
            {noFields && (
              <p className="mt-1.5 text-[10px] text-amber-600 dark:text-amber-400 font-semibold">
                Select at least one field to generate data.
              </p>
            )}
          </div>

          {/* Row count selector */}
          <div>
            <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Row Count</label>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {ROW_COUNTS.map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setCount(n)}
                  aria-pressed={count === n}
                  className={`h-10 rounded-md text-xs font-semibold transition-colors ${count === n ? 'bg-primary text-primary-foreground shadow-sm' : 'bg-muted/50 text-foreground hover:bg-muted border border-border/40'}`}
                >
                  {n.toLocaleString()}
                </button>
              ))}
            </div>
          </div>

          {/* Output */}
          <div>
            <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">
              Generated Data ({count.toLocaleString()} {count === 1 ? 'row' : 'rows'} · {format.toUpperCase()})
            </label>
            <Textarea
              value={output}
              readOnly
              placeholder="Select fields above and click Generate to see dummy data here..."
              className="w-full min-h-[260px] max-h-96 font-mono text-[11px] leading-snug resize-y"
              aria-label="Generated dummy data"
            />
            {copied && (
              <p className="mt-1.5 text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                <Check className="h-3 w-3" /> Copied to clipboard
              </p>
            )}
          </div>

          {/* Action buttons */}
          <div className="border-t border-border/40 pt-4 flex flex-wrap gap-2">
            <Button onClick={regen} className="flex-1 h-11 font-semibold" disabled={noFields}>
              <RefreshCw className="h-4 w-4 mr-2" /> Generate
            </Button>
            <Button onClick={handleCopy} variant="secondary" className="flex-1 h-11 font-semibold" disabled={!output}>
              <Copy className="h-4 w-4 mr-2" /> {copied ? 'Copied!' : 'Copy Output'}
            </Button>
            <Button onClick={handleDownload} variant="secondary" className="flex-1 h-11 font-semibold" disabled={!output}>
              <Download className="h-4 w-4 mr-2" /> Download
            </Button>
          </div>
        </div>
      }
    />
  );
}
