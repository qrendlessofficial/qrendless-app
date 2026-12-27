import type { Metadata } from 'next';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Code2,
  ArrowRight,
  ShieldCheck,
  Terminal,
  BookOpen,
  Globe,
  Lock,
  AlertCircle,
  Zap,
} from '@/components/shared/sprite-icons';
import { ContentPageHeader } from '@/components/shared/ContentPageShell';
import PremiumFooter from '@/components/shared/PremiumFooter';
import ApiTryIt from './ApiTryIt';

// ─── Developer API documentation ─────────────────────────────────────────────
// Documents the REAL, live public endpoint implemented in functions/api/qr.ts
// (Cloudflare Pages Function) and promoted by /blog/free-qr-code-api-developers/.
// Every parameter, default, limit and error below was verified against the
// implementation and against live production responses (200 image responses for
// valid requests, 400 JSON errors for invalid ones). Same URL, same robots
// directives — only the placeholder content was replaced with real docs.

export const metadata: Metadata = {
  title: 'QR Code API — Free Developer Documentation | QREndless',
  description: 'Free QR code API: GET /api/qr/ returns PNG, JPG, SVG or PDF from any text. No signup, no API key, 60 requests/min, CORS-enabled. Full parameters, code samples and error reference.',
  robots: { index: true, follow: true },
  alternates: {
    canonical: 'https://qrendless.pro/api-docs/',
    languages: {
      'en': 'https://qrendless.pro/api-docs/',
      'x-default': 'https://qrendless.pro/api-docs/',
    },
  },
  openGraph: {
    title: 'QR Code API — Free Developer Documentation | QREndless',
    description: 'Free QR code API: GET /api/qr/ returns PNG, JPG, SVG or PDF from any text. No signup, no API key, 60 requests/min, CORS-enabled.',
    url: 'https://qrendless.pro/api-docs/',
    siteName: 'QREndless — Free Online Tools',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'QR Code API — Free Developer Documentation | QREndless',
    description: 'Free QR code API: GET /api/qr/ returns PNG, JPG, SVG or PDF from any text. No signup, no API key, 60 requests/min, CORS-enabled.',
  },
};

const PARAMS: Array<{ name: string; required: boolean; def: string; range: string; desc: string }> = [
  { name: 'data', required: true, def: '—', range: '1–2,000 characters', desc: 'The text to encode: a URL, WiFi string, vCard, UPI URI, email, phone number, or any other text. The QR code stores exactly these bytes.' },
  { name: 'format', required: false, def: 'png', range: 'png | jpg | svg | pdf', desc: 'Response image format. jpeg is accepted as an alias for jpg. Any other value returns HTTP 400 with the list of allowed formats.' },
  { name: 'size', required: false, def: '256', range: '64–1024 (integer)', desc: 'Longest-side target of the image in pixels. The actual output snaps to the nearest multiple of the QR module grid, so the returned image is crisp, never stretched.' },
  { name: 'margin', required: false, def: '4', range: '0–10 (integer)', desc: 'Quiet zone around the code, in modules. The default 4 is what most phone cameras expect; margin=0 can make scanning harder in low light.' },
  { name: 'ecc', required: false, def: 'M', range: 'L | M | Q | H', desc: 'Error correction level. L tolerates 7% damage, M 15%, Q 25%, H 30%. Higher levels produce a denser pattern but survive scratches, dirt and print wear better.' },
  { name: 'transparent', required: false, def: 'false', range: 'true', desc: 'Renders the background fully transparent. Only applies to png and svg; jpg and pdf always use a white background.' },
];

const ERRORS: Array<{ code: string; cause: string; fix: string }> = [
  { code: '400', cause: 'Missing data parameter, data longer than 2,000 characters, invalid format, size or margin outside the allowed range.', fix: 'Read the JSON body — its error field explains exactly which parameter to fix.' },
  { code: '429', cause: 'More than 60 requests in a 60-second window from the same IP address.', fix: 'Wait for the number of seconds in the Retry-After header, then retry. The window resets automatically; there is no ban.' },
  { code: '500', cause: 'QR generation failed on the server for an unexpected reason.', fix: 'Retry the same request. If it persists, reduce data length or lower the error correction level, then report it via the contact page.' },
];

function SectionHeading({ icon: Icon, id, children }: { icon: React.ComponentType<{ className?: string }>; id: string; children: React.ReactNode }) {
  return (
    <h2 id={id} className="scroll-mt-24 flex items-center gap-2 text-xl sm:text-2xl font-bold tracking-[-0.02em] text-foreground pt-4">
      <Icon className="h-5 w-5 text-primary" />
      {children}
    </h2>
  );
}

function CodeBlock({ children }: { children: string }) {
  return (
    <pre className="overflow-x-auto rounded-lg bg-muted/60 border border-border/60 p-3 sm:p-4 text-[11px] sm:text-xs font-mono text-foreground leading-relaxed">
      <code>{children}</code>
    </pre>
  );
}

export default function ApiDocsPage() {
  return (
    <div className="min-h-dvh flex flex-col bg-background text-foreground">
      <ContentPageHeader />
      <main className="flex-1">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 py-6 sm:py-10">
          <Link href="/" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors mb-6">
            Back to Home
          </Link>

          {/* ── Hero ─────────────────────────────────────────────────── */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Badge variant="secondary" className="gap-1.5">
                <Zap className="h-3 w-3" />
                Live
              </Badge>
              <Badge variant="outline">Free</Badge>
              <Badge variant="outline">No API key</Badge>
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-[-0.03em]">
              QREndless QR Code API
            </h1>
            <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
              A free, stateless HTTP endpoint that turns any text into a ready-to-use QR code image
              in PNG, JPG, SVG, or PDF. One GET request, no signup, no API key, no credit card.
              Embed it in a plain <code className="font-mono text-xs bg-muted/60 px-1 py-0.5 rounded">&lt;img&gt;</code> tag,
              call it from curl, Python, PHP, or any language that can open a URL. Everything on
              this page is verified against the live endpoint.
            </p>
            <CodeBlock>{`GET https://qrendless.pro/api/qr/?data=YOUR_TEXT&format=png`}</CodeBlock>
            <div className="flex flex-col sm:flex-row gap-3">
              <Button asChild className="gap-1.5">
                <a href="https://qrendless.pro/api/qr/?data=https%3A%2F%2Fqrendless.pro&format=png&size=256" target="_blank" rel="noopener noreferrer">
                  Open a live example
                  <ArrowRight className="h-4 w-4" />
                </a>
              </Button>
              <Button asChild variant="outline" className="gap-1.5">
                <Link href="/qr-generator/">
                  Prefer a visual tool? QR Generator
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            </div>
          </div>

          {/* ── Live playground ──────────────────────────────────────── */}
          <div className="mt-10 space-y-4">
            <SectionHeading icon={Code2} id="playground">Try it live</SectionHeading>
            <p className="text-sm text-muted-foreground leading-relaxed">
              This playground fires real requests against the endpoint. Change any setting and the
              request URL below updates instantly — copy it into your code exactly as shown.
            </p>
            <ApiTryIt />
          </div>

          {/* ── Parameters ───────────────────────────────────────────── */}
          <div className="mt-10 space-y-4">
            <SectionHeading icon={BookOpen} id="parameters">Parameters</SectionHeading>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Six parameters, one required. Invalid values never produce a broken image — the API
              answers with a precise HTTP 400 message instead.
            </p>
            <div className="overflow-x-auto rounded-xl border border-border">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/40">
                    <TableHead className="font-semibold">Parameter</TableHead>
                    <TableHead className="font-semibold">Required</TableHead>
                    <TableHead className="font-semibold">Default</TableHead>
                    <TableHead className="font-semibold">Allowed range</TableHead>
                    <TableHead className="font-semibold min-w-[220px]">What it does</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {PARAMS.map((p) => (
                    <TableRow key={p.name}>
                      <TableCell className="font-mono text-xs font-semibold">{p.name}</TableCell>
                      <TableCell>{p.required ? 'Yes' : 'No'}</TableCell>
                      <TableCell className="font-mono text-xs">{p.def}</TableCell>
                      <TableCell className="text-xs">{p.range}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">{p.desc}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>

          {/* ── Formats ──────────────────────────────────────────────── */}
          <div className="mt-10 space-y-4">
            <SectionHeading icon={Globe} id="formats">Response formats</SectionHeading>
            <ul className="space-y-3 text-sm text-muted-foreground leading-relaxed list-disc pl-5">
              <li><strong className="text-foreground">PNG</strong> — the default. Works everywhere, on every device and app, and supports a transparent background for colored designs.</li>
              <li><strong className="text-foreground">JPG</strong> — smaller files that load faster on web pages. No transparency; the background is white.</li>
              <li><strong className="text-foreground">SVG</strong> — vector output that scales from a business card to a billboard with zero quality loss. Ideal for print workflows.</li>
              <li><strong className="text-foreground">PDF</strong> — a print-ready A4 page with the code centered. Hand the file straight to a printer for flyers, menus, and posters.</li>
            </ul>
            <CodeBlock>{`curl "https://qrendless.pro/api/qr/?data=https://example.com" -o qr.png
curl "https://qrendless.pro/api/qr/?data=https://example.com&format=svg" -o qr.svg
curl "https://qrendless.pro/api/qr/?data=https://example.com&format=pdf" -o qr.pdf`}</CodeBlock>
          </div>

          {/* ── Code samples ─────────────────────────────────────────── */}
          <div className="mt-10 space-y-4">
            <SectionHeading icon={Terminal} id="samples">Code samples</SectionHeading>
            <div className="space-y-5">
              <div className="space-y-2">
                <p className="text-sm font-semibold">HTML — embed on any website</p>
                <CodeBlock>{`<img src="https://qrendless.pro/api/qr/?data=https://yoursite.com&size=256"
     alt="Scan to visit our website" width="256" height="256">`}</CodeBlock>
                <p className="text-xs text-muted-foreground">
                  No JavaScript, no server code. Put the URL in the image tag and the QR code renders on any page.
                </p>
              </div>
              <div className="space-y-2">
                <p className="text-sm font-semibold">JavaScript</p>
                <CodeBlock>{`const res = await fetch('https://qrendless.pro/api/qr/?data=hello&format=png');
if (res.ok) {
  const blob = await res.blob();
  document.getElementById('qr').src = URL.createObjectURL(blob);
} else if (res.status === 429) {
  const wait = res.headers.get('Retry-After') || '60';
  console.log('Rate limited. Retry after ' + wait + 's.');
}`}</CodeBlock>
                <p className="text-xs text-muted-foreground">
                  Direct fetch() calls work from qrendless.pro pages. On other sites, the plain image tag above needs no JavaScript at all.
                </p>
              </div>
              <div className="space-y-2">
                <p className="text-sm font-semibold">Python</p>
                <CodeBlock>{`import requests

r = requests.get('https://qrendless.pro/api/qr/', params={
    'data': 'https://example.com',
    'size': 512,
    'format': 'png',
})
r.raise_for_status()
with open('qr.png', 'wb') as f:
    f.write(r.content)`}</CodeBlock>
              </div>
              <div className="space-y-2">
                <p className="text-sm font-semibold">PHP</p>
                <CodeBlock>{`$data = urlencode('https://example.com');
$url = "https://qrendless.pro/api/qr/?data={$data}&size=512&format=png";
header('Content-Type: image/png');
echo file_get_contents($url);`}</CodeBlock>
              </div>
            </div>
          </div>

          {/* ── Any QR type ──────────────────────────────────────────── */}
          <div className="mt-10 space-y-4">
            <SectionHeading icon={Globe} id="any-type">One endpoint for every QR type</SectionHeading>
            <p className="text-sm text-muted-foreground leading-relaxed">
              A QR code does not know what it contains — it stores text, and the scanning app
              decides what to do with it. So there is no per-type endpoint: change the
              <code className="font-mono text-xs bg-muted/60 px-1 py-0.5 rounded mx-1">data</code>
              value and the same URL produces website codes, WiFi join codes, payment codes, and more.
            </p>
            <CodeBlock>{`# Website link
?data=https://example.com

# WiFi (phones offer to join the network on scan)
?data=WIFI:T:WPA;S:MyCafe;P:guest123;;

# UPI payment
?data=upi://pay?pa=shop@upi&am=50

# Email / phone
?data=mailto:hello@example.com
?data=tel:+15551234567`}</CodeBlock>
          </div>

          {/* ── Rate limits ──────────────────────────────────────────── */}
          <div className="mt-10 space-y-4">
            <SectionHeading icon={Zap} id="rate-limits">Rate limits</SectionHeading>
            <p className="text-sm text-muted-foreground leading-relaxed">
              60 requests per minute per IP address, counted in rolling 60-second windows —
              roughly one code per second, which covers blogs, product pages, and event check-ins.
              Exceeding it returns HTTP 429 with a <code className="font-mono text-xs bg-muted/60 px-1 py-0.5 rounded">Retry-After</code> header;
              wait that many seconds and retry. No ban, no suspension, nothing to sign up for.
              Need more throughput? Cache generated images on your own server so repeated requests
              do not count, or spread calls over time.
            </p>
          </div>

          {/* ── Errors ───────────────────────────────────────────────── */}
          <div className="mt-10 space-y-4">
            <SectionHeading icon={AlertCircle} id="errors">Error reference</SectionHeading>
            <div className="overflow-x-auto rounded-xl border border-border">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/40">
                    <TableHead className="font-semibold">Status</TableHead>
                    <TableHead className="font-semibold min-w-[200px]">Why it happens</TableHead>
                    <TableHead className="font-semibold min-w-[200px]">What to do</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {ERRORS.map((e) => (
                    <TableRow key={e.code}>
                      <TableCell className="font-mono text-xs font-semibold">{e.code}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">{e.cause}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">{e.fix}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            <p className="text-xs text-muted-foreground">
              All error bodies are JSON: <code className="font-mono">{`{"error": "..."}`}</code>
            </p>
          </div>

          {/* ── Privacy & security ───────────────────────────────────── */}
          <div className="mt-10 space-y-4">
            <SectionHeading icon={ShieldCheck} id="privacy">Privacy and security</SectionHeading>
            <ul className="space-y-2.5 text-sm text-muted-foreground leading-relaxed list-disc pl-5">
              <li><strong className="text-foreground">Your text is never stored.</strong> The data parameter is used to draw the image, then discarded. Nothing is written to a database, file, or log.</li>
              <li><strong className="text-foreground">Your IP is only counted.</strong> It is used solely for the per-minute rate limit; the counter self-deletes within minutes and is never used for anything else.</li>
              <li><strong className="text-foreground">No cookies, no tracking.</strong> The response sets no cookies and runs no analytics or fingerprinting.</li>
              <li><strong className="text-foreground">Encrypted in transit.</strong> Every request and response travels over HTTPS.</li>
              <li><strong className="text-foreground">Sandboxed runtime.</strong> The endpoint runs on Cloudflare&apos;s edge network inside a V8 isolate — no filesystem access, no shell, no visibility into other users&apos; data.</li>
              <li><strong className="text-foreground">Rate limit cannot be spoofed.</strong> Client identification uses Cloudflare&apos;s cf-connecting-ip header, set by the network itself and not forgeable by callers.</li>
            </ul>
          </div>

          {/* ── Limitations ──────────────────────────────────────────── */}
          <div className="mt-10 space-y-4">
            <SectionHeading icon={Lock} id="limitations">Honest limitations</SectionHeading>
            <ul className="space-y-2.5 text-sm text-muted-foreground leading-relaxed list-disc pl-5">
              <li><strong className="text-foreground">No WebP.</strong> Requesting it returns HTTP 400 with the allowed formats. Get PNG and convert in the browser with canvas.toDataURL(&apos;image/webp&apos;) if you need WebP.</li>
              <li><strong className="text-foreground">Generation only, no scanning.</strong> Cameras live on devices, not servers — for decoding, use the in-browser <Link href="/qr-scanner/" className="text-primary underline underline-offset-2">QR Scanner</Link>.</li>
              <li><strong className="text-foreground">No logo overlays.</strong> Center logos need a canvas — use the in-browser <Link href="/qr-customize/" className="text-primary underline underline-offset-2">QR Customizer</Link>.</li>
              <li><strong className="text-foreground">One code per request.</strong> For batches up to 5,000 codes at once, use the in-browser <Link href="/bulk-qr/" className="text-primary underline underline-offset-2">Bulk QR Generator</Link>.</li>
              <li><strong className="text-foreground">2,000-character data cap</strong> per request; the QR standard itself tops out near 2,953 bytes at the lowest error correction level.</li>
            </ul>
          </div>

          {/* ── FAQ ──────────────────────────────────────────────────── */}
          <div className="mt-10 space-y-4">
            <SectionHeading icon={BookOpen} id="faq">FAQ</SectionHeading>
            <div className="space-y-5">
              <div className="space-y-1.5">
                <h3 className="text-sm font-semibold">Is the API really free?</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">Yes. No paid tier, no credit card, no API key, no attribution requirement. The only limit is 60 requests per minute per IP address.</p>
              </div>
              <div className="space-y-1.5">
                <h3 className="text-sm font-semibold">Can I use it commercially?</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">Yes — production websites, paying customers, printed products, any use within the rate limit. No link-back or registration.</p>
              </div>
              <div className="space-y-1.5">
                <h3 className="text-sm font-semibold">Do you store the text I send?</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">No. It is drawn into the image and discarded. The only record is the anonymous per-IP rate counter, which self-deletes within minutes.</p>
              </div>
              <div className="space-y-1.5">
                <h3 className="text-sm font-semibold">Can I embed it on my website?</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">Yes — a plain image tag works on any site. Direct browser fetch() calls are limited to qrendless.pro pages; server-side calls (curl, Python, PHP) work from anywhere.</p>
              </div>
              <div className="space-y-1.5">
                <h3 className="text-sm font-semibold">Which QR types are supported?</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">All of them. The endpoint encodes any text — URLs, WiFi strings, vCards, UPI URIs, mailto and tel links, plain text. If it can be written as text, it can be encoded.</p>
              </div>
              <div className="space-y-1.5">
                <h3 className="text-sm font-semibold">Are the generated codes accurate?</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">Yes. Every QR type is verified with a decoder so what goes in is exactly what comes back when scanned — including Unicode text and all error correction levels.</p>
              </div>
            </div>
          </div>

          {/* ── Footer CTA ───────────────────────────────────────────── */}
          <div className="mt-10 pt-6 border-t border-border/20 space-y-3">
            <p className="text-sm text-muted-foreground leading-relaxed">
              Found a bug or need a parameter we do not support yet? Tell us on the{' '}
              <Link href="/contact/" className="text-primary underline underline-offset-2">contact page</Link>.
              For the long-form walkthrough, read the{' '}
              <Link href="/blog/free-qr-code-api-developers/" className="text-primary underline underline-offset-2">QR API guide on the blog</Link>.
            </p>
            <p className="text-[11px] text-muted-foreground/50">
              100% free · No signup · No API key · CORS-enabled · Zero data storage
            </p>
          </div>

          <div className="mt-8 pt-6 border-t border-border/20 text-center">
            <p className="text-[11px] text-muted-foreground/40">
              © {new Date().getFullYear()} QREndless by Digital Tools Inc. All rights reserved.
            </p>
          </div>
        </div>
      </main>
      <div className="mt-auto">
        <PremiumFooter />
      </div>
    </div>
  );
}
