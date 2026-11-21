'use client';

import { pdfSizeRejection } from '@/lib/pdf-size-guard';
import { useState, useCallback, useRef, useEffect } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { ToolDemoImage } from '@/components/shared/ToolDemoImage';
import { PdfToolWorkspace, PdfAddButton } from '@/components/shared/PdfToolWorkspace';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import PdfToolNavRail from '@/components/shared/PdfToolNavRail';
import RelatedPdfTools from '@/components/shared/RelatedPdfTools';
import PdfToolHero from '@/components/shared/PdfToolHero';
import PdfUploadDropzone from '@/components/shared/PdfUploadDropzone';
import {
  EyeOff,
  Download,
  Settings2,
  Shield,
  ArrowRight,
  ArrowLeft,
  MousePointerClick,
  FileDown,
  Search,
  Smartphone,
  Briefcase,
  Lock,
  Eraser,
  Mail,
  X,
  Type,
  CheckCircle2,
  RotateCw,
} from '@/components/shared/sprite-icons';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Marketing data ──────────────────────────────────────────────────────────
// MARKETING_STATS removed per user request — all 4 stat entries
// ("Find Any Word", "100% Browser-Based", "No Sign-up Needed",
// "Black Out Fast") were removed across Tasks 31 + 34. The STATS BAR
// section that rendered them was also removed below to avoid an empty bar.

const FEATURE_CARDS = [
  { icon: Search, title: 'Find Every Match', desc: 'Type a word or phrase. The tool searches every page of the PDF and finds every match for your keyword. See the count before you redact.', color: 'from-primary-gradient-from to-primary-gradient-to' },
  { icon: EyeOff, title: 'Truly Removes Text', desc: 'Click Find & Redact. Every page with a redaction is flattened — the text under the black box is physically removed from the file and cannot be copied or extracted. Title/Subject metadata that names the keyword is wiped too.', color: 'from-primary to-primary' },
  { icon: Shield, title: '100% Private', desc: 'Your PDF never leaves your device. pdf.js finds the text, pdf-lib draws the boxes — all inside your browser. No uploads, no tracking, no copies.', color: 'from-amber-600 to-amber-500' },
  { icon: Settings2, title: 'Match Options', desc: 'Turn on case-sensitive to match exact case. Turn on whole-word to match only full words. Combine both for precise redaction.', color: 'from-teal-600 to-teal-500' },
];

const USE_CASES = [
  { icon: Lock, name: 'Hide Personal Data', desc: 'Black out names, phone numbers, email addresses, or social security numbers before you share a contract or a form.' },
  { icon: Briefcase, name: 'Share Sensitive Reports', desc: 'Cover pricing, salary, or vendor details in a business report before you send it to a partner or client.' },
  { icon: Mail, name: 'Redact Invoices', desc: 'Hide customer names or account numbers on an invoice before you forward it. Keep the rest of the page intact.' },
  { icon: EyeOff, name: 'Censor Drafts', desc: 'Cover unfinished sections of a slide deck or contract so reviewers cannot see them, but the page layout stays the same.' },
  { icon: Eraser, name: 'Quick Black-out', desc: 'Need to cover a name, date, or address in a hurry? Upload the PDF, type the word, click one button, download.' },
  { icon: Smartphone, name: 'On the Go', desc: 'Works on any phone, tablet, or laptop. Redact a PDF right from your browser — no install, no app, no signup.' },
];

const HOW_IT_WORKS = [
  { icon: MousePointerClick, title: '1. Upload Your PDF', desc: 'Click to pick a PDF, drag and drop, or paste from your clipboard. Any PDF file works. Your file never leaves your device.' },
  { icon: Type, title: '2. Type a Keyword', desc: 'Type the word or phrase you want to redact. Pick case-sensitive or whole-word mode. The tool searches every page for matches.' },
  { icon: FileDown, title: '3. Find & Redact, then Download', desc: 'Click Find & Redact. See how many matches were found. The tool burns black boxes into every affected page and removes the text underneath. Click Download to save.' },
];

const FAQ_ITEMS = [
  { q: 'Is the PDF redaction tool free?', a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Redact one PDF or a hundred — same free price forever.' },
  { q: 'How does the PDF redaction tool work?', a: 'The tool works in two passes inside your browser. First, pdf.js reads the text of every page and finds every match for your keyword (with its exact position and size). Second, every page that contains a redaction is flattened: the page is rendered to a high-resolution image with the black boxes burned in, and the original page — including its text layer — is replaced by that image. Pages without redactions stay untouched. Nothing is sent to a server.' },
  { q: 'Is my PDF uploaded to a server?', a: 'No. Your PDF never leaves your device. All text search and redaction happens inside your browser using pdf.js and pdf-lib. There is no upload, no server copy of your file saved anywhere. 100% private.' },
  { q: 'Does this tool really remove the text from the PDF?', a: 'Yes. This is true redaction, not a cover-up. Every page that contains a redaction is flattened: it is re-rendered as a high-resolution image with the black box burned in, and the original text objects of that page are deleted. The redacted text no longer exists anywhere in the file — it cannot be selected, copied, or extracted with Ctrl+A or any PDF tool. The file\u2019s metadata is scrubbed as well: if the Title, Author, Subject, Keywords, or XMP info names your keyword, those fields are wiped so nothing leaks through the properties panel. Pages without any redaction keep their original text layer.' },
  { q: 'Can I redact a scanned PDF?', a: 'No. Scanned PDFs are images, not text. This tool searches the text layer inside a real PDF. If the PDF is just photos of pages, there is no text layer to search and no matches will be found. Run an OCR tool first to add a text layer, then use this redaction tool.' },
  { q: 'What is the difference between case-sensitive and whole-word modes?', a: 'By default the tool is case-insensitive (so "john" finds "John" and "JOHN"). Turn on case-sensitive to match only the exact case you typed. Turn on whole-word to match only the full word (so "john" matches "John" but not "Johnson"). Both options can be combined.' },
  { q: 'Will the redaction boxes line up exactly with the text?', a: 'Usually yes. The tool reads the exact position and size of each text item from the PDF and draws a black rectangle that covers it. In rare cases (custom fonts, unusual text spacing) the box may be slightly too small or too large. The tool adds a small padding to make sure the text is fully covered. You can preview the result by opening the downloaded PDF.' },
  { q: 'How do I draw a redaction box by hand?', a: 'Drag anywhere on the page preview — the black box you draw is added to the page you are viewing. Use the Previous / Next page buttons to move through the document and draw boxes on any page. Prefer exact numbers? Use the "Add redaction box" fields instead: X/Y start from the bottom-left of the page, in points (1 pt = 1/72 inch).' },
  { q: 'Will redacted pages look the same?', a: 'Yes, visually identical at reading zoom. Pages with redactions are flattened to images at about 144 DPI, which keeps text crisp for reading and printing. The trade-off of true redaction: on flattened pages the remaining text is no longer selectable, and file size may grow. Pages without redactions are kept exactly as they were.' },
  { q: 'Can I redact a password-protected PDF?', a: 'No. The tool cannot open or read password-protected PDFs. Remove the password in your PDF reader first, save a copy without a password, and then redact that copy here.' },
];

// ─── Helpers ─────────────────────────────────────────────────────────────────
function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

interface TextItemLike {
  str: string;
  transform: number[];
  width: number;
  height: number;
  hasEOL?: boolean;
}

interface RedactionRect {
  pageIndex: number;
  x: number;
  y: number;
  width: number;
  height: number;
}

// ─── Find all keyword matches in a flat text, return [start, end) offsets ───
function findKeywordMatches(flatStr: string, keyword: string, opts: { caseSensitive: boolean; wholeWord: boolean }): Array<{ start: number; end: number }> {
  const matches: Array<{ start: number; end: number }> = [];
  if (!keyword) return matches;
  const hay = opts.caseSensitive ? flatStr : flatStr.toLowerCase();
  const needle = opts.caseSensitive ? keyword : keyword.toLowerCase();
  let i = 0;
  while (i <= hay.length) {
    const idx = hay.indexOf(needle, i);
    if (idx === -1) break;
    // Whole-word check: char before and char after must not be a word char
    if (opts.wholeWord) {
      const before = idx > 0 ? hay[idx - 1] : ' ';
      const after = idx + needle.length < hay.length ? hay[idx + needle.length] : ' ';
      const isWordChar = (ch: string) => /\w/.test(ch);
      if (isWordChar(before) || isWordChar(after)) {
        i = idx + needle.length;
        continue;
      }
    }
    matches.push({ start: idx, end: idx + needle.length });
    i = idx + needle.length;
  }
  return matches;
}

// ─── PDFCraft-style pattern engine (Acrobat's Search & Redact patterns) ──────
// Ports the scanners from PDFCraft crates/redact/src/patterns.rs: phone, email,
// credit card (Luhn), US SSN, dates, IBAN (mod 97). Also the checksum validators
// PDFCraft crates/redact/src/user_regex.rs offers for custom regex matches.

interface MatchRange {
  start: number;
  end: number;
}

const REDACT_PATTERN_LIST: { id: string; label: string }[] = [
  { id: 'phone', label: 'Phone numbers' },
  { id: 'email', label: 'Email addresses' },
  { id: 'credit-card', label: 'Credit cards' },
  { id: 'ssn', label: 'Social Security numbers' },
  { id: 'date', label: 'Dates' },
  { id: 'iban', label: 'IBAN numbers' },
];

// Redaction code sets (PDFCraft crates/redact/src/codes.rs): codes joined with
// ", " become the overlay text shown on the box.
const REDACT_CODE_SETS: Record<string, { name: string; codes: string[] }> = {
  foia: {
    name: 'U.S. FOIA',
    codes: ['(b)(1)(A)', '(b)(1)(B)', '(b)(2)', '(b)(3)(A)', '(b)(3)(B)', '(b)(4)', '(b)(5)', '(b)(6)', '(b)(7)(A)', '(b)(7)(B)', '(b)(7)(C)', '(b)(7)(D)', '(b)(7)(E)', '(b)(7)(F)', '(b)(8)', '(b)(9)'],
  },
  'privacy-act': {
    name: 'U.S. Privacy Act',
    codes: ['(d)(5)', '(j)(1)', '(j)(2)', '(k)(1)', '(k)(2)', '(k)(3)', '(k)(4)', '(k)(5)', '(k)(6)', '(k)(7)'],
  },
};

// Exact IBAN length per country code (SWIFT registry), from PDFCraft patterns.rs.
const IBAN_LENGTHS: Record<string, number> = {
  AD: 24, AE: 23, AL: 28, AT: 20, AZ: 28, BA: 20, BE: 16, BG: 22, BH: 22, BI: 27, BR: 29, BY: 28, CH: 21, CR: 22, CY: 28, CZ: 24, DE: 22, DJ: 27, DK: 18, DO: 28, EE: 20, EG: 29, ES: 24, FI: 18, FK: 18, FO: 18, FR: 27, GB: 22, GE: 22, GI: 23, GL: 18, GR: 27, GT: 28, HN: 28, HR: 21, HU: 28, IE: 22, IL: 23, IQ: 23, IS: 26, IT: 27, JO: 30, KW: 30, KZ: 20, LB: 28, LC: 32, LI: 21, LT: 20, LU: 20, LV: 21, LY: 25, MC: 27, MD: 24, ME: 22, MK: 19, MN: 20, MR: 27, MT: 31, MU: 30, NI: 28, NL: 18, NO: 15, OM: 23, PK: 24, PL: 28, PS: 29, PT: 25, QA: 29, RO: 24, RS: 22, RU: 33, SA: 24, SC: 31, SD: 18, SE: 24, SI: 19, SK: 24, SM: 27, SO: 23, ST: 25, SV: 28, TL: 23, TN: 24, TR: 26, UA: 29, VA: 22, VG: 24, XK: 20, YE: 30,
};

const isDigitCh = (ch: string | undefined): boolean => ch !== undefined && ch >= '0' && ch <= '9';
const isWordCh = (ch: string | undefined): boolean => ch !== undefined && /[\p{L}\p{N}]/u.test(ch);
const isAlnumAscii = (ch: string | undefined): boolean => ch !== undefined && /[A-Za-z0-9]/.test(ch);

// Turkish dotted/dotless i folds to i (PDFCraft patterns.rs fold), so "MAYIS", "Mayıs"
// and "EKİM" match their month names in any case.
function foldChar(ch: string | undefined): string {
  if (ch === undefined) return '\u0000';
  if (ch === 'I' || ch === '\u0130' || ch === '\u0131') return 'i';
  return ch.toLowerCase().charAt(0);
}

// Luhn (ISO/IEC 7812): digits only, spaces and hyphens ignored (user_regex.rs).
function luhnOk(s: string): boolean {
  let sum = 0;
  let digits = 0;
  let double = false;
  for (let i = s.length - 1; i >= 0; i--) {
    const c = s.charAt(i);
    if (c === ' ' || c === '-') continue;
    if (!isDigitCh(c)) return false;
    let d = c.charCodeAt(0) - 48;
    if (double) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
    digits += 1;
    double = !double;
  }
  return digits >= 2 && sum % 10 === 0;
}

// Mod 97 (ISO 7064): letters count as two digits A = 10 ... Z = 35 (user_regex.rs).
function mod97Ok(s: string): boolean {
  let rem = 0;
  let n = 0;
  for (const c of s) {
    if (c === ' ' || c === '-') continue;
    if (!isAlnumAscii(c)) return false;
    const v = parseInt(c, 36);
    if (Number.isNaN(v)) return false;
    rem = v >= 10 ? (rem * 100 + v) % 97 : (rem * 10 + v) % 97;
    n += 1;
  }
  return n >= 2 && rem === 1;
}

function checksumValid(kind: string, s: string): boolean {
  if (kind === 'luhn') return luhnOk(s);
  if (kind === 'mod97') return mod97Ok(s);
  if (kind === 'iban') {
    const kept = s.replace(/[ -]/g, '');
    const head = kept.slice(0, 4);
    const tail = kept.slice(4);
    return mod97Ok(tail + head);
  }
  return true;
}

// Month names for the date pattern: English plus Turkish, German, French and Italian
// (PDFCraft patterns.rs MONTHS / MONTH_ABBREVIATIONS).
const MONTHS: string[][] = [
  ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'],
  ['ocak', '\u015fubat', 'mart', 'nisan', 'may\u0131s', 'haziran', 'temmuz', 'a\u011fustos', 'eyl\u00fcl', 'ekim', 'kas\u0131m', 'aral\u0131k'],
  ['januar', 'februar', 'm\u00e4rz', 'april', 'mai', 'juni', 'juli', 'august', 'september', 'oktober', 'november', 'dezember'],
  ['janvier', 'f\u00e9vrier', 'mars', 'avril', 'mai', 'juin', 'juillet', 'ao\u00fbt', 'septembre', 'octobre', 'novembre', 'd\u00e9cembre'],
  ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'],
];
const MONTH_ABBREVIATIONS: string[][] = [
  ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'],
  ['oca', '\u015fub', 'mar', 'nis', 'may', 'haz', 'tem', 'a\u011fu', 'eyl', 'eki', 'kas', 'ara'],
];

function wordAt(text: string, i: number, name: string): number | null {
  let n = 0;
  for (const ch of name) {
    if (foldChar(text.charAt(i + n)) !== foldChar(ch)) return null;
    n += 1;
  }
  const next = text.charAt(i + n);
  if (next !== '' && /[\p{L}]/u.test(next)) return null;
  return n;
}

function monthAt(text: string, i: number): number | null {
  if (i > 0 && isWordCh(text.charAt(i - 1))) return null;
  let best: number | null = null;
  for (const row of MONTHS) {
    for (const m of row) {
      const n = wordAt(text, i, m);
      if (n !== null && (best === null || n > best)) best = n;
    }
  }
  if (best !== null) return best;
  for (const row of MONTH_ABBREVIATIONS) {
    for (const m of row) {
      const n = wordAt(text, i, m);
      if (n !== null) return text.charAt(i + n) === '.' ? n + 1 : n;
    }
  }
  return null;
}

function numberAt(text: string, i: number, min: number, max: number): number | null {
  let n = 0;
  while (n < max + 1 && isDigitCh(text.charAt(i + n))) n += 1;
  return n >= min && n <= max ? n : null;
}

function countSpaces(text: string, i: number): number {
  let n = 0;
  while (text.charAt(i + n) === ' ') n += 1;
  return n;
}

// Dates: m/d/yy(yy), m-d-yyyy, d.m.yyyy, yyyy-mm-dd, "5 January 2024", "Jan. 5, 2024"
// (PDFCraft patterns.rs date). All separators must be the same character.
function scanDates(text: string): MatchRange[] {
  const out: MatchRange[] = [];
  for (let i = 0; i < text.length; i++) {
    if (i > 0 && isWordCh(text.charAt(i - 1))) continue;
    const a = numberAt(text, i, 1, 4);
    if (a !== null) {
      const sep = text.charAt(i + a);
      if ((sep === '-' || sep === '.' || sep === '/') && a <= 4) {
        const b = numberAt(text, i + a + 1, 1, 2);
        if (b !== null && text.charAt(i + a + 1 + b) === sep) {
          const cmin = a === 4 ? 1 : 2;
          const cmax = a === 4 ? 2 : 4;
          const c = numberAt(text, i + a + b + 2, cmin, cmax);
          if (c !== null && (a <= 2 || a === 4) && !isDigitCh(text.charAt(i + a + b + 2 + c))) {
            out.push({ start: i, end: i + a + b + c + 2 });
            continue;
          }
        }
      }
      // "5 January 2024" / "5. Oktober 2024"
      if (a <= 2) {
        const day = i + a + (text.charAt(i + a) === '.' ? 1 : 0);
        const sp = countSpaces(text, day);
        if (sp > 0) {
          const k = day + sp;
          const mn = monthAt(text, k);
          if (mn !== null) {
            const k2 = k + mn + countSpaces(text, k + mn);
            const y = numberAt(text, k2, 4, 4);
            if (y !== null) {
              out.push({ start: i, end: k2 + y });
              continue;
            }
          }
        }
      }
      continue;
    }
    // "January 5, 2024" / "Jan. 5 2024"
    const mn = monthAt(text, i);
    if (mn === null) continue;
    const k = i + mn + countSpaces(text, i + mn);
    const d = numberAt(text, k, 1, 2);
    if (d === null) continue;
    let k2 = k + d;
    if (text.charAt(k2) === ',') k2 += 1;
    k2 += countSpaces(text, k2);
    const y = numberAt(text, k2, 4, 4);
    if (y !== null) out.push({ start: i, end: k2 + y });
  }
  return out;
}

// US SSN: 3-2-4 digit groups with - or space, area not 000/666/9xx (patterns.rs ssn).
function scanSsn(text: string): MatchRange[] {
  const out: MatchRange[] = [];
  const re = /[0-9]{3}[- ][0-9]{2}[- ][0-9]{4}/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    const i = m.index;
    if (i > 0 && isDigitCh(text.charAt(i - 1))) continue;
    if (isDigitCh(text.charAt(i + 11))) continue;
    const area = text.slice(i, i + 3);
    if (area === '000' || area === '666' || area.charAt(0) === '9') continue;
    out.push({ start: i, end: i + 11 });
  }
  return out;
}

// Email addresses (patterns.rs email): local part may start with punctuation but the
// run needs a letter or digit; the domain needs a dot and an alphabetic TLD of 2+.
function scanEmails(text: string): MatchRange[] {
  const out: MatchRange[] = [];
  const isLocal = (ch: string): boolean => /[\p{L}\p{N}._%+-]/u.test(ch);
  for (let i = 0; i < text.length; i++) {
    if (!isLocal(text.charAt(i))) continue;
    if (i > 0 && isLocal(text.charAt(i - 1))) continue;
    let j = i;
    while (j < text.length && isLocal(text.charAt(j))) j += 1;
    if (text.charAt(j) !== '@') continue;
    if (!/[\p{L}\p{N}]/u.test(text.slice(i, j))) continue;
    let k = j + 1;
    while (k < text.length) {
      const c = text.charAt(k);
      if (/[\p{L}\p{N}-]/u.test(c) || (c === '.' && k + 1 < text.length && /[\p{L}\p{N}]/u.test(text.charAt(k + 1)))) k += 1;
      else break;
    }
    const domain = text.slice(j + 1, k);
    const tld = domain.split('.').pop() ?? '';
    if (!domain.includes('.')) continue;
    if (tld.length < 2 || !/^[\p{L}]+$/u.test(tld)) continue;
    out.push({ start: i, end: k });
    i = k - 1;
  }
  return out;
}

// Credit cards: digit groups joined by single spaces or dashes, 13-19 digits, Luhn
// valid; the longest run is tried first, then each shorter run at a group boundary
// (patterns.rs credit_card).
function scanCreditCards(text: string): MatchRange[] {
  const out: MatchRange[] = [];
  for (let i = 0; i < text.length; i++) {
    if (!isDigitCh(text.charAt(i))) continue;
    if (i > 0 && isDigitCh(text.charAt(i - 1))) continue;
    const groupLens: number[] = [];
    let j = i;
    let cur = 0;
    while (j < text.length && j - i < 29) {
      const c = text.charAt(j);
      if (isDigitCh(c)) {
        cur += 1;
        j += 1;
      } else if ((c === ' ' || c === '-') && cur > 0 && isDigitCh(text.charAt(j + 1))) {
        groupLens.push(cur);
        cur = 0;
        j += 1;
      } else break;
    }
    groupLens.push(cur);
    let matchedLen = 0;
    let total = groupLens.reduce((a, b) => a + b, 0) + (groupLens.length - 1);
    for (let g = groupLens.length; g >= 1; g--) {
      if (g < groupLens.length) total -= groupLens[g] + 1;
      const digits = text.slice(i, i + total).replace(/[ -]/g, '');
      if (digits.length >= 13 && digits.length <= 19 && luhnOk(digits)) {
        matchedLen = total;
        break;
      }
    }
    if (matchedLen > 0) {
      out.push({ start: i, end: i + matchedLen });
      i += matchedLen - 1;
    }
  }
  return out;
}

// Phone numbers (patterns.rs phone): a whole run of digit groups separated by
// space, dash, dot, parens or slash. With a leading +, 8-15 digits. Otherwise a
// 10-11 digit North American number, or a national number with a trunk 0
// (7-15 digits, first group 2+ digits) that is not a date. Plain digit runs
// without separators never match.
function scanPhones(text: string, dates: MatchRange[]): MatchRange[] {
  const out: MatchRange[] = [];
  const RUN_SEPS = [' ', '-', '.', '(', ')', '/'];
  const BOUND_SEPS = [' ', '-', '.', '(', ')'];
  for (let i = 0; i < text.length; i++) {
    const c = text.charAt(i);
    const startOk = (c === '+' && isDigitCh(text.charAt(i + 1))) || (c === '(' && isDigitCh(text.charAt(i + 1))) || isDigitCh(c);
    if (!startOk) continue;
    if (i > 0 && (isWordCh(text.charAt(i - 1)) || text.charAt(i - 1) === '+')) continue;
    // The tail of a longer digit run is not a phone number (patterns.rs run_continues).
    let b = i - 1;
    while (b >= 0 && BOUND_SEPS.indexOf(text.charAt(b)) !== -1) b -= 1;
    if (b >= 0 && isDigitCh(text.charAt(b))) continue;
    const first = c === '+' ? i + 1 : i;
    let j = first;
    let digits = 0;
    let seps = 0;
    let slash = false;
    let slashes = 0;
    let firstGroupLen = 0;
    let curGroup = 0;
    let trunkZero = false;
    // Collect the digit-group run like patterns.rs digit_run: separators need a digit
    // (or an opening paren) after them; a slash only joins two digits; parens always
    // belong to the run; it never ends on a separator.
    while (j < text.length && j - first < 28) {
      const ch = text.charAt(j);
      if (isDigitCh(ch)) {
        if (digits === 0) trunkZero = ch === '0';
        curGroup += 1;
        digits += 1;
        j += 1;
      } else if ((ch === '(' || ch === ')') || (RUN_SEPS.indexOf(ch) !== -1 && (isDigitCh(text.charAt(j + 1)) || text.charAt(j + 1) === '(') && (ch !== '/' || (isDigitCh(text.charAt(j - 1)) && isDigitCh(text.charAt(j + 1)))))) {
        if (firstGroupLen === 0) firstGroupLen = curGroup;
        seps += 1;
        if (ch === '/') {
          slash = true;
          slashes += 1;
        }
        j += 1;
      } else break;
    }
    while (j > first && !isDigitCh(text.charAt(j - 1))) {
      j -= 1;
      seps -= 1;
    }
    if (firstGroupLen === 0) firstGroupLen = curGroup;
    if (digits === 0 || seps === 0) continue;
    if (isDigitCh(text.charAt(j))) continue;
    if (text.charAt(j) !== '' && BOUND_SEPS.indexOf(text.charAt(j)) !== -1 && isDigitCh(text.charAt(j + 1))) continue;
    if (slashes > 1) continue;
    let ok = false;
    if (c === '+') {
      // E.164: a + country code and up to 15 digits in all.
      ok = digits >= 8 && digits <= 15 && !slash;
    } else {
      // North American 10-11 digits without a slash, or a national number with a
      // trunk 0 (7-15 digits, first group 2+ digits) that is not a date.
      const nanp = (digits === 10 || digits === 11) && !slash;
      const trunk = trunkZero && digits >= 7 && digits <= 15 && firstGroupLen >= 2;
      ok = nanp || (trunk && !dates.some((d) => i >= d.start && i < d.end));
    }
    if (!ok) continue;
    out.push({ start: i, end: j });
    i = j - 1;
  }
  return out;
}

// IBAN (ISO 13616): registry country code, 2 check digits, the country's exact
// length, compact or in printed groups of four; valid iff 1 mod 97 after moving
// the first four characters to the end (patterns.rs iban / iban_check).
function scanIbans(text: string): MatchRange[] {
  const out: MatchRange[] = [];
  for (let i = 0; i < text.length - 3; i++) {
    if (!isAlnumAscii(text.charAt(i)) || !/[A-Za-z]/.test(text.charAt(i))) continue;
    if (!/[A-Za-z]/.test(text.charAt(i + 1))) continue;
    if (!isDigitCh(text.charAt(i + 2)) || !isDigitCh(text.charAt(i + 3))) continue;
    if (i > 0 && /[\p{L}\p{N}]/u.test(text.charAt(i - 1))) continue;
    const country = text.slice(i, i + 2).toUpperCase();
    const len = IBAN_LENGTHS[country];
    if (!len) continue;
    let j = i;
    let count = 0;
    let afterSpace = false;
    let built = '';
    while (count < len && j < text.length) {
      const c = text.charAt(j);
      if (isAlnumAscii(c)) {
        built += c;
        count += 1;
        afterSpace = false;
        j += 1;
      } else if (c === ' ' && count % 4 === 0 && !afterSpace) {
        afterSpace = true;
        j += 1;
      } else break;
    }
    if (count < len) continue;
    if (j < text.length && /[\p{L}\p{N}]/u.test(text.charAt(j))) continue;
    if (checksumValid('iban', built.toUpperCase())) out.push({ start: i, end: j });
  }
  return out;
}

function scanPattern(id: string, text: string, dates: MatchRange[]): MatchRange[] {
  switch (id) {
    case 'phone':
      return scanPhones(text, dates);
    case 'email':
      return scanEmails(text);
    case 'credit-card':
      return scanCreditCards(text);
    case 'ssn':
      return scanSsn(text);
    case 'date':
      return dates;
    case 'iban':
      return scanIbans(text);
    default:
      return [];
  }
}

// Compile a caller regex the way PDFCraft user_regex.rs does: at most 1024
// characters, empty matches refused, optional (?i) at the front ignores case.
function compileRedactRegex(source: string): { re: RegExp | null; error: string | null } {
  let src = source;
  let flags = 'g';
  if (src.startsWith('(?i)')) {
    src = src.slice(4);
    flags = 'gi';
  }
  if (src.length > 1024) return { re: null, error: 'The regular expression is too long \u2014 1024 characters max.' };
  try {
    const re = new RegExp(src, flags);
    for (const probe of ['', ' ', 'a', '1', 'a a', 'aa 11']) {
      re.lastIndex = 0;
      const m = re.exec(probe);
      if (m && m[0].length === 0) return { re: null, error: 'That regular expression matches empty text, so it would mark nothing useful. Require at least one character.' };
    }
    return { re, error: null };
  } catch {
    return { re: null, error: 'That regular expression is not valid. Check it and try again.' };
  }
}

// Parse "1-3, 5" into a sorted, de-duplicated page list (null = all pages).
function parseRedactPages(input: string, max: number): number[] | null {
  const s = input.trim();
  if (!s || max <= 0) return null;
  const out = new Set<number>();
  for (const part of s.split(',')) {
    const p = part.trim();
    if (!p) continue;
    const m = p.match(/^(\d+)(?:\s*-\s*(\d+))?$/);
    if (!m) continue;
    const a = parseInt(m[1], 10);
    const b = m[2] ? parseInt(m[2], 10) : a;
    const lo = Math.min(a, b);
    const hi = Math.max(a, b);
    for (let n = lo; n <= hi; n += 1) {
      if (n >= 1 && n <= max) out.add(n);
    }
  }
  return out.size > 0 ? Array.from(out).sort((x, y) => x - y) : null;
}

function isLightHex(hex: string): boolean {
  const m = /^#([0-9A-Fa-f]{6})$/.exec(hex);
  if (!m) return false;
  const n = parseInt(m[1], 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.6;
}

// ─── Component ───────────────────────────────────────────────────────────────
export default function PdfRedactClient() {
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [numPages, setNumPages] = useState<number | null>(null);
  const [keyword, setKeyword] = useState<string>('');
  const [caseSensitive, setCaseSensitive] = useState<boolean>(false);
  const [wholeWord, setWholeWord] = useState<boolean>(false);
  // PDFCraft-style extra finders: word list, Search & Redact patterns, custom regex
  // with a checksum validator, page range, whole-page marks, and box appearance
  // (overlay text / redaction code set / fill colour).
  const [wordsList, setWordsList] = useState<string>('');
  const [patternSel, setPatternSel] = useState<Record<string, boolean>>({});
  const [regexText, setRegexText] = useState<string>('');
  const [regexValidate, setRegexValidate] = useState<'none' | 'luhn' | 'mod97' | 'iban'>('none');
  const [pagesMode, setPagesMode] = useState<'all' | 'custom'>('all');
  const [pages, setPages] = useState<string>('');
  const [wholePages, setWholePages] = useState<boolean>(false);
  const [overlayText, setOverlayText] = useState<string>('');
  const [codeSet, setCodeSet] = useState<'none' | 'foia' | 'privacy-act'>('none');
  const [pickedCodes, setPickedCodes] = useState<string[]>([]);
  const [fillHex, setFillHex] = useState<string>('#000000');
  // Manual rectangles (page, x, y, w, h) added by the user via inputs.
  // These are drawn in addition to any keyword-matched rectangles at processing time.
  const [manualRects, setManualRects] = useState<RedactionRect[]>([]);
  const [newRect, setNewRect] = useState<{ page: string; x: string; y: string; w: string; h: string }>({ page: '1', x: '72', y: '72', w: '120', h: '20' });
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [isReading, setIsReading] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [progressLabel, setProgressLabel] = useState<string>('');
  const [redactionCount, setRedactionCount] = useState<number>(0);
  const [pagesWithMatches, setPagesWithMatches] = useState<number>(0);
  const [resultBlobUrl, setResultBlobUrl] = useState<string | null>(null);
  const [resultSize, setResultSize] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState<boolean>(false);
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false); // mobile-only settings drawer (same pattern as Merge PDF)
  // Visual drag-to-draw (PDFCraft/Acrobat parity): the preview renders the page
  // you pick, and dragging on it adds a redaction box to that page.
  const [previewPageNum, setPreviewPageNum] = useState<number>(1);
  const [dragRect, setDragRect] = useState<{ x: number; y: number; width: number; height: number } | null>(null); // PDF points
  const isDrawingRef = useRef<boolean>(false);
  const drawStartRef = useRef<{ x: number; y: number } | null>(null); // PDF points
  const previewScaleRef = useRef<number>(1);
  const previewBaseWRef = useRef<number>(1); // page width in points (scale 1)
  const previewBaseHRef = useRef<number>(1); // page height in points (scale 1)
  // Instant drawer response: flip the drawer DOM synchronously in the tap frame.
  // React's async commit (measured ~40ms desktop dev; 100-300ms on phones) must
  // never delay the first animation frame. State stays the source of truth — the
  // re-render that follows writes the exact same values, so DOM and state agree.
  const drawerWsRef = useRef<HTMLDivElement | null>(null);
  const backdropRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const openSettingsNow = () => {
    if (drawerWsRef.current) drawerWsRef.current.classList.add('drawer-open');
    if (backdropRef.current) backdropRef.current.style.display = 'block';
    if (closeBtnRef.current) closeBtnRef.current.style.display = 'inline-flex';
    setSettingsOpen(true);
  };
  const closeSettingsNow = () => {
    if (drawerWsRef.current) drawerWsRef.current.classList.remove('drawer-open');
    if (backdropRef.current) backdropRef.current.style.display = 'none';
    if (closeBtnRef.current) closeBtnRef.current.style.display = 'none';
    setSettingsOpen(false);
  };
  const fileInputRef = useRef<HTMLInputElement>(null);
  const resultBlobUrlRef = useRef<string | null>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Auto-close the mobile settings drawer whenever the workspace leaves the files state
  useEffect(() => {
    if (!pdfFile || resultBlobUrl) setSettingsOpen(false);
  }, [pdfFile, resultBlobUrl]);

  useEffect(() => { resultBlobUrlRef.current = resultBlobUrl; }, [resultBlobUrl]);
  useEffect(() => {
    return () => {
      if (resultBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(resultBlobUrlRef.current);
    };
  }, []);

  // ─── Render the SELECTED page of uploaded PDF to canvas (real preview) ───
  useEffect(() => {
    let cancelled = false;
    async function renderPreview() {
      if (!pdfFile) return;
      try {
        const pdfjs = await import('pdfjs-dist');
        // @ts-expect-error – worker URL is fine at runtime
        pdfjs.GlobalWorkerOptions.workerSrc = '/pdf-worker.min.mjs';
        const canvas = previewCanvasRef.current;
        if (!canvas) return;
        const buf = await pdfFile.arrayBuffer();
        const doc = await pdfjs.getDocument({ data: buf }).promise;
        if (cancelled) return;
        const page = await doc.getPage(Math.min(Math.max(1, previewPageNum), doc.numPages));
        const ctx = canvas.getContext('2d');
        if (!ctx || cancelled) return;
        const targetWidth = 220;
        const viewportBase = page.getViewport({ scale: 1 });
        const scale = targetWidth / viewportBase.width;
        const viewport = page.getViewport({ scale });
        previewScaleRef.current = scale;
        previewBaseWRef.current = viewportBase.width;
        previewBaseHRef.current = viewportBase.height;
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        canvas.style.maxWidth = '100%';
        canvas.style.maxHeight = '100%';
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({ canvasContext: ctx, viewport }).promise;
      } catch {
        // pdfjs failed to load or render — blank preview
      }
    }
    renderPreview();
    return () => { cancelled = true; };
  }, [pdfFile, previewPageNum]);

  // Add a manual rectangle from the new-rect form inputs.
  const handleAddManualRect = useCallback(() => {
    const page = parseInt(newRect.page, 10);
    const x = parseFloat(newRect.x);
    const y = parseFloat(newRect.y);
    const w = parseFloat(newRect.w);
    const h = parseFloat(newRect.h);
    if (isNaN(page) || page < 1 || isNaN(x) || isNaN(y) || isNaN(w) || isNaN(h)) {
      setError('Type page, X, Y, W, H as numbers to add a redaction box.');
      return;
    }
    if (w <= 0 || h <= 0) {
      setError('Width and height must be greater than 0.');
      return;
    }
    setError(null);
    setManualRects((prev) => [
      ...prev,
      { pageIndex: page - 1, x, y, width: w, height: h },
    ]);
  }, [newRect]);

  const handleRemoveManualRect = useCallback((idx: number) => {
    setManualRects((prev) => prev.filter((_, i) => i !== idx));
  }, []);

  const handleClearAllManual = useCallback(() => {
    setManualRects([]);
  }, []);

  // ─── Drag-to-draw on the page preview (adds a box to the page being viewed) ───
  const canvasPointFromEvent = useCallback((e: React.PointerEvent<HTMLDivElement>): { x: number; y: number } | null => {
    const canvas = previewCanvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;
    const scale = previewScaleRef.current || 1;
    const cx = (e.clientX - rect.left) * (canvas.width / rect.width);
    const cy = (e.clientY - rect.top) * (canvas.height / rect.height);
    // Canvas pixels → PDF points, Y flipped (PDF origin is bottom-left).
    return { x: cx / scale, y: (canvas.height - cy) / scale };
  }, []);

  const handleDrawStart = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (!pdfFile) return;
    const p = canvasPointFromEvent(e);
    if (!p) return;
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* ignore */ }
    isDrawingRef.current = true;
    drawStartRef.current = p;
    setDragRect({ x: p.x, y: p.y, width: 0, height: 0 });
  }, [pdfFile, canvasPointFromEvent]);

  const handleDrawMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDrawingRef.current || !drawStartRef.current) return;
    const p = canvasPointFromEvent(e);
    if (!p) return;
    const s = drawStartRef.current;
    setDragRect({
      x: Math.min(s.x, p.x),
      y: Math.min(s.y, p.y),
      width: Math.abs(p.x - s.x),
      height: Math.abs(p.y - s.y),
    });
  }, [canvasPointFromEvent]);

  const handleDrawEnd = useCallback(() => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    drawStartRef.current = null;
    const r = dragRect;
    setDragRect(null);
    // Ignore accidental micro-drags (< 2pt) — keeps the list clean.
    if (!r || r.width < 2 || r.height < 2) return;
    setManualRects((prev) => [
      ...prev,
      { pageIndex: previewPageNum - 1, x: r.x, y: r.y, width: r.width, height: r.height },
    ]);
  }, [dragRect, previewPageNum]);

  // Convert PDF-point rect → % overlay position on the preview (page-fit basis).
  const rectOverlayStyle = (r: { x: number; y: number; width: number; height: number }): React.CSSProperties => {
    const bw = previewBaseWRef.current || 1;
    const bh = previewBaseHRef.current || 1;
    return {
      left: `${(r.x / bw) * 100}%`,
      top: `${((bh - r.y - r.height) / bh) * 100}%`,
      width: `${(r.width / bw) * 100}%`,
      height: `${(r.height / bh) * 100}%`,
    };
  };

  // ─── Load PDF to read page count ───
  const loadPdf = useCallback(async (file: File) => {
    const sizeErr = pdfSizeRejection(file.size, file.name);
    if (sizeErr) {
      setError(sizeErr);
      return;
    }
    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      setError('Please pick a PDF file (.pdf).');
      return;
    }
    setError(null);
    setIsReading(true);
    if (resultBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(resultBlobUrlRef.current);
    setResultBlobUrl(null);
    setResultSize(0);
    setProgress(0);
    setProgressLabel('');
    setNumPages(null);
    setRedactionCount(0);
    setPagesWithMatches(0);
    setPreviewPageNum(1);
    setPdfFile(file);
    setTimeout(() => document.getElementById('tool')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
    try {
      const pdfjsLib = await import('pdfjs-dist');
      if (pdfjsLib.GlobalWorkerOptions) {
        pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf-worker.min.mjs';
      }
      const buf = await file.arrayBuffer();
      const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buf), disableRange: true, disableStream: true });
      const pdf = await loadingTask.promise;
      setNumPages(pdf.numPages);
      try { await pdf.cleanup(); } catch { /* ignore */ }
    } catch {
      setError('Could not read that PDF. It may be damaged or password-protected.');
      setPdfFile(null);
      setNumPages(null);
    } finally {
      setIsReading(false);
    }
  }, []);

  // ─── File input + drag/drop + paste handlers ───
  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) loadPdf(file);
    e.target.value = '';
  }, [loadPdf]);

  const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) loadPdf(file);
  }, [loadPdf]);

  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
  }, []);

  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (let i = 0; i < items.length; i++) {
        if (items[i].type === 'application/pdf' || items[i].type.startsWith('application/pdf')) {
          const file = items[i].getAsFile();
          if (file) {
            loadPdf(file);
            e.preventDefault();
            break;
          }
        }
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [loadPdf]);

  // ─── Find & Redact (100% browser-based: pdf.js to find text, pdf-lib to draw boxes) ───
  const handleRedact = useCallback(async () => {
    if (!pdfFile || !numPages) return;
    const wordList = wordsList.split('\n').map((w) => w.trim()).filter(Boolean).slice(0, 1000);
    const activePatterns = REDACT_PATTERN_LIST.filter((p) => patternSel[p.id]).map((p) => p.id);
    const regexActive = regexText.trim().length > 0;
    const scopePages = pagesMode === 'custom' && pages.trim() ? parseRedactPages(pages, numPages) : null;
    const overlayCodeText = codeSet === 'none' ? '' : (REDACT_CODE_SETS[codeSet]?.codes ?? []).filter((c) => pickedCodes.includes(c)).join(', ');
    const effectiveOverlay = (overlayText.trim() || overlayCodeText).trim();
    if (!keyword.trim() && wordList.length === 0 && activePatterns.length === 0 && !regexActive && !wholePages && manualRects.length === 0) {
      setError('Type a word or phrase to redact, or add at least one manual redaction box.');
      return;
    }
    // Compile the caller regex up front so a bad expression fails before any work.
    let regexRe: RegExp | null = null;
    if (regexActive) {
      const compiled = compileRedactRegex(regexText.trim());
      if (!compiled.re) {
        setError(compiled.error ?? 'That regular expression is not valid. Check it and try again.');
        return;
      }
      regexRe = compiled.re;
    }
    setError(null);
    setIsProcessing(true);
    setProgress(0);
    setProgressLabel('Loading PDF...');
    if (resultBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(resultBlobUrlRef.current);
    setResultBlobUrl(null);
    setResultSize(0);
    setRedactionCount(0);
    setPagesWithMatches(0);

    try {
      // Start with the user-added manual rectangles — these are drawn unconditionally.
      const allRects: RedactionRect[] = [...manualRects];
      const manualPages = new Set(manualRects.map((r) => r.pageIndex));
      let pagesHit = manualPages.size;

      // ── Step 1: load with pdf.js and find every match position (keyword, word
      // list, patterns, regex, or whole-page marks) ──
      const hasTextModes = Boolean(keyword.trim()) || wordList.length > 0 || activePatterns.length > 0 || regexActive || wholePages;
      if (hasTextModes) {
        const pdfjsLib = await import('pdfjs-dist');
        if (pdfjsLib.GlobalWorkerOptions) {
          pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf-worker.min.mjs';
        }
        setProgress(5);
        setProgressLabel('Reading PDF text...');
        const buf = await pdfFile.arrayBuffer();
        const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buf), disableRange: true, disableStream: true });
        const pdf = await loadingTask.promise;
        const total = pdf.numPages;

        for (let i = 1; i <= total; i++) {
          setProgressLabel(`Searching page ${i} of ${total}...`);
          if (scopePages && !scopePages.includes(i)) continue;
          const page = await pdf.getPage(i);
          const textContent = await page.getTextContent();
          const items = (textContent.items as unknown as TextItemLike[]) || [];

          // Build a flat string with offsets to find multi-item matches
          let flatStr = '';
          const offsets: Array<{ start: number; end: number }> = [];
          items.forEach((it) => {
            const s = it.str || '';
            offsets.push({ start: flatStr.length, end: flatStr.length + s.length });
            flatStr += s;
          });

          const matches = findKeywordMatches(flatStr, keyword, { caseSensitive, wholeWord });
          // PDFCraft-style extra finders: word list, patterns, custom regex.
          const pageMatchRanges: Array<{ start: number; end: number }> = [...matches];
          for (const w of wordList) {
            for (const m of findKeywordMatches(flatStr, w, { caseSensitive, wholeWord })) pageMatchRanges.push(m);
          }
          if (activePatterns.length > 0) {
            const dates = activePatterns.includes('phone') || activePatterns.includes('date') ? scanDates(flatStr) : [];
            for (const pid of activePatterns) {
              for (const r of scanPattern(pid, flatStr, dates)) pageMatchRanges.push(r);
            }
          }
          if (regexRe) {
            regexRe.lastIndex = 0;
            let found = 0;
            let rm: RegExpExecArray | null;
            while ((rm = regexRe.exec(flatStr)) !== null) {
              if (rm[0].length === 0) {
                regexRe.lastIndex += 1;
                continue;
              }
              if (regexValidate !== 'none' && !checksumValid(regexValidate, rm[0])) continue;
              pageMatchRanges.push({ start: rm.index, end: rm.index + rm[0].length });
              found += 1;
              if (found >= 10000) break;
            }
          }
          // Whole-page marks (PDFCraft whole_pages): one box covering the page.
          if (wholePages) {
            const view = (page as unknown as { view?: number[] }).view;
            if (view && view.length >= 4) {
              allRects.push({ pageIndex: i - 1, x: view[0], y: view[1], width: view[2] - view[0], height: view[3] - view[1] });
            } else {
              const vp1 = page.getViewport({ scale: 1 });
              allRects.push({ pageIndex: i - 1, x: 0, y: 0, width: vp1.width, height: vp1.height });
            }
          }
          if ((pageMatchRanges.length > 0 || wholePages) && !manualPages.has(i - 1)) {
            pagesHit += 1;
          } else if (pageMatchRanges.length > 0) {
            // already counted this page in manualPages
          }

          // For each match, find all items that overlap with it and redact them
          const matchedItemIndexes = new Set<number>();
          for (const m of pageMatchRanges) {
            for (let k = 0; k < items.length; k++) {
              const o = offsets[k];
              if (o.end > m.start && o.start < m.end) {
                matchedItemIndexes.add(k);
              }
            }
          }

          // Build rectangles for each matched item
          for (const k of matchedItemIndexes) {
            const it = items[k];
            if (!it.transform || it.transform.length < 6) continue;
            const tx = it.transform[4];
            const ty = it.transform[5];
            // Font height: use item.height if available, else compute from transform
            let fontHeight = it.height;
            if (!fontHeight || fontHeight <= 0) {
              fontHeight = Math.hypot(it.transform[2], it.transform[3]) || 10;
            }
            if (fontHeight <= 0) fontHeight = 10;
            // Descent estimate: ~25% of font height below baseline
            const descent = Math.max(fontHeight * 0.25, 1.5);
            // Padding for safe coverage
            const pad = 1.0;
            const rectX = tx - pad;
            const rectY = ty - descent - pad;
            const rectW = Math.max(it.width || 0, 4) + 2 * pad;
            const rectH = fontHeight + descent + 2 * pad;
            allRects.push({
              pageIndex: i - 1, // pdf-lib uses 0-based page index
              x: rectX,
              y: rectY,
              width: rectW,
              height: rectH,
            });
          }
          setProgress(Math.round((i / total) * 60));
          try { await page.cleanup(); } catch { /* ignore */ }
        }
        try { await pdf.cleanup(); } catch { /* ignore */ }
      }

      setRedactionCount(allRects.length);
      setPagesWithMatches(pagesHit);

      if (allRects.length === 0) {
        if (keyword.trim()) {
          setError(`No matches found for "${keyword}". Try a different word, or turn off case-sensitive / whole-word mode.`);
        } else {
          setError('No matches found. Try different words, patterns, or a wider page range.');
        }
        setIsProcessing(false);
        setProgress(0);
        setProgressLabel('');
        return;
      }

      // ── Step 2: REAL redaction — flatten every affected page so the redacted
      // text physically no longer exists in the output. Each page that contains
      // a redaction is rendered to a high-resolution image with the black boxes
      // burned in, and the original page (with its text layer) is replaced.
      // Pages without redactions keep their original vector content. ──
      setProgressLabel('Flattening redacted pages...');
      setProgress(65);
      const { PDFDocument, PDFName, PDFDict, PDFRef, PDFRawStream } = await import('pdf-lib');
      setProgress(70);
      const srcBuf = await pdfFile.arrayBuffer();
      const doc = await PDFDocument.load(srcBuf, { ignoreEncryption: true });
      if (doc.isEncrypted) throw new Error('That PDF looks password-protected. Remove the password in your PDF reader first, then try again.');

      // Group the rectangles by page index.
      const rectsByPage = new Map<number, RedactionRect[]>();
      for (const rect of allRects) {
        const list = rectsByPage.get(rect.pageIndex);
        if (list) list.push(rect);
        else rectsByPage.set(rect.pageIndex, [rect]);
      }

      const RENDER_SCALE = 2; // ~144 DPI — crisp text rendering for flattened pages
      const JPEG_QUALITY = 0.92;
      const pdfjsFlatten = await import('pdfjs-dist');
      if (pdfjsFlatten.GlobalWorkerOptions) {
        pdfjsFlatten.GlobalWorkerOptions.workerSrc = '/pdf-worker.min.mjs';
      }
      const renderBuf = await pdfFile.arrayBuffer();
      const renderLoadingTask = pdfjsFlatten.getDocument({ data: new Uint8Array(renderBuf), disableRange: true, disableStream: true });
      const renderPdf = await renderLoadingTask.promise;

      // Replace affected pages from last to first so lower indices stay stable.
      const affectedPageIndexes = [...rectsByPage.keys()].sort((a, b) => b - a);
      let burned = 0;
      for (const pIdx of affectedPageIndexes) {
        setProgressLabel(`Flattening page ${pIdx + 1}...`);
        const p = await renderPdf.getPage(pIdx + 1);
        const baseViewport = p.getViewport({ scale: 1 });
        const viewport = p.getViewport({ scale: RENDER_SCALE });

        // 2a. Render the original page to an offscreen canvas.
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.ceil(viewport.width));
        canvas.height = Math.max(1, Math.ceil(viewport.height));
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Your browser does not support canvas rendering.');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        await p.render({ canvasContext: ctx, viewport }).promise;

        // 2b. Burn the black boxes into the raster (viewport transform maps
        // PDF user-space points to canvas pixels, handling page rotation too).
        ctx.fillStyle = fillHex;
        const rects = rectsByPage.get(pIdx) || [];
        for (const r of rects) {
          const [left, top] = viewport.convertToViewportPoint(r.x, r.y + r.height);
          const [right, bottom] = viewport.convertToViewportPoint(r.x + r.width, r.y);
          const w = Math.max(right - left, 2);
          const h = Math.max(bottom - top, 2);
          ctx.fillStyle = fillHex;
          ctx.fillRect(left, top, w, h);
          if (effectiveOverlay) {
            // Overlay text (PDFCraft overlay / code_set) centered on the box.
            let fs = Math.max(8, Math.min(h * 0.55, 24)) * RENDER_SCALE;
            ctx.font = `bold ${fs}px Helvetica, Arial, sans-serif`;
            const tw = ctx.measureText(effectiveOverlay).width;
            if (tw > w * 0.92) {
              fs *= (w * 0.92) / tw;
              ctx.font = `bold ${fs}px Helvetica, Arial, sans-serif`;
            }
            ctx.fillStyle = isLightHex(fillHex) ? '#000000' : '#ffffff';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(effectiveOverlay, left + w / 2, top + h / 2);
            ctx.textAlign = 'left';
            ctx.textBaseline = 'alphabetic';
          }
          burned += 1;
        }

        // 2c. Encode as JPEG and swap the page inside the pdf-lib document.
        const dataUrl = canvas.toDataURL('image/jpeg', JPEG_QUALITY);
        const base64 = dataUrl.slice(dataUrl.indexOf(',') + 1);
        const binStr = atob(base64);
        const jpegBytes = new Uint8Array(binStr.length);
        for (let bi = 0; bi < binStr.length; bi++) jpegBytes[bi] = binStr.charCodeAt(bi);
        const jpg = await doc.embedJpg(jpegBytes);

        const pagesNow = doc.getPages();
        const originalPage = pagesNow[pIdx];
        const newPage = doc.insertPage(pIdx, [baseViewport.width, baseViewport.height]);
        newPage.drawImage(jpg, { x: 0, y: 0, width: baseViewport.width, height: baseViewport.height });
        doc.removePage(pIdx + 1); // the original page shifted to pIdx + 1
        originalPage.cleanup?.();

        canvas.width = 0;
        canvas.height = 0;
        try { await p.cleanup(); } catch { /* ignore */ }
        setProgress(70 + Math.round(((affectedPageIndexes.length - affectedPageIndexes.indexOf(pIdx)) / affectedPageIndexes.length) * 22));
      }
      try { await renderPdf.cleanup(); } catch { /* ignore */ }

      // ── Step 3: Metadata scrub — a PDF's Title/Author/Subject/Keywords
      // (Info dictionary) and its XMP metadata stream (catalog /Metadata) live
      // OUTSIDE the page content, so the redacted keyword could survive there
      // even after every page is flattened. Any field whose value names the
      // keyword is wiped here. ──
      setProgress(93);
      setProgressLabel('Scrubbing document metadata...');
      const kwLower = keyword.toLowerCase();
      // Scrub every active finder's text, not just the single keyword.
      const scrubNeedles: string[] = [kwLower, ...wordList.map((w) => w.toLowerCase()), ...(regexText.trim() ? [regexText.trim().toLowerCase()] : [])].filter((n) => n.length > 0);
      const scrubbedFields: string[] = [];
      let scrubbedXmp = false;
      try {
        const infoRef = doc.context.trailerInfo.Info;
        const infoDict = infoRef instanceof PDFRef ? doc.context.lookup(infoRef) : infoRef;
        if (infoDict instanceof PDFDict) {
          const fields: Array<[string, () => string | undefined]> = [
            ['Title', () => doc.getTitle()],
            ['Author', () => doc.getAuthor()],
            ['Subject', () => doc.getSubject()],
            ['Keywords', () => doc.getKeywords()],
            ['Creator', () => doc.getCreator()],
            ['Producer', () => doc.getProducer()],
          ];
          for (const [name, get] of fields) {
            let value = '';
            try { value = get() || ''; } catch { value = ''; }
            if (value && scrubNeedles.some((n) => value.toLowerCase().includes(n))) {
              infoDict.delete(PDFName.of(name));
              scrubbedFields.push(name);
            }
          }
        }
      } catch { /* Info-dict scrub is best-effort; page redaction already done */ }
      try {
        // Replace the XMP stream IN PLACE (same object number) so no copy of the
        // original XML — which may name the keyword — is left anywhere in the file.
        const metaRef = doc.catalog.get(PDFName.of('Metadata'));
        if (metaRef instanceof PDFRef) {
          let leaksKeyword = false;
          try {
            const existing = doc.context.lookup(metaRef) as { getContents?: () => Uint8Array } | undefined;
            if (existing && typeof existing.getContents === 'function') {
              const xml = new TextDecoder('latin1').decode(existing.getContents());
              leaksKeyword = scrubNeedles.some((n) => xml.toLowerCase().includes(n));
            } else {
              leaksKeyword = true; // unreadable metadata object — scrub defensively
            }
          } catch {
            leaksKeyword = true; // unreadable metadata object — scrub defensively
          }
          if (leaksKeyword) {
            const cleanXmp =
              '<?xpacket begin="" id="W5M0MpCehiHzreSzNTczkc9d"?>\n' +
              '<x:xmpmeta xmlns:x="adobe:ns:meta/">\n' +
              ' <rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">\n' +
              '  <rdf:Description rdf:about=""/>\n' +
              ' </rdf:RDF>\n' +
              '</x:xmpmeta>\n' +
              '<?xpacket end="w"?>';
            const xmpBytes = new TextEncoder().encode(cleanXmp);
            const streamDict = doc.context.obj({ Type: 'Metadata', Subtype: 'XML', Length: xmpBytes.length });
            doc.context.assign(metaRef, PDFRawStream.of(streamDict, xmpBytes));
            scrubbedXmp = true;
          }
        }
      } catch {
        try { doc.catalog.delete(PDFName.of('Metadata')); } catch { /* ignore */ }
      }

      setProgress(95);
      setProgressLabel('Saving redacted PDF...');
      const saved = await doc.save({ useObjectStreams: true, addDefaultPage: false });
      const outBuf2 = saved.slice().buffer;
      const blob = new Blob([outBuf2], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      resultBlobUrlRef.current = url;
      setResultBlobUrl(url);
      setResultSize(blob.size);
      setProgress(100);
      const metaBits: string[] = [];
      if (scrubbedFields.length) metaBits.push(`${scrubbedFields.length} metadata field${scrubbedFields.length === 1 ? '' : 's'} (${scrubbedFields.join(', ')})`);
      if (scrubbedXmp) metaBits.push('the XMP metadata');
      const metaNote = metaBits.length ? ` Metadata that named the keyword was wiped too: ${metaBits.join(' and ')}.` : '';
      setProgressLabel(`Done. ${burned} redaction${burned === 1 ? '' : 's'} removed on ${rectsByPage.size} page${rectsByPage.size === 1 ? '' : 's'}. Redacted pages were flattened — the text under the boxes no longer exists in the file.${metaNote}`);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      if (/encrypted|password/i.test(message)) {
        setError('That PDF looks password-protected. Remove the password in your PDF reader first, then try again.');
      } else {
        setError(`Could not redact that PDF: ${message}`);
      }
    } finally {
      setIsProcessing(false);
    }
  }, [pdfFile, numPages, keyword, caseSensitive, wholeWord, manualRects, wordsList, patternSel, regexText, regexValidate, pagesMode, pages, wholePages, overlayText, codeSet, pickedCodes, fillHex]);

  // ─── Download redacted PDF ───
  const handleDownload = useCallback(() => {
    if (!resultBlobUrl || !pdfFile) return;
    const a = document.createElement('a');
    const baseName = pdfFile.name.replace(/\.[^.]+$/, '') || 'document';
    a.href = resultBlobUrl;
    a.download = `${baseName}-redacted.pdf`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }, [resultBlobUrl, pdfFile]);

  // ─── Reset ───
  const handleReset = useCallback(() => {
    if (resultBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(resultBlobUrlRef.current);
    resultBlobUrlRef.current = null;
    setResultBlobUrl(null);
    setResultSize(0);
    setPdfFile(null);
    setNumPages(null);
    setKeyword('');
    setCaseSensitive(false);
    setWholeWord(false);
    setWordsList('');
    setPatternSel({});
    setRegexText('');
    setRegexValidate('none');
    setPagesMode('all');
    setPages('');
    setWholePages(false);
    setOverlayText('');
    setCodeSet('none');
    setPickedCodes([]);
    setFillHex('#000000');
    setManualRects([]);
    setNewRect({ page: '1', x: '72', y: '72', w: '120', h: '20' });
    setPreviewPageNum(1);
    setDragRect(null);
    setError(null);
    setProgress(0);
    setProgressLabel('');
    setRedactionCount(0);
    setPagesWithMatches(0);
    setIsProcessing(false);
    setIsReading(false);
  }, []);

  // ─── Derived values for the new finder options ──────────────────────────────
  const wordsListLines = wordsList.split('\n').map((w) => w.trim()).filter(Boolean);
  const activePatternIds = REDACT_PATTERN_LIST.filter((p) => patternSel[p.id]).map((p) => p.id);
  const redactHasFinder = Boolean(keyword.trim()) || wordsListLines.length > 0 || activePatternIds.length > 0 || Boolean(regexText.trim()) || wholePages;
  const selectedCodeSet = codeSet === 'none' ? null : REDACT_CODE_SETS[codeSet];

  return (
    <ContentPageShell>
      <div className={pdfFile ? 'flex flex-col h-full min-h-0' : 'flex min-h-dvh flex-col'}>
        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 1: HERO (gold-standard small-size pattern from PDF Compressor)
            ═══════════════════════════════════════════════════════════════════ */}
        {!pdfFile && (
          <PdfToolHero
            icon={<EyeOff className="h-5 w-5 sm:h-6 sm:w-6" />}
            title="Free PDF Redaction"
            tagline="Search any word or phrase in your PDF. Black out every match with a solid black rectangle on every page. 100% browser-based — your PDF never leaves your device."
          />
        )}

        {/* SECTION 2: STATS BAR removed per user request — all 4 stat entries
            were removed across Tasks 31 + 34, leaving an empty MARKETING_STATS
            array. Removing the whole block to avoid an empty stats bar. */}

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 3: TOOL
            ═══════════════════════════════════════════════════════════════════ */}
        <section id="tool" className="bg-background scroll-mt-14">
          <div className={pdfFile ? 'px-0 sm:px-0 lg:px-0 xl:px-0 2xl:px-0 py-0' : 'px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-2 sm:py-4'}>
              {!pdfFile ? (
                <div className="max-w-3xl mx-auto">
                  {/* ── UPLOAD DROPZONE (ilovepdf pattern: icon + drop text + Select button + hint) ── */}
                  <PdfUploadDropzone
                    fileInputRef={fileInputRef}
                    onDrop={handleDrop}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onFileInput={handleFileInput}
                    dragOver={dragOver}
                    isProcessing={isReading}
                    error={error}
                    ariaLabel="Upload a PDF: click, drag and drop, or paste from clipboard"
                    accept="application/pdf,.pdf"
                    multiple={false}
                    buttonLabel="Select PDF files"
                  />
                </div>
              ) : resultBlobUrl ? (
                /* ── RESULT CARD (compressor pattern: icon+title+Download row, stats grid, footer) ── */
                <div className="max-w-2xl mx-auto">
                  <Card className="border-primary/40 bg-primary/5 dark:bg-primary/10">
                    <CardContent className="p-3 sm:p-5 space-y-4">
                      <div className="flex items-center gap-3 sm:gap-4 flex-wrap">
                        <div className="inline-flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-full bg-primary/50/15 text-primary shrink-0">
                          <CheckCircle2 className="h-5 w-5 sm:h-6 sm:w-6" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-xs sm:text-sm font-bold text-foreground">Your redacted PDF is ready!</div>
                          <div className="text-[10px] sm:text-xs text-muted-foreground mt-0.5">
                            {redactionCount} redaction{redactionCount === 1 ? '' : 's'} across {pagesWithMatches} page{pagesWithMatches === 1 ? '' : 's'} · {formatBytes(resultSize)}
                          </div>
                        </div>
                        <Button
                          onClick={handleDownload}
                          className="rounded-full px-6 py-2.5 h-auto bg-primary hover:bg-primary/90 text-primary-foreground"
                        >
                          <Download className="h-4 w-4" /> Download
                        </Button>
                      </div>
                      <div className="grid grid-cols-3 gap-2 sm:gap-3">
                        <div className="text-center p-2 sm:p-3 rounded-lg bg-background/60 border border-border/40">
                          <div className="text-[10px] text-muted-foreground mb-0.5">Matches</div>
                          <div className="text-xs sm:text-sm font-bold text-foreground tabular-nums">{redactionCount}</div>
                        </div>
                        <div className="text-center p-2 sm:p-3 rounded-lg bg-background/60 border border-border/40">
                          <div className="text-[10px] text-muted-foreground mb-0.5">Pages</div>
                          <div className="text-xs sm:text-sm font-bold text-foreground tabular-nums">{pagesWithMatches}</div>
                        </div>
                        <div className="text-center p-2 sm:p-3 rounded-lg bg-primary/10 border border-primary/40">
                          <div className="text-[10px] text-primary mb-0.5">New Size</div>
                          <div className="text-xs sm:text-sm font-bold text-primary tabular-nums">{formatBytes(resultSize)}</div>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 pt-2 border-t border-primary/20">
                        <Button
                          variant="outline"
                          onClick={handleReset}
                          className="rounded-full px-5 py-2.5 h-auto"
                        >
                          <RotateCw className="h-3.5 w-3.5" /> Start over
                        </Button>
                        <a
                          href="/"
                          className="text-xs sm:text-sm text-muted-foreground hover:text-foreground underline underline-offset-4"
                        >
                          Back to home
                        </a>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              ) : (
                /* ── SPLIT-VIEW DASHBOARD with LEFT NAV RAIL (ilovepdf.com style) ── */
                <div className="flex w-full" style={{ height: 'calc(100dvh - 57px)' }}>
                  {/* LEFT NAV RAIL — shared component, all 40 PDF tools */}
                  <PdfToolNavRail activeHref="/pdf-redact/" />
                  {/* WORKSPACE — existing split-view */}
                  <div ref={drawerWsRef} className={'flex-1 min-w-0 compressor-workspace pdf-mobile-drawer' + (settingsOpen ? ' drawer-open' : '')}>
                  {/* Scoped style: flat (no curve) + ALL page scroll locked + hidden scrollbar (full scroll feel) + hide divider line */}
                  <style>{`
                    .compressor-workspace button, .compressor-workspace div, .compressor-workspace canvas, .compressor-workspace aside { border-radius: 0 !important; }
                    .compressor-workspace { overflow: hidden !important; }
                    .compressor-workspace aside [class*="sticky"] { border-top: 0 !important; box-shadow: none !important; }
                    .compressor-workspace aside { overflow-y: auto !important; }
                    html, body, main, [data-scroll-root] { overflow: hidden !important; height: 100dvh !important; max-height: 100dvh !important; }
                    .compressor-workspace > div { max-height: calc(100dvh - 57px) !important; height: calc(100dvh - 57px) !important; overflow: hidden !important; }
                    .compressor-workspace > div > div:first-child,
                    .compressor-workspace > div > div:first-child > div { overflow: hidden !important; min-height: 0 !important; max-height: 100% !important; }
                    /* COMPLETELY hide ALL scrollbars — full page scroll feel (scroll works via mouse/touch, ZERO visible bar anywhere) */
                    *::-webkit-scrollbar,
                    html::-webkit-scrollbar,
                    body::-webkit-scrollbar,
                    main::-webkit-scrollbar,
                    .compressor-workspace *::-webkit-scrollbar { display: none !important; width: 0 !important; height: 0 !important; }
                    *, html, body, main, .compressor-workspace * { scrollbar-width: none !important; -ms-overflow-style: none !important; }
                    /* Left pane uses full page scroll (whole area scrolls, no bar) */
                    .compressor-workspace [class*="overflow-y-auto"] { -webkit-overflow-scrolling: touch !important; overscroll-behavior: contain !important; }
                    /* ── Mobile-only settings drawer (Redact PDF tool — desktop lg+ completely untouched) ── */
                    @media (max-width: 1023px) {
                      .pdf-mobile-drawer aside {
                        position: fixed !important;
                        top: 57px !important;
                        right: 0 !important;
                        left: auto !important;
                        bottom: auto !important;
                        width: min(85vw, 360px) !important;
                        height: calc(100dvh - 57px) !important;
                        max-height: calc(100dvh - 57px) !important;
                        border-top: 0 !important;
                        border-left: 1px solid rgba(0, 0, 0, 0.12) !important;
                        z-index: 190 !important;
                        transform: translateX(105%) !important;
                        transition: transform 0.2s cubic-bezier(0.22, 1, 0.36, 1) !important;
                        will-change: transform !important;
                        box-shadow: -10px 0 34px rgba(0, 0, 0, 0.28) !important;
                      }
                      .pdf-mobile-drawer.drawer-open aside { transform: translateX(0) !important; }
                      .pdf-mobile-drawer.drawer-open .pdf-drawer-back { visibility: hidden !important; }
                      .pdf-mobile-drawer aside > div:first-child { -webkit-overflow-scrolling: touch !important; overscroll-behavior: contain !important; }
                      .pdf-drawer-backdrop { animation: pdfBackdropIn 0.15s ease both; will-change: opacity; }
                    }
                    @keyframes pdfBackdropIn { from { opacity: 0; } to { opacity: 1; } }
                  `}</style>
                  {/* Persistent file input — always in DOM so post-upload "Add more" works without a separate dropzone ref */}
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/pdf,.pdf"
                    onChange={handleFileInput}
                    className="hidden"
                    aria-hidden="true"
                    tabIndex={-1}
                  />
                  <PdfToolWorkspace
                    title="Redact PDF"
                    icon={<EyeOff className="h-5 w-5" />}
                    className="bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to! dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to lg:grid-cols-[minmax(0,65fr)_minmax(0,35fr)]! xl:grid-cols-[minmax(0,68fr)_minmax(0,32fr)]! rounded-none! border-0"
                    headerBadge={
                      <button
                        type="button"
                        onClick={handleReset}
                        className="pdf-drawer-back group inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-primary transition-colors"
                      >
                        <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
                        Back
                      </button>
                    }
                    leftPane={
                    <div className="flex-1 flex flex-col gap-3">
                      <div className="group/card relative rounded-2xl bg-white dark:bg-slate-900 shadow-[0_10px_40px_rgba(0,0,0,0.10)] dark:shadow-[0_10px_40px_rgba(0,0,0,0.4)] overflow-hidden w-full max-w-[300px] mx-auto">
                        <div className="relative bg-muted/60 dark:bg-slate-800 flex items-center justify-center p-4" style={{ aspectRatio: '1/1.414', overflow: 'hidden' }}>
                          {/* Drag-to-draw wrapper: pointer events convert drags into redaction boxes on this page */}
                          <div
                            className="relative select-none"
                            style={{ touchAction: 'none', cursor: pdfFile ? 'crosshair' : 'default' }}
                            onPointerDown={handleDrawStart}
                            onPointerMove={handleDrawMove}
                            onPointerUp={handleDrawEnd}
                            onPointerCancel={handleDrawEnd}
                            role="img"
                            aria-label={`Page ${previewPageNum} preview — drag to draw a redaction box`}
                          >
                            <canvas
                              ref={previewCanvasRef}
                              data-file-idx={0}
                              className="bg-white shadow-sm border border-slate-200 dark:border-slate-600 block"
                              style={{ maxWidth: '100%', maxHeight: '100%' }}
                            />
                            {/* Committed manual boxes on the page being viewed */}
                            {manualRects.map((r, idx) => (
                              r.pageIndex === previewPageNum - 1 ? (
                                <div
                                  key={idx}
                                  className="absolute bg-black/80 border border-black pointer-events-none"
                                  style={{ ...rectOverlayStyle(r), backgroundColor: fillHex }}
                                  aria-hidden="true"
                                />
                              ) : null
                            ))}
                            {/* Live drag box */}
                            {dragRect && dragRect.width > 0 && dragRect.height > 0 ? (
                              <div
                                className="absolute bg-black/80 border-2 border-dashed border-white/80 pointer-events-none"
                                style={{ ...rectOverlayStyle(dragRect), backgroundColor: fillHex }}
                                aria-hidden="true"
                              />
                            ) : null}
                          </div>
                          <button
                            type="button"
                            onClick={handleReset}
                            className="absolute top-2 right-2 inline-flex h-7 w-7 items-center justify-center rounded-full bg-card/90 dark:bg-slate-800/90 text-muted-foreground dark:text-slate-300 shadow-sm border border-border dark:border-slate-700 opacity-0 group-hover/card:opacity-100 transition-opacity hover:bg-white hover:text-red-500"
                            aria-label={`Remove ${pdfFile.name}`}
                          >
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18M6 6l12 12" /></svg>
                          </button>
                        </div>
                        <div className="px-4 py-2 text-center">
                          <p className="text-sm font-medium text-slate-700 dark:text-slate-200 truncate" title={pdfFile.name}>{pdfFile.name}</p>
                          <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">
                            {formatBytes(pdfFile.size)}
                            {numPages != null ? ` · ${numPages} page${numPages === 1 ? '' : 's'}` : ''}
                          </p>
                        </div>
                        {/* Page navigation — draw boxes 1-by-1 on any page */}
                        <div className="px-4 pb-3 flex items-center justify-center gap-2">
                          <button
                            type="button"
                            onClick={() => setPreviewPageNum((p) => Math.max(1, p - 1))}
                            disabled={previewPageNum <= 1}
                            className="inline-flex items-center gap-1 rounded-none border border-slate-200 dark:border-slate-700 bg-muted/60 dark:bg-slate-800 px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700 disabled:opacity-40 disabled:pointer-events-none transition-colors"
                            aria-label="Previous page"
                          >
                            ← Prev
                          </button>
                          <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 tabular-nums">
                            Page {previewPageNum}{numPages != null ? ` of ${numPages}` : ''}
                          </span>
                          <button
                            type="button"
                            onClick={() => setPreviewPageNum((p) => Math.min(numPages ?? p, p + 1))}
                            disabled={numPages == null || previewPageNum >= numPages}
                            className="inline-flex items-center gap-1 rounded-none border border-slate-200 dark:border-slate-700 bg-muted/60 dark:bg-slate-800 px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700 disabled:opacity-40 disabled:pointer-events-none transition-colors"
                            aria-label="Next page"
                          >
                            Next →
                          </button>
                        </div>
                        <p className="px-4 pb-3 text-center text-[10px] text-slate-400 dark:text-slate-500">
                          Drag on the page to draw a redaction box. Boxes land on the page you are viewing.
                        </p>
                      </div>
                      {/* List of manual rectangles */}
                      <div className="rounded-lg border border-border/40 bg-card p-3">
                        <p className="text-[10px] font-bold text-foreground uppercase tracking-wider mb-2">
                          Redaction boxes ({manualRects.length})
                        </p>
                        {manualRects.length === 0 ? (
                          <p className="text-[11px] text-muted-foreground leading-snug">
                            No manual boxes yet. Drag on the page preview to draw one, or use "Add redaction box" on the right for exact coordinates.
                          </p>
                        ) : (
                          <ul className="space-y-1.5 max-h-[200px] overflow-y-auto">
                            {manualRects.map((r, idx) => (
                              <li key={idx} className="flex items-center gap-2 text-[10px] text-foreground bg-muted/30 rounded-md px-2 py-1">
                                <span className="font-mono text-muted-foreground shrink-0">#{idx + 1}</span>
                                <span className="font-mono tabular-nums">
                                  P{r.pageIndex + 1} · ({Math.round(r.x)}, {Math.round(r.y)}) · {Math.round(r.width)}×{Math.round(r.height)}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleRemoveManualRect(idx)}
                                  className="ml-auto shrink-0 inline-flex h-5 w-5 items-center justify-center rounded text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                                  aria-label={`Remove box ${idx + 1}`}
                                >
                                  <X className="h-3 w-3" />
                                </button>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </div>
                  }
                  rightPane={
                    <div className="w-full">
                      {/* Keyword search — bordered section */}
                      <div className="border-b border-border/70 py-4 px-3 -mx-1">
                        <label htmlFor="redact-keyword" className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block mb-1.5">Word or phrase to redact (optional)</label>
                        <Input
                          id="redact-keyword"
                          type="text"
                          value={keyword}
                          onChange={(e) => setKeyword(e.target.value)}
                          placeholder="e.g. John Smith, CONFIDENTIAL, 555-1234"
                          className="text-sm h-10"
                          autoComplete="off"
                          autoCorrect="off"
                          spellCheck={false}
                        />
                        <p className="text-[10px] text-muted-foreground mt-1.5 leading-snug">
                          Leave empty to use only manual boxes below. Matching is case-insensitive by default.
                        </p>
                      </div>

                      {/* Pages to search — bordered section (PDFCraft page/pages selection) */}
                      <div className="border-b border-border/70 py-4 px-3 -mx-1">
                        <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block mb-2">Pages to search</span>
                        <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Pages to search">
                          <button
                            type="button"
                            role="radio"
                            aria-checked={pagesMode === 'all'}
                            onClick={() => setPagesMode('all')}
                            className={
                              'inline-flex items-center rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ' +
                              (pagesMode === 'all'
                                ? 'border-primary bg-primary/5 text-primary shadow-sm'
                                : 'border-border bg-background text-muted-foreground hover:bg-muted/50')
                            }
                          >
                            All pages
                          </button>
                          <button
                            type="button"
                            role="radio"
                            aria-checked={pagesMode === 'custom'}
                            onClick={() => setPagesMode('custom')}
                            className={
                              'inline-flex items-center rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ' +
                              (pagesMode === 'custom'
                                ? 'border-primary bg-primary/5 text-primary shadow-sm'
                                : 'border-border bg-background text-muted-foreground hover:bg-muted/50')
                            }
                          >
                            Custom range
                          </button>
                        </div>
                        {pagesMode === 'custom' && (
                          <div className="mt-2">
                            <Input
                              id="redact-pages"
                              type="text"
                              value={pages}
                              onChange={(e) => setPages(e.target.value)}
                              placeholder={numPages ? `Like 1-5, 8 (this PDF has ${numPages} pages)` : 'Like 1-5, 8'}
                              className="h-9 text-xs"
                              inputMode="numeric"
                              aria-label="Pages to search, like 1-5, 8"
                              autoComplete="off"
                            />
                            <p className="text-[10px] text-muted-foreground mt-1 leading-snug">
                              Only the listed pages are searched for words, patterns, or expressions. Manual boxes keep their own page numbers.
                            </p>
                          </div>
                        )}
                      </div>

                      {/* Match options — bordered section (checkboxes for independent toggles) */}
                      <div className="border-b border-border/70 py-4 px-3 -mx-1">
                        <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block mb-2">Match options</span>
                        <div className="grid grid-cols-1 gap-2">
                          <label className="flex items-center gap-2 border border-border/40 px-3 py-2 cursor-pointer hover:bg-muted/40 transition-colors">
                            <Checkbox checked={caseSensitive} onCheckedChange={(v) => setCaseSensitive(v === true)} aria-label="Case-sensitive matching" />
                            <span className="flex items-center gap-1.5 text-xs font-medium text-foreground"><Type className="h-3.5 w-3.5" /> Case-sensitive (match exact capital letters)</span>
                          </label>
                          <label className="flex items-center gap-2 border border-border/40 px-3 py-2 cursor-pointer hover:bg-muted/40 transition-colors">
                            <Checkbox checked={wholeWord} onCheckedChange={(v) => setWholeWord(v === true)} aria-label="Whole word only" />
                            <span className="flex items-center gap-1.5 text-xs font-medium text-foreground"><Search className="h-3.5 w-3.5" /> Whole word only (skip partial matches)</span>
                          </label>
                        </div>
                      </div>

                      {/* More ways to find text — bordered section (PDFCraft words / patterns / regex / whole pages) */}
                      <div className="border-b border-border/70 py-4 px-3 -mx-1">
                        <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block mb-2">More ways to find text (optional)</span>
                        <div className="space-y-3">
                          <div>
                            <label htmlFor="redact-words" className="text-[10px] text-muted-foreground block mb-1">Words or phrases, one per line — every match of each is marked</label>
                            <Textarea
                              id="redact-words"
                              value={wordsList}
                              onChange={(e) => setWordsList(e.target.value)}
                              placeholder={'Jane Doe\nACME Corp\n555-0142'}
                              className="min-h-[64px] text-xs"
                              spellCheck={false}
                            />
                          </div>
                          <div>
                            <span className="text-[10px] text-muted-foreground block mb-1">Common patterns (Search &amp; Redact)</span>
                            <div className="grid grid-cols-2 gap-1.5">
                              {REDACT_PATTERN_LIST.map((p) => (
                                <label key={p.id} className="flex items-center gap-2 border border-border/40 px-2 py-1.5 cursor-pointer hover:bg-muted/40 transition-colors">
                                  <Checkbox
                                    checked={patternSel[p.id] === true}
                                    onCheckedChange={(v) => setPatternSel((s) => ({ ...s, [p.id]: v === true }))}
                                    aria-label={`Mark every ${p.label.toLowerCase()}`}
                                  />
                                  <span className="text-xs font-medium text-foreground">{p.label}</span>
                                </label>
                              ))}
                            </div>
                          </div>
                          <div>
                            <label htmlFor="redact-regex" className="text-[10px] text-muted-foreground block mb-1">Your own regular expression — every match is marked</label>
                            <Input
                              id="redact-regex"
                              type="text"
                              value={regexText}
                              onChange={(e) => setRegexText(e.target.value)}
                              placeholder="e.g. \d{3}-\d{2}-\d{4}"
                              className="h-9 text-xs font-mono"
                              autoComplete="off"
                              spellCheck={false}
                            />
                            <div className="mt-1.5 flex flex-wrap items-center gap-2">
                              <span className="text-[10px] text-muted-foreground shrink-0">Keep only matches whose checksum is valid:</span>
                              <Select value={regexValidate} onValueChange={(v) => setRegexValidate(v as 'none' | 'luhn' | 'mod97' | 'iban')}>
                                <SelectTrigger id="redact-regex-validate" aria-label="Checksum check for regex matches" className="h-8 text-xs w-[160px]">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="none">No checksum check</SelectItem>
                                  <SelectItem value="luhn">Luhn (credit cards)</SelectItem>
                                  <SelectItem value="mod97">Mod 97</SelectItem>
                                  <SelectItem value="iban">IBAN</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                            <p className="text-[10px] text-muted-foreground mt-1 leading-snug">Start the expression with (?i) to ignore capital letters. Empty matches are refused.</p>
                          </div>
                          <label className="flex items-center gap-2 border border-border/40 px-3 py-2 cursor-pointer hover:bg-muted/40 transition-colors">
                            <Checkbox checked={wholePages} onCheckedChange={(v) => setWholePages(v === true)} aria-label="Mark whole pages" />
                            <span className="text-xs font-medium text-foreground">Mark whole pages (cover each page in the range)</span>
                          </label>
                        </div>
                      </div>

                      {/* Add redaction box — bordered section */}
                      <div className="py-4 px-3 -mx-1">
                        <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block mb-2">Add redaction box</span>
                        <div className="grid grid-cols-5 gap-1.5">
                          <div>
                            <label htmlFor="new-rect-page" className="text-[10px] text-muted-foreground block mb-0.5">Page</label>
                            <Input
                              id="new-rect-page"
                              type="number"
                              min={1}
                              max={numPages ?? undefined}
                              value={newRect.page}
                              onChange={(e) => setNewRect((r) => ({ ...r, page: e.target.value }))}
                              className="h-9 text-xs"
                            />
                          </div>
                          <div>
                            <label htmlFor="new-rect-x" className="text-[10px] text-muted-foreground block mb-0.5">X</label>
                            <Input
                              id="new-rect-x"
                              type="number"
                              min={0}
                              value={newRect.x}
                              onChange={(e) => setNewRect((r) => ({ ...r, x: e.target.value }))}
                              className="h-9 text-xs"
                            />
                          </div>
                          <div>
                            <label htmlFor="new-rect-y" className="text-[10px] text-muted-foreground block mb-0.5">Y</label>
                            <Input
                              id="new-rect-y"
                              type="number"
                              min={0}
                              value={newRect.y}
                              onChange={(e) => setNewRect((r) => ({ ...r, y: e.target.value }))}
                              className="h-9 text-xs"
                            />
                          </div>
                          <div>
                            <label htmlFor="new-rect-w" className="text-[10px] text-muted-foreground block mb-0.5">W</label>
                            <Input
                              id="new-rect-w"
                              type="number"
                              min={1}
                              value={newRect.w}
                              onChange={(e) => setNewRect((r) => ({ ...r, w: e.target.value }))}
                              className="h-9 text-xs"
                            />
                          </div>
                          <div>
                            <label htmlFor="new-rect-h" className="text-[10px] text-muted-foreground block mb-0.5">H</label>
                            <Input
                              id="new-rect-h"
                              type="number"
                              min={1}
                              value={newRect.h}
                              onChange={(e) => setNewRect((r) => ({ ...r, h: e.target.value }))}
                              className="h-9 text-xs"
                            />
                          </div>
                        </div>
                        <p className="text-[10px] text-muted-foreground mt-1.5 leading-snug">
                          All values in points (1 pt = 1/72 inch). X/Y from bottom-left. Tip: drag on the page preview to draw a box instead of typing numbers.
                        </p>
                        <div className="mt-2 flex flex-wrap items-center gap-2">
                          <PdfAddButton label="Add redaction box" onClick={handleAddManualRect} />
                          <button
                            type="button"
                            onClick={handleClearAllManual}
                            disabled={manualRects.length === 0}
                            className="inline-flex items-center justify-center gap-1.5 border border-border bg-background px-3 py-2 text-xs font-semibold text-foreground hover:bg-muted disabled:opacity-50 disabled:pointer-events-none transition-colors"
                          >
                            <Eraser className="h-3.5 w-3.5" /> Clear all
                          </button>
                        </div>
                      </div>

                      {/* Box appearance — bordered section (PDFCraft overlay / code_set / fill) */}
                      <div className="border-b border-border/70 py-4 px-3 -mx-1">
                        <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block mb-2">Box appearance</span>
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label htmlFor="redact-fill" className="text-[10px] text-muted-foreground block mb-0.5">Box color</label>
                            <Select value={fillHex} onValueChange={(v) => setFillHex(v)}>
                              <SelectTrigger id="redact-fill" aria-label="Redaction box color" className="h-9 text-xs w-full">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="#000000">Black</SelectItem>
                                <SelectItem value="#ffffff">White</SelectItem>
                                <SelectItem value="#4b5563">Gray</SelectItem>
                                <SelectItem value="#7f1d1d">Dark red</SelectItem>
                                <SelectItem value="#1e3a8a">Dark blue</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          <div>
                            <label htmlFor="redact-overlay" className="text-[10px] text-muted-foreground block mb-0.5">Text on the box (optional)</label>
                            <Input
                              id="redact-overlay"
                              type="text"
                              value={overlayText}
                              onChange={(e) => setOverlayText(e.target.value)}
                              placeholder="e.g. REDACTED"
                              className="h-9 text-xs"
                              autoComplete="off"
                            />
                          </div>
                        </div>
                        <div className="mt-2">
                          <label htmlFor="redact-codeset" className="text-[10px] text-muted-foreground block mb-0.5">Redaction codes (optional)</label>
                          <Select value={codeSet} onValueChange={(v) => setCodeSet(v as 'none' | 'foia' | 'privacy-act')}>
                            <SelectTrigger id="redact-codeset" aria-label="Redaction code set" className="h-9 text-xs w-full">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="none">No code set</SelectItem>
                              <SelectItem value="foia">U.S. FOIA</SelectItem>
                              <SelectItem value="privacy-act">U.S. Privacy Act</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        {selectedCodeSet && (
                          <div className="mt-2 grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                            {selectedCodeSet.codes.map((c) => (
                              <label key={c} className="flex items-center gap-1.5 border border-border/40 px-2 py-1 cursor-pointer hover:bg-muted/40 transition-colors">
                                <Checkbox
                                  checked={pickedCodes.includes(c)}
                                  onCheckedChange={(v) => setPickedCodes((s) => (v === true ? (s.includes(c) ? s : [...s, c]) : s.filter((x) => x !== c)))}
                                  aria-label={`Use code ${c}`}
                                />
                                <span className="text-[11px] font-mono text-foreground">{c}</span>
                              </label>
                            ))}
                          </div>
                        )}
                        <p className="text-[10px] text-muted-foreground mt-1.5 leading-snug">
                          Picked codes are drawn on the box when the text above is empty, joined like "(b)(6), (b)(7)(C)".
                        </p>
                      </div>

                      {/* Error */}
                      {error && !isProcessing && (
                        <div className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg px-3 py-2">
                          {error}
                        </div>
                      )}
                    </div>
                  }
                  actionLabel="Apply Redaction"
                  onAction={handleRedact}
                  isProcessing={isProcessing}
                  actionDisabled={!pdfFile || (!redactHasFinder && manualRects.length === 0)}
                  progress={isProcessing ? progress : null}
                  actionHint={isProcessing && progressLabel ? progressLabel : 'True redaction — every redacted page is flattened, so the text under the box is physically removed'}
                  />
                  {error && !isProcessing && (
                    <div className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg px-3 py-2">
                      {error}
                    </div>
                  )}
                  </div>
                </div>
              )}

              {/* ── Mobile-only settings drawer controls (Redact PDF tool — desktop lg+ uses inline sidebar, untouched) ──
                  GATED: only rendered while the split-view workspace exists (file uploaded, no result yet). */}
              {pdfFile && !resultBlobUrl && (
                <>
                  <div
                    ref={backdropRef}
                    className="pdf-drawer-backdrop lg:hidden fixed inset-0 top-[57px] z-[180] bg-black/45"
                    style={{ display: settingsOpen ? 'block' : 'none' }}
                    onClick={closeSettingsNow}
                    aria-hidden="true"
                  />
                  <button
                    ref={closeBtnRef}
                    type="button"
                    onClick={closeSettingsNow}
                    className="lg:hidden fixed top-[68px] right-3 z-[200] inline-flex h-9 w-9 items-center justify-center rounded-full bg-card/95 dark:bg-slate-800/95 text-foreground dark:text-slate-200 shadow-lg border border-border dark:border-slate-700"
                    style={{ display: settingsOpen ? 'inline-flex' : 'none' }}
                    aria-label="Close settings panel"
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18M6 6l12 12" /></svg>
                  </button>
                  <button
                    type="button"
                    onClick={openSettingsNow}
                    aria-expanded={settingsOpen}
                    aria-label="Open settings panel"
                    className="lg:hidden fixed bottom-24 right-4 z-[80] inline-flex h-11 items-center gap-2 rounded-full bg-primary pl-4 pr-5 text-sm font-bold text-primary-foreground shadow-[3px_3px_0_0_rgba(25,28,35,0.5)] active:scale-95 transition-transform"
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><line x1="4" y1="6" x2="20" y2="6" /><circle cx="9" cy="6" r="2.2" /><line x1="4" y1="12" x2="20" y2="12" /><circle cx="15" cy="12" r="2.2" /><line x1="4" y1="18" x2="20" y2="18" /><circle cx="7" cy="18" r="2.2" /></svg>
                    Settings
                  </button>
                </>
              )}
          </div>
        </section>


        {!pdfFile && (<>
          {/* Demo image — clean text-free illustration with SEO microdata */}
          <ToolDemoImage
          src="/images/pdf-tools/pdf-redact.webp"
          alt="Free online PDF redaction tool illustration showing a document with black redaction bars over text lines"
          ariaLabel="pdf-redact illustration"
          eager={false}
          />
        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 4: FEATURES
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Why Choose Us</div>
              <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                The Best Free PDF Redaction Tool
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                Find every match, black out every box, see the count before you download. No signup, no watermark, no limits. 100% browser-based.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              {FEATURE_CARDS.map((card) => {
                const Icon = card.icon;
                return (
                  <Card key={card.title} className="border-border/40 hover:border-border/80 transition-all">
                    <CardContent className="p-3 sm:p-5">
                      <div className={`inline-flex h-9 w-9 sm:h-11 sm:w-11 items-center justify-center rounded-lg bg-gradient-to-br ${card.color} text-white shadow-sm mb-2 sm:mb-3`}>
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

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 5: HOW IT WORKS
            ═══════════════════════════════════════════════════════════════════ */}
        <section id="how-it-works" className="bg-muted/20 scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">How It Works</div>
              <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                Redact a PDF in 3 Steps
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

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 6: USE CASES
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Use Cases</div>
              <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                Black Out Text for Every Job
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                From contracts to invoices — hide the text you do not want anyone to see.
              </p>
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
                          <p className="text-[10px] sm:text-[11px] text-muted-foreground leading-relaxed mt-1">{uc.desc}</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 7.5: A-TO-Z GUIDE (long-form SEO content)
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-muted/20 scroll-mt-14" aria-label="Complete guide to redacting sensitive text in a PDF">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="max-w-4xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                  Complete Guide
                </div>
                <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                  PDF Redact: The Complete A-to-Z Guide
                </h2>
                <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                  Everything you need to know about redacting a PDF — finding text by keyword, drawing black boxes, match options, and how to hide sensitive info before sharing.
                </p>
              </div>

              <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-bold prose-headings:tracking-[-0.03em] prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-li:text-muted-foreground prose-li:leading-relaxed prose-strong:text-foreground">

                <h3>What Is a PDF Redact Tool?</h3>
                <p>
                  A <strong>PDF Redact tool</strong> lets you type a keyword or phrase, and the
                  tool searches every page of your PDF for matches and draws a solid black
                  rectangle over every match. The text is hidden behind a black box on every
                  page. You download the new PDF and the matches are no longer visible to
                  anyone who opens the file.
                </p>
                <p>
                  Think of it as a black marker pen for digital text. You tell the tool which
                  word or phrase to hide, and it covers every occurrence with a black box. The
                  page content stays in place — only the matching text is covered. Perfect for
                  hiding names, phone numbers, account numbers, or any sensitive info before
                  you share the file.
                </p>
                <p>
                  This tool covers text visually. The text itself is still inside the PDF
                  file, but it is hidden behind a black rectangle. Anyone with a PDF editor
                  could move or delete the boxes and the text would show again. For true
                  redaction that removes the text data from the file, use Adobe Acrobat. This
                  tool is the easy, free way to visually hide text in a PDF for everyday
                  sharing.
                </p>

                <h3>Why Use Our Free PDF Redact Tool?</h3>
                <p>Here are five reasons people pick our tool:</p>
                <ul>
                  <li>
                    <strong>Find every match.</strong> Type a word or phrase. The tool
                    searches every page of the PDF and finds every match. See the total count
                    before you redact so you know exactly how many boxes will be drawn.
                  </li>
                  <li>
                    <strong>Solid black boxes.</strong> Every match is covered with a solid
                    black rectangle that fully hides the text. No see-through gaps, no faint
                    outlines, no leaking of the underlying characters.
                  </li>
                  <li>
                    <strong>Case-sensitive and whole-word.</strong> Turn on case-sensitive to
                    match exact case. Turn on whole-word to match only full words. Combine
                    both for precise redaction that does not over-cover or miss variants.
                  </li>
                  <li>
                    <strong>100% browser-based.</strong> The pdf.js library finds the text,
                    and pdf-lib draws the boxes. No upload, no signup, no server. Your file
                    stays on your device.
                  </li>
                  <li>
                    <strong>Free and unlimited.</strong> Redact one PDF or a hundred. No
                    watermarks, no daily limits, no hidden fees. The tool is free forever.
                  </li>
                </ul>

                <h3>How PDF Redaction Works: A Simple Explanation</h3>
                <p>
                  Behind the screen, the tool uses two open-source JavaScript libraries. The
                  <strong>pdf.js</strong> library reads the text on every page of your PDF
                  and finds every match for your keyword, with the exact position and size of
                  each text item. The <strong>pdf-lib</strong> library then loads the same PDF
                  and draws a solid black rectangle on top of every match.
                </p>
                <p>
                  When you click Find and Redact, pdf.js walks through every page, extracts
                  the text items, and matches your keyword with the case and word options you
                  picked. For each match, it records the page index and the X, Y, width, and
                  height of the text. Then pdf-lib loads the PDF, walks through the matches,
                  and calls <code>page.drawRectangle()</code> for each one with a solid black
                  fill color and a small padding around the text to make sure it is fully
                  covered.
                </p>
                <p>
                  After every box is drawn, the tool saves the PDFDocument as a fresh file
                  you can download. The original PDF on your device is never modified. The new
                  file is a separate copy with the matching text covered by solid black
                  rectangles on every page.
                </p>

                <h3>Step-by-Step: Using the PDF Redact Tool</h3>
                <p>Follow these four steps to redact text in any PDF:</p>
                <ol>
                  <li>
                    <strong>Upload your PDF.</strong> Click the drop zone, drag a file onto
                    it, or paste from your clipboard. The tool reads the file with pdf.js.
                    Your file stays on your device. Scanned PDFs need OCR first.
                  </li>
                  <li>
                    <strong>Type the keyword.</strong> Type the word or phrase you want to
                    redact. Turn on case-sensitive if you need exact case. Turn on
                    whole-word if you need only full words. See the total match count before
                    you commit.
                  </li>
                  <li>
                    <strong>Review the match count.</strong> The tool shows how many matches
                    were found on every page. Make sure the count is right. If it is zero,
                    check your spelling, toggle case-sensitive, or confirm the PDF has a text
                    layer.
                  </li>
                  <li>
                    <strong>Click Find and Redact.</strong> The tool draws a solid black
                    rectangle over every match. Click Download to save the redacted PDF. The
                    original on your device stays untouched.
                  </li>
                </ol>

                <h3>Real-World Examples of Redacting a PDF</h3>
                <p>Here are three real jobs where a Redact tool saves the day:</p>
                <ul>
                  <li>
                    <strong>Hide names in a contract.</strong> A lawyer needs to share a
                    10-page contract with a third party but wants to hide the names of the
                    parties. They upload the PDF, type each name in turn, click Find and
                    Redact, and download. Every occurrence of each name is covered by a black
                    box.
                  </li>
                  <li>
                    <strong>Redact account numbers in a statement.</strong> An accountant
                    needs to share a bank statement PDF with a vendor but wants to hide the
                    account number. They upload the PDF, type the account number, click Find
                    and Redact, and download. Every occurrence of the account number is
                    covered.
                  </li>
                  <li>
                    <strong>Hide pricing in a report.</strong> A consultant shares a
                    competitor analysis report with a client but wants to hide the price
                    figures. They upload the PDF, type the dollar amounts in turn, click Find
                    and Redact, and download. The pricing is hidden throughout the document.
                  </li>
                </ul>

                <h3>Who Uses a PDF Redact Tool? Industries and Roles</h3>
                <p>Lots of people need to hide sensitive info in a PDF before they share it. Here are five common groups:</p>
                <ul>
                  <li>
                    <strong>Legal — contracts and briefs.</strong> Lawyers hide party names,
                    settlement amounts, and privileged info in contracts and briefs before
                    they file or share the PDF with opposing counsel or third parties.
                  </li>
                  <li>
                    <strong>Healthcare — medical records.</strong> Doctors and clinics hide
                    patient names, dates of birth, and IDs in medical records before they
                    share the PDF with researchers or external partners.
                  </li>
                  <li>
                    <strong>Finance — statements and invoices.</strong> Accountants hide
                    account numbers, salary figures, and pricing in financial statements and
                    invoices before they share the PDF with vendors or auditors.
                  </li>
                  <li>
                    <strong>HR — resumes and reviews.</strong> HR teams hide candidate names
                    and personal info in resumes, and hide employee names in performance
                    reviews before they share the PDF with external reviewers.
                  </li>
                  <li>
                    <strong>Business — reports and proposals.</strong> Consultants hide
                    pricing, vendor names, and internal notes in reports and proposals before
                    they share the PDF with clients or partners. Easy privacy cleanup.
                  </li>
                </ul>

                <h3>PDF Redact Glossary: Key Terms Explained</h3>
                <p>These six words show up a lot when people talk about redacting a PDF. Here is what each one means:</p>
                <dl>
                  <div>
                    <dt><strong>Redact</strong></dt>
                    <dd>Hide text in a document by covering it with a solid black rectangle.
                    The text is still inside the file but is no longer visible to anyone who
                    opens the PDF.</dd>
                  </div>
                  <div>
                    <dt><strong>Keyword</strong></dt>
                    <dd>The word or phrase the tool searches for on every page. Every match
                    gets a black box drawn on top. Type a single word, a name, or a longer
                    phrase.</dd>
                  </div>
                  <div>
                    <dt><strong>Case-Sensitive</strong></dt>
                    <dd>A match option that requires exact case. Without it, the tool is
                    case-insensitive and finds John, JOHN, and john. With it, only the
                    exact case you typed is matched.</dd>
                  </div>
                  <div>
                    <dt><strong>Whole-Word</strong></dt>
                    <dd>A match option that requires the keyword to be a full word, not part
                    of a larger word. Without it, john matches Johnson. With it, john only
                    matches the standalone word john.</dd>
                  </div>
                  <div>
                    <dt><strong>Text Layer</strong></dt>
                    <dd>The searchable text inside a real PDF, as opposed to a scanned PDF
                    which is just photos of pages. The Redact tool needs a text layer to find
                    matches. Run OCR first if your PDF is scanned.</dd>
                  </div>
                  <div>
                    <dt><strong>Visual Redaction</strong></dt>
                    <dd>Covering text with a black rectangle without removing the text data
                    from the file. Different from true redaction, which removes the text
                    data entirely. This tool does visual redaction.</dd>
                  </div>
                </dl>

                <h3>Tips for Getting the Best Results</h3>
                <p>Follow these five tips and your redacted PDF will hide every match cleanly:</p>
                <ul>
                  <li>
                    <strong>Use whole-word for names.</strong> If you redact John, turn on
                    whole-word so you do not accidentally cover Johnson or Johnny too. The
                    box only lands on the exact name you typed.
                  </li>
                  <li>
                    <strong>Use case-sensitive for precise matches.</strong> If your keyword
                    is a common word that could appear in many contexts, turn on
                    case-sensitive to match only the exact case you want hidden.
                  </li>
                  <li>
                    <strong>Redact one keyword at a time.</strong> Run the tool once for each
                    keyword. Each run adds more black boxes. The result is the cumulative
                    redaction across all keywords.
                  </li>
                  <li>
                    <strong>Run OCR on scanned PDFs first.</strong> If your PDF is just photos
                    of pages, the Redact tool finds no matches. Run an OCR tool first to add a
                    text layer, then redact the result.
                  </li>
                  <li>
                    <strong>Test on a small keyword first.</strong> Run the tool on a single
                    keyword, check the match count and the result, then run it on more
                    keywords. Faster than redoing a 10-keyword redaction.
                  </li>
                </ul>

                <h3>Common Mistakes to Avoid</h3>
                <p>These four mistakes cause most redaction problems:</p>
                <ul>
                  <li>
                    <strong>Expecting true data removal.</strong> This tool covers text
                    visually. The text data is still inside the PDF file. Anyone with a PDF
                    editor can move or delete the black boxes and the text shows again. Use
                    Adobe Acrobat for true data-removal redaction.
                  </li>
                  <li>
                    <strong>Forgetting to use whole-word.</strong> If you redact John
                    without whole-word, you also cover Johnson, Johnny, and any other word
                    containing john. Always turn on whole-word for names.
                  </li>
                  <li>
                    <strong>Redacting a scanned PDF.</strong> Scanned PDFs are photos, not
                    text. The tool finds no matches. Run an OCR tool first to add a text
                    layer, then redact the result.
                  </li>
                  <li>
                    <strong>Forgetting to download.</strong> The match count you see is a
                    preview. The black boxes are only drawn when you click Find and Redact.
                    Always click the button and download before you close the tab.
                  </li>
                </ul>

                <h3>PDF Redact vs Other PDF Tools</h3>
                <p>
                  A <strong>PDF Watermark tool</strong> stamps one big piece of text on every
                  page. It does not search for or hide existing text. Use Watermark to add
                  DRAFT or CONFIDENTIAL stamps. Use Redact to hide existing sensitive text on
                  the page.
                </p>
                <p>
                  A <strong>PDF Metadata Viewer</strong> edits the file info panel — title,
                  author, subject, keywords. It does not touch page content. Use the
                  Metadata Viewer to clean file info, and use Redact to hide text on the
                  pages. Most privacy cleanups use both tools together.
                </p>
                <p>
                  The <strong>PDF Redact</strong> tool is the right pick when you need to
                  hide specific words or phrases in the page content of a PDF. Most users
                  keep Redact, Watermark, and the Metadata Viewer bookmarked and pick the
                  one that matches the job. For maximum privacy, run all three on the same
                  PDF before you share it.
                </p>

                <h3>Ready to Redact Your PDF?</h3>
                <p>
                  You now know what a PDF Redact tool is, how it works, who uses it, and what
                  mistakes to avoid. The next step is to try it yourself. Open the tool above,
                  upload your PDF, type the keyword you want to hide, pick case-sensitive or
                  whole-word if you need them, and click Find and Redact. In a few seconds
                  you will have a new PDF with every match covered by a solid black box. It
                  is free, private, and runs fully inside your browser.
                </p>
                <p>
                  <a href="#tool">Jump back to the PDF Redact tool above ↑</a>
                </p>

              </article>
            </div>
          </div>
        </section>

        {/* ════════════════════════════════════════════════════════════════════════
            SECTION 6.5: RELATED PDF TOOLS (A-Z of all other PDF tools)
            ════════════════════════════════════════════════════════════════════════ */}
        <RelatedPdfTools currentHref="/pdf-redact/" />

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 7: FAQ
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 pt-8 sm:pt-12 pb-0 sm:pb-0">
            <div className="max-w-3xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">FAQ</div>
                <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                  Common Questions
                </h2>
              </div>
              <div className="space-y-2">
                {FAQ_ITEMS.map((item, i) => (
                  <details key={i} className="group rounded-lg border border-border/40 bg-card p-3 sm:p-4 hover:border-border/80 transition-colors">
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

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 8: FINAL CTA
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="relative scroll-clip bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12 text-center">
            <h2 className="text-lg sm:text-2xl font-bold text-white mb-2">
              Ready to Black Out Text in Your PDF?
            </h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Free, no signup, no watermark. Find every match. Black out every box. See the count before you download. 100% browser-based.
            </p>
            <a
              href="#tool"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline"
            >
              <EyeOff className="h-4 w-4" /> Start Now
              <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </a>
            <div className="mt-4 text-[10px] sm:text-[11px] text-white/50">
              More free PDF tools —{' '}
              <a href="/pdf-compare/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Compare</a>{' · '}
              <a href="/pdf-watermark/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Watermark</a>{' · '}
              <a href="/pdf-protect/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Protect</a>{' · '}
              <a href="/pdf-merger/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Merger</a>{' · '}
              <a href="/pdf-splitter/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Splitter</a>
            </div>
          </div>
        </section>

        <PremiumFooter />
        </>)}
      </div>
    </ContentPageShell>
  );
}
