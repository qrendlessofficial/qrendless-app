/**
 * QR Generator Type Route — /qr-generator/[category]/[type]
 * v30: Includes AppPageShell so the tool appears when visiting from Google.
 * The SEO content (ToolSeoContent + sections) is hidden via JS when
 * the tool is active (step !== 'choose-type').
 */
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { readFileSync } from 'fs';
import { join } from 'path';
import Link from 'next/link';
import AppPageShell from '@/components/qr/AppPageShell';
import ToolSeoContent from '@/components/shared/ToolSeoContent';
import { buildSeoDescription, buildSeoTitle } from '@/lib/meta-length';

const BASE_URL = 'https://qrendless.pro';

function loadTypeData(): Record<string, any> {
  try {
    const dataPath = join(process.cwd(), 'public', 'type-data.json');
    return JSON.parse(readFileSync(dataPath, 'utf-8'));
  } catch { return {}; }
}

export function generateStaticParams() {
  return Object.keys(loadTypeData()).map(key => {
    const [category, type] = key.split('/');
    return { category, type };
  });
}

export async function generateMetadata({ params }: { params: Promise<{ category: string; type: string }> }): Promise<Metadata> {
  const { category, type } = await params;
  const td = loadTypeData()[`${category}/${type}`];
  if (!td) return { title: 'Type Not Found | QREndless' };

  const n = td.cleanName || td.typeName.replace(/\s+QR$/i, '').trim();
  const a = /^[AEIOUaeiou]/.test(n) ? 'an' : 'a';
  // TASK B: suffixes are droppable — brand/benefit only stay when the result
  // fits ≤60 raw chars; description is sentence-greedy truncated to ≤155.
  const t = buildSeoTitle(`${n} QR Code Generator`, 'Free, No Sign-up');
  const d = buildSeoDescription(
    `Create ${a} ${n} QR code for free. ${td.typeDescription} No sign-up, no watermark, 100% browser-based. Part of ${td.categoryName} QR codes.`
  );
  const u = `${BASE_URL}/qr-generator/${category}/${type}/`;

  return {
    title: t, description: d,
    keywords: [`${n.toLowerCase()} QR code`, `${n.toLowerCase()} QR code generator`, `free ${n.toLowerCase()} QR code`, `create ${n.toLowerCase()} QR code`, `${td.categoryName.toLowerCase()} QR code`, 'free QR code generator', 'no sign-up QR code', 'browser-based QR code'],
    creator: 'QREndless', publisher: 'QREndless',
    robots: { index: true, follow: true, googleBot: { index: true, follow: true, 'max-video-preview': -1, 'max-image-preview': 'large', 'max-snippet': -1 } },
    alternates: { canonical: u, languages: { en: u, 'x-default': u } },
    openGraph: { title: t, description: d, url: u, siteName: 'QREndless — Free Online Tools', type: 'website', locale: 'en_US', images: [{ url: '/og-image.jpg', width: 1200, height: 630, alt: `${n} QR Code Generator — QREndless` }] },
    twitter: { card: 'summary_large_image', title: t, description: d, images: ['/og-image.jpg'] },
  };
}

export default async function QRGeneratorTypePage({ params }: { params: Promise<{ category: string; type: string }> }) {
  const { category, type } = await params;
  const td = loadTypeData()[`${category}/${type}`];
  if (!td) notFound();

  const n = td.cleanName || td.typeName.replace(/\s+QR$/i, '').trim();
  const u = `${BASE_URL}/qr-generator/${category}/${type}/`;
  const a = /^[AEIOUaeiou]/.test(n) ? 'an' : 'a';

  const p = `The ${n} QR code generator on QREndless lets you create a scannable ${n} QR code in seconds — entirely in your browser, with no sign-up, no watermark, and no data ever leaving your device. ${td.typeDescription} This QR code is part of the ${td.categoryName} category.

To create your ${n} QR code, simply fill in the required fields in the form above and the QR image updates in real time. You can then download it as PNG, SVG, PDF, EPS, JPG, WebP, or transparent PNG. Every export is free, instant, and processed locally on your device.

${n} QR codes are static, meaning the encoded data is fixed at generation time and the QR will never expire, never break, and never incur a per-scan fee.`;

  const steps = [
    `Choose the ${n} option from the QR type selector above.`,
    `Fill in the required ${n} details in the form fields — the QR code preview updates instantly.`,
    `Optionally customize the QR appearance using the Customize tool: change colors, add a logo, choose a dot style.`,
    `Test the QR code by scanning it with your phone camera before downloading.`,
    `Click Download and choose your format — PNG, SVG, PDF, or transparent PNG. No sign-up, no watermark.`,
  ];

  const benefits = [
    `100% free ${n.toLowerCase()} QR code generation — no subscription, no credit card`,
    `No sign-up required — generate and download instantly`,
    `Browser-based privacy — your ${n.toLowerCase()} data is processed locally`,
    `Seven export formats — PNG, SVG, PDF, EPS, JPG, WebP, transparent PNG`,
    `Static QR that never expires — works forever with no per-scan cost`,
    `Works offline as a PWA — install and generate ${n.toLowerCase()} QR codes without internet`,
  ];

  const faqs = [
    { q: `Is the ${n} QR code generator really free?`, a: `Yes, 100% free forever. No sign-up, no subscription, no watermark, no per-scan fee.` },
    { q: `Does the ${n} QR code expire?`, a: `No, the ${n} QR code is static and never expires. The data is encoded directly in the image.` },
    { q: `Is my ${n} data private?`, a: `Yes, all ${n.toLowerCase()} QR code generation happens in your browser. Your data is never uploaded to any server.` },
    { q: `What export formats are available?`, a: `PNG, SVG, PDF, EPS, JPG, WebP, and transparent PNG. All free and downloadable instantly.` },
    { q: `What data goes into a ${n} QR code?`, a: `${td.typeDescription}. Fill in the fields above and the encoder builds the payload in the correct format automatically — the preview updates as you type.` },
    { q: `Can I customize how my ${n} QR code looks?`, a: `Yes. Open the Customize tool to choose from 61 dot styles, 46 finder patterns, 25 frame templates, gradient colors, and a logo overlay. The Scannability Score confirms the code stays readable as you design.` },
  ];

  const features = [`Free ${n} QR code`, 'No sign-up required', 'No watermark', '100% browser-based', 'Export PNG, SVG, PDF, EPS', 'Works offline (PWA)'];

  const jl = { '@context': 'https://schema.org', '@type': 'WebApplication', name: `${n} QR Code Generator`, description: td.typeDescription, url: u, applicationCategory: 'UtilityApplication', operatingSystem: 'Any', offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, creator: { '@type': 'Organization', name: 'QREndless', url: BASE_URL } };
  const fjl = { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faqs.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) };
  const hjl = { '@context': 'https://schema.org', '@type': 'HowTo', name: `How to Create a ${n} QR Code`, description: `Step-by-step guide.`, totalTime: 'PT2M', step: steps.map((s, i) => ({ '@type': 'HowToStep', position: i + 1, name: `Step ${i + 1}`, text: s })) };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jl) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(fjl) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(hjl) }} />
      <AppPageShell initialMode="single" initialCategory={td.categoryId} initialType={td.typeId} />
      <div id="tool-seo-content" className="min-h-dvh bg-background">
        {/* Breadcrumb back to category */}
        <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-20 pb-4">
          <nav className="flex items-center gap-2 text-sm text-muted-foreground">
            <Link href="/qr-generator/" className="hover:text-foreground transition-colors">QR Generator</Link>
            <span>/</span>
            <Link href={`/qr-generator/${category}/`} className="hover:text-foreground transition-colors">{td.categoryName}</Link>
            <span>/</span>
            <span className="text-foreground font-medium">{n}</span>
          </nav>
        </div>
        <ToolSeoContent h1={`${n} QR Code Generator`} description={p} features={features} useCases={[]} toolPath={`/qr-generator/${category}/${type}/`} />
        <section className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
          <h2 className="text-xl sm:text-2xl font-bold mb-4">How to Create a {n} QR Code</h2>
          <ol className="space-y-3">
            {steps.map((s, i) => (<li key={i} className="flex gap-3"><span className="flex-shrink-0 w-7 h-7 rounded-full bg-primary text-primary-foreground text-sm font-bold flex items-center justify-center">{i + 1}</span><span className="text-sm sm:text-base text-muted-foreground pt-0.5">{s}</span></li>))}
          </ol>
        </section>
        <section className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-12 border-t">
          <h2 className="text-xl sm:text-2xl font-bold mb-4">{n} QR Code — Key Benefits</h2>
          <ul className="grid sm:grid-cols-2 gap-3">
            {benefits.map((b, i) => (<li key={i} className="flex gap-2 text-sm sm:text-base text-muted-foreground"><span className="text-primary flex-shrink-0">✓</span><span>{b}</span></li>))}
          </ul>
        </section>
        <section className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-12 border-t">
          <h2 className="text-xl sm:text-2xl font-bold mb-4">{n} QR Code — Frequently Asked Questions</h2>
          <div className="space-y-4">
            {faqs.map((f, i) => (<div key={i}><h3 className="font-semibold text-base sm:text-lg mb-1">{f.q}</h3><p className="text-sm sm:text-base text-muted-foreground">{f.a}</p></div>))}
          </div>
        </section>
        {/* AdSense readiness fix #2: data-driven per-type content + real sibling links (additive only) */}
        <section className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-12 border-t">
          <h2 className="text-xl sm:text-2xl font-bold mb-4">About {n} QR Codes</h2>
          <div className="space-y-3 text-sm sm:text-base text-muted-foreground leading-relaxed">
            <p>A {n} QR code is a static QR code: the data ({td.typeDescription.replace(/\.$/, "").toLowerCase()}) is encoded directly into the symbol at generation time. That means the code works forever — no server lookup, no subscription, no per-scan fee — and it keeps scanning even without internet access.</p>
            <p>This generator builds the {n} QR code locally in your browser and updates the preview as you type. Nothing is uploaded, the finished image has no watermark, and you are free to use it commercially or personally. If you want a branded version, the Customize tool adds 61 dot styles, 46 finder patterns, 25 frames, gradient colors, and a logo overlay while keeping the code fully scannable.</p>
          </div>
          <ul className="mt-4 grid sm:grid-cols-2 gap-2 text-sm text-muted-foreground list-disc pl-5">
            <li><strong className="text-foreground">Encoded data:</strong> {td.typeDescription}</li>
            <li><strong className="text-foreground">Category:</strong> {td.categoryName} QR codes</li>
            <li><strong className="text-foreground">Code type:</strong> static — never expires, no per-scan cost</li>
            <li><strong className="text-foreground">Export formats:</strong> PNG, SVG, PDF, EPS, JPG, WebP, transparent PNG</li>
            <li><strong className="text-foreground">Privacy:</strong> 100% local processing — data never leaves your device</li>
            <li><strong className="text-foreground">Offline:</strong> works as an installed PWA without internet</li>
          </ul>
        </section>
        <section className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-12 border-t">
          <h2 className="text-xl sm:text-2xl font-bold mb-4">More {td.categoryName} QR Types</h2>
          <p className="text-sm sm:text-base text-muted-foreground mb-4">Every type below lives in the {td.categoryName} category and has its own free generator page with the same browser-based, no-signup workflow.</p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {Object.entries(loadTypeData())
              .filter(([k, v]) => v.categorySlug === td.categorySlug && k !== `${category}/${type}`)
              .map(([k, v]) => (
                <Link key={k} href={`/qr-generator/${k}/`} className="rounded-lg bg-muted/50 border border-border/30 px-3 py-2 text-xs sm:text-sm text-foreground hover:border-primary/40 hover:bg-muted transition-colors" title={v.typeDescription}>
                  {v.cleanName || v.typeName}
                </Link>
              ))}
          </div>
        </section>
      </div>
    </>
  );
}
