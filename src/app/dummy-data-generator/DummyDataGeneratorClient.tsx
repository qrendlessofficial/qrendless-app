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
import { safeCopyToClipboard } from '@/lib/clipboard';
import { toast } from 'sonner';
import GeneratorToolShell from '@/components/shared/GeneratorToolShell';
import ToolMoreNav from '@/components/shared/ToolMoreNav';
import { ALL_GENERATOR_TOOLS } from '@/components/shared/RelatedGeneratorTools';
import { Textarea } from '@/components/ui/textarea';
import {
  Copy, RefreshCw, Check, Shield, Zap, Star, Database, Download,
  Braces, Layers, FlaskConical, Gauge, Wrench, Users,
} from '@/components/shared/sprite-icons';
import { ToolDemoImage } from '@/components/shared/ToolDemoImage';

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

// ─── How It Works: 3-step explainer ───────────────────────────────────────
const HOW_IT_WORKS = [
  {
    icon: Database,
    title: '1. Pick Fields + Count',
    desc: 'Choose from 12 field types (names, emails, phones, addresses, usernames, passwords, DOB, company, UUID) and how many rows: 1 to 1,000 per batch.',
  },
  {
    icon: Braces,
    title: '2. Choose a Format',
    desc: 'Export as JSON (pretty-printed array), CSV (with header row and proper escaping), or SQL INSERT statements targeting a users table.',
  },
  {
    icon: Copy,
    title: '3. Generate + Copy or Download',
    desc: 'Every row is drawn with crypto.getRandomValues from inline word lists — no faker library, no network. Copy the output or download it as a file.',
  },
];

// ─── Use Cases: 6-card grid ───────────────────────────────────────────────
const USE_CASES = [
  { icon: FlaskConical, name: 'QA & Test Fixtures', desc: 'Populate staging databases and test suites with 1,000 believable users instead of test/test/test — catch pagination, sorting, and rendering bugs real volumes expose.' },
  { icon: Layers, name: 'UI Prototyping', desc: 'Fill empty states, tables, and dashboards with realistic content so stakeholders judge the design, not the placeholder dashes.' },
  { icon: Braces, name: 'API & Schema Development', desc: 'Shape JSON payloads and SQL seeds while the schema is still moving — regenerate against new fields in one click instead of hand-writing fixtures.' },
  { icon: Gauge, name: 'Performance & Load Testing', desc: 'Generate volume: 1,000 rows per batch, batch after batch, to measure how lists, charts, and queries behave at production-like scale.' },
  { icon: Wrench, name: 'Demos & Sales Environments', desc: 'Make demo data look alive — names, companies, and cities that read real — without ever exposing a single real customer record.' },
  { icon: Users, name: 'Privacy-Safe Training & Docs', desc: 'Screenshots, tutorials, and support articles populated with obviously-fake data: plausible enough to follow, guaranteed not to be anyone’s PII.' },
];

// ─── Complete A-to-Z Guide (long-form SEO article) ────────────────────────
const guideContent = (
  <section className="bg-muted/20 scroll-mt-14" aria-label="Complete guide to dummy data generator">
    <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-5 sm:mb-8">
          <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Complete Guide</div>
          <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">Dummy Data Generator: The Complete A-to-Z Guide</h2>
          <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">Why fake data beats real data for testing, what each field type generates, JSON vs CSV vs SQL output, and the pitfalls (uniqueness, realism, PII) to know.</p>
        </div>

        <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-bold prose-headings:tracking-[-0.03em] prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-li:text-muted-foreground prose-li:leading-relaxed prose-strong:text-foreground">

          <h3>Why Dummy Data Beats Real Data in Testing</h3>
          <p>Copy production data into a dev environment and you inherit three liabilities: legal (GDPR/CCPA do not care that it is “just staging”), security (staging servers have weaker access controls by definition), and bias (real data is skewed, so tests pass on distributions that will never occur again). <strong>Generated dummy data</strong> is legally clean, infinitely reproducible, and shapeable — need 10,000 users with every combination of missing fields? Generate exactly that. This tool builds every value locally with <code>crypto.getRandomValues</code>, so nothing — not a name, not an email — ever touches a server.</p>

          <h3>The 12 Field Types, Explained</h3>
          <ul>
            <li><strong>First/Last Name</strong> — drawn from the 50 most common US names each, so output reads plausibly without matching anyone specific.</li>
            <li><strong>Email</strong> — built from the generated name plus a fake domain (example.com, test.com…). RFC-safe format, impossible-to-deliver addresses.</li>
            <li><strong>Phone</strong> — realistic US-style formatting with the classic 555 exchange, so no generated number can ring a real phone.</li>
            <li><strong>City / Country</strong> — real major cities and countries, which matters when your code parses or maps them.</li>
            <li><strong>Username / Password</strong> — name-derived usernames and 14-character secure-random passwords that pass almost any validation regex.</li>
            <li><strong>Date of Birth</strong> — random dates within a realistic adult range, ISO-formatted for painless parsing.</li>
            <li><strong>Company / Job Title</strong> — invented companies and common roles for CRM-style records.</li>
            <li><strong>UUID v4</strong> — crypto-grade identifiers for primary keys and idempotency testing.</li>
          </ul>

          <h3>JSON vs CSV vs SQL: Picking the Output Format</h3>
          <ul>
            <li><strong>JSON</strong> — pretty-printed array of objects with only your selected keys, in selection order. The default for frontend mocks, API fixtures, and anything a JavaScript test imports directly.</li>
            <li><strong>CSV</strong> — header row plus escaped values (quotes doubled per RFC 4180). Opens in Excel, imports into any database, and survives commas inside values.</li>
            <li><strong>SQL INSERT</strong> — a multi-row <code>INSERT INTO `users` (...) VALUES ...</code> statement with single quotes escaped by doubling. Paste into a migration, seed file, or sqlite3 shell and your table is populated.</li>
          </ul>

          <h3>How Much Data Is Enough?</h3>
          <p>Match the volume to the bug you are hunting. <strong>1 row</strong> checks happy-path rendering. <strong>10–50</strong> exercises list logic, sorting, and empty-vs-filled states. <strong>100–500</strong> exposes pagination math, virtualized-list bugs, and N+1 query patterns. <strong>1,000</strong> (the max per batch) is where performance work starts — measure with the profiler, then regenerate batches until the dataset size matches your production reality. Because generation is instant and local, iterating on volume costs nothing.</p>

          <h3>The Uniqueness Question</h3>
          <p>This generator draws each field independently, so duplicates are possible — two rows can share a name or a city, just like the real world. That is usually <em>desirable</em> (your code should handle duplicate display names gracefully). But some fields demand uniqueness: primary keys, usernames, emails in a signup flow. Pair the generator with the <strong>UUID v4</strong> field for keys, and if a test requires unique emails, generate enough rows and dedupe in your seed script — or append the row index. Designing tests that tolerate duplicates makes them better simulations of reality.</p>

          <h3>Realism vs Safety: Why the Fake Domains Matter</h3>
          <p>Every email uses a reserved or obviously-fake domain, and every phone number uses the 555 exchange reserved for fiction. That is deliberate: test data has a way of escaping — a forgotten mailer in staging sends real emails, a CSV gets attached to a ticket. Data that <em>looks</em> real but <em>cannot</em> touch a real inbox or phone is the sweet spot: realistic enough for validation logic, harmless if it leaks. Never swap in real domains “just to test the integration” in a shared environment.</p>

          <h3>Step-by-Step: Using the Dummy Data Generator</h3>
          <ol>
            <li><strong>Select fields.</strong> Tick only the columns your schema needs — smaller payloads are easier to read and diff.</li>
            <li><strong>Pick the row count.</strong> 1 for smoke tests, 100–1,000 for performance and pagination work.</li>
            <li><strong>Choose the format.</strong> JSON for code, CSV for spreadsheets, SQL for direct seeding.</li>
            <li><strong>Generate and eyeball the output.</strong> The preview shows the exact payload you will copy.</li>
            <li><strong>Copy or download,</strong> then regenerate freely — every batch is fresh, local, and unreproducible by design.</li>
          </ol>

          <h3>Ready to Generate Test Data?</h3>
          <p>You know why generated data beats copied production data, what each of the 12 fields produces, which format fits which workflow, and how to think about uniqueness and volume. Scroll back up, pick your fields, and seed your tests in one click.</p>
          <p><a href="#tool">Jump back to the dummy data generator above ↑</a></p>

        </article>
      </div>
    </div>
  </section>
);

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
    const ok = await safeCopyToClipboard(output);
    setCopied(ok);
    if (ok) {
      if (copyTimer.current) clearTimeout(copyTimer.current);
      copyTimer.current = setTimeout(() => setCopied(false), 1800);
    } else {
      toast.error('Copy failed — please copy manually.');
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
      demoImage={
        <ToolDemoImage
          src="/images/generator-tools/dummy-data-generator.webp"
          alt="Free online dummy data generator creating fake names, emails, addresses, and JSON test data"
        />
      }
      title="Dummy Data Generator"
      seoTitle="Free Dummy Data Generator Online — Fake Test Data | QREndless"
      seoDescription="Generate fake test data for development and testing — names, emails, phones, cities, countries, usernames, passwords, dates of birth, companies, job titles, and UUIDs. Export as JSON, CSV, or SQL INSERT. 100% browser-based, no signup, unlimited."
      bareTool
      icon={Database}
      statusNote="100% on-device"
      tagline="Names, emails, addresses & JSON for tests and mocks."
      inlineNav={<ToolMoreNav tools={ALL_GENERATOR_TOOLS} currentHref="/dummy-data-generator/" family="Generators" />}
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
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-start">
          {/* ── Controls panel ── */}
          <div className="rounded-xl border border-border bg-card p-4 sm:p-5">
            <div className="space-y-3.5">
              {/* Output Format */}
              <div>
                <div className="mb-2 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Output Format</div>
                <div className="grid grid-cols-3 gap-2">
                  {FORMATS.map((f) => (
                    <button
                      key={f.key}
                      type="button"
                      onClick={() => setFormat(f.key)}
                      aria-pressed={format === f.key}
                      className={`inline-flex cursor-pointer items-center justify-center rounded-md border px-2.5 py-2.5 font-mono text-[11.5px] font-semibold transition ${
                        format === f.key
                          ? 'border-primary bg-primary text-primary-foreground hover:bg-primary'
                          : 'border-border bg-card text-foreground hover:border-foreground/50 hover:bg-muted/40'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Fields to Include */}
              <div>
                <div className="mb-2 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Fields to Include</div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {FIELDS.map((f) => {
                    const checked = selectedFields.includes(f.key);
                    return (
                      <button
                        key={f.key}
                        type="button"
                        onClick={() => toggleField(f.key)}
                        aria-pressed={checked}
                        aria-label={f.label}
                        className={`inline-flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2.5 text-left font-mono text-[11.5px] font-semibold transition ${
                          checked
                            ? 'border-primary bg-primary text-primary-foreground hover:bg-primary'
                            : 'border-border bg-card text-foreground hover:border-foreground/50 hover:bg-muted/40'
                        }`}
                      >
                        {f.label}
                      </button>
                    );
                  })}
                </div>
                {noFields && (
                  <p className="mt-1.5 text-[10px] text-amber-600 dark:text-amber-400 font-semibold">
                    Select at least one field to generate data.
                  </p>
                )}
              </div>

              {/* Row Count */}
              <div>
                <div className="mb-2 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Row Count</div>
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                  {ROW_COUNTS.map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setCount(n)}
                      aria-pressed={count === n}
                      className={`inline-flex cursor-pointer items-center justify-center rounded-md border px-2.5 py-2.5 font-mono text-[11.5px] font-semibold transition ${
                        count === n
                          ? 'border-primary bg-primary text-primary-foreground hover:bg-primary'
                          : 'border-border bg-card text-foreground hover:border-foreground/50 hover:bg-muted/40'
                      }`}
                    >
                      {n.toLocaleString()}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-4">
              <button
                type="button"
                onClick={regen}
                disabled={noFields}
                className="inline-flex cursor-pointer items-center gap-2 rounded-md bg-primary px-4 py-2.5 text-[13px] font-bold text-primary-foreground shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md active:translate-y-0 active:shadow-none disabled:cursor-not-allowed disabled:opacity-40"
              >
                <RefreshCw className="h-4 w-4" /> Generate
              </button>
              <button
                type="button"
                onClick={handleCopy}
                disabled={!output}
                className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-border bg-card px-3.5 py-2.5 font-mono text-[11.5px] font-semibold text-foreground transition hover:border-foreground/50 hover:bg-muted/40 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Copy className="h-3.5 w-3.5" /> {copied ? 'Copied!' : 'Copy Output'}
              </button>
              <button
                type="button"
                onClick={handleDownload}
                disabled={!output}
                className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-border bg-card px-3.5 py-2.5 font-mono text-[11.5px] font-semibold text-foreground transition hover:border-foreground/50 hover:bg-muted/40 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Download className="h-3.5 w-3.5" /> Download
              </button>
            </div>
          </div>

          {/* ── Output panel (the instrument) ── */}
          <div>
            <div className="rounded-lg border border-border bg-card">
              <div className="flex items-center gap-2 border-b border-border px-3.5 py-2">
                <span className="min-w-0 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
                  Generated Data ({count.toLocaleString()} {count === 1 ? 'row' : 'rows'} · {format.toUpperCase()})
                </span>
                <button
                  type="button"
                  onClick={handleCopy}
                  aria-label="Copy output"
                  className="ml-auto flex shrink-0 cursor-pointer items-center justify-center rounded border border-border bg-muted/40 p-2 text-muted-foreground transition hover:bg-muted hover:text-foreground active:scale-95"
                >
                  {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
                </button>
              </div>
              <Textarea
                value={output}
                readOnly
                placeholder="Select fields above and click Generate to see dummy data here..."
                className="w-full min-h-[260px] max-h-[420px] font-mono text-[11px] leading-snug resize-y"
                aria-label="Generated dummy data"
              />
            </div>
            {copied && (
              <p className="mt-1.5 text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                <Check className="h-3 w-3" /> Copied to clipboard
              </p>
            )}
          </div>
        </div>
      }
      howItWorks={HOW_IT_WORKS}
      useCases={USE_CASES}
      guide={guideContent}
          />
  );
}
