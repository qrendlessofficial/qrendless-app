import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, Download, Shield, Zap, CheckCircle2, QrCode, Boxes, Palette, ScanLine, Sparkles, Code2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

export const metadata: Metadata = {
  title: 'Free WordPress QR Code Plugin — 6 Tools | QREndlessPro',
  description: 'Free WordPress plugin with 6 QR code tools — Generator, Bulk QR, Customizer, Scanner, Enhancer, Decoder. 100% browser-based, auto-creates 6 SEO pages, Gutenberg blocks + shortcodes.',
  keywords: [
    'WordPress QR code plugin',
    'QR code generator WordPress',
    'free QR plugin',
    'WordPress QR scanner',
    'QR code WordPress shortcode',
    'Gutenberg QR block',
    'bulk QR generator WordPress',
    'WooCommerce QR code',
  ],
  alternates: {
    canonical: 'https://qrendless.pro/wordpress-plugin/',
    languages: {
      'en': 'https://qrendless.pro/wordpress-plugin/',
      'x-default': 'https://qrendless.pro/wordpress-plugin/',
    },
  },
  openGraph: {
    title: 'Free WordPress QR Code Plugin — 6 Tools | QREndlessPro',
    description: 'Free WordPress plugin with 6 QR code tools. 100% browser-based, auto-creates 6 SEO pages, Gutenberg blocks + shortcodes.',
    url: 'https://qrendless.pro/wordpress-plugin/',
    siteName: 'QREndlessPro',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Free WordPress QR Code Plugin — 6 Tools | QREndlessPro',
    description: 'Free WordPress plugin with 6 QR code tools. 100% browser-based, auto-creates 6 SEO pages, Gutenberg blocks + shortcodes.',
  },
};

const tools = [
  { icon: QrCode, name: 'QR Generator', desc: '1,421+ types, real-time preview, 7 export formats' },
  { icon: Boxes, name: 'Bulk QR', desc: '5,000 codes from CSV, Grid PDFs, ZIP export' },
  { icon: Palette, name: 'Customize', desc: '61 dot styles, 46 finder patterns, 25 frames' },
  { icon: ScanLine, name: 'Scanner', desc: 'Camera + image, 13+ barcode formats, PII masking' },
  { icon: Sparkles, name: 'Enhancer', desc: 'Fix blurry, 4K upscale, ECC Level H repair' },
  { icon: Code2, name: 'Decoder', desc: 'QR to JSON, Python, JS, SVG, HTML, 9 formats' },
];

const features = [
  { title: 'Auto-Creates 6 SEO Pages', desc: 'Each tool gets a dedicated page with unique content, H1, FAQ — perfect for AdSense.' },
  { title: 'Gutenberg Blocks', desc: '6 custom blocks appear in the block editor under "QREndlessPro QR Tools".' },
  { title: 'Shortcodes', desc: 'Use [qr_generator], [qr_scanner], etc. in any post or page.' },
  { title: 'WP Cron Automation', desc: 'Auto-generate QR codes for new blog posts and WooCommerce products.' },
  { title: 'Analytics Dashboard', desc: 'Track tool page views in WordPress admin — no external analytics.' },
  { title: '100% Browser-Based', desc: 'All QR logic runs in the user\'s browser. Zero server processing.' },
  { title: 'Privacy-First', desc: 'No data collection, no cookies, no tracking pixels. IP hashes only.' },
  { title: 'Free Forever', desc: 'No premium tiers, no watermarks, no limits. GPL v2 licensed.' },
];

export default function WordPressPluginPage() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* Header */}
      <header className="shrink-0 border-b border-border/40 bg-background/95 backdrop-blur-md sticky top-0 z-50">
        <div className="mx-auto max-w-5xl flex items-center gap-3 px-4 sm:px-6 h-14 sm:h-16">
          <Button variant="ghost" size="sm" asChild className="gap-1.5 text-muted-foreground hover:text-foreground shrink-0 -ml-1">
            <Link href="/">
              <ArrowLeft className="h-4 w-4" />
              <span className="text-sm font-medium hidden sm:inline">Back to Home</span>
            </Link>
          </Button>
          <div className="flex-1" />
          <a href="/downloads/qrendlesspro-qr-tools.zip" download className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 active:scale-95 transition-all">
            <Download className="h-4 w-4" />
            <span className="hidden sm:inline">Download Plugin</span>
            <span className="sm:hidden">Get</span>
          </a>
        </div>
      </header>

      <main className="flex-1">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 py-8 sm:py-12 pb-[max(2rem,env(safe-area-inset-bottom)+2rem)]">

          {/* Hero */}
          <div className="rounded-2xl overflow-hidden bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to shadow-lg shadow-primary/20 -mx-4 sm:mx-0 mb-8">
            <div className="px-4 sm:px-8 py-8 sm:py-12 text-center">
              <Badge variant="outline" className="mb-3 px-3 py-1 text-xs font-medium border-0 bg-white/20 text-white">
                Free WordPress Plugin · v1.0.0
              </Badge>
              <h1 className="text-white font-extrabold text-2xl sm:text-3xl lg:text-4xl tracking-tight mb-3">
                QREndlessPro QR Tools
              </h1>
              <p className="text-white/90 text-sm sm:text-base max-w-2xl mx-auto leading-relaxed">
                6 free QR code tools for WordPress. Auto-creates SEO pages, Gutenberg blocks, shortcodes, and WP Cron automation. 100% browser-based — zero server processing.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <a href="/downloads/qrendlesspro-qr-tools.zip" download className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white text-primary text-sm font-bold hover:bg-white/90 active:scale-95 transition-all shadow-lg">
                  <Download className="h-5 w-5" />
                  Download Plugin (.zip)
                </a>
                <a href="https://qrendless.pro" target="_blank" rel="noopener" className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white/15 backdrop-blur-sm text-white text-sm font-semibold hover:bg-white/25 transition-all">
                  Try Tools Live
                </a>
              </div>
              <p className="text-white/60 text-xs mt-3">23KB · GPL v2 · Requires WordPress 5.8+ · PHP 7.4+</p>
            </div>
          </div>

          {/* 6 Tools */}
          <h2 className="text-xl sm:text-2xl font-bold text-foreground text-center mb-6">6 Tools Included</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
            {tools.map((tool) => {
              const Icon = tool.icon;
              return (
                <Card key={tool.name} className="border border-border/30 shadow-sm hover:shadow-md transition-shadow">
                  <CardContent className="p-4 flex items-start gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 shrink-0">
                      <Icon className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <p className="font-semibold text-foreground text-sm">{tool.name}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">{tool.desc}</p>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {/* Features */}
          <h2 className="text-xl sm:text-2xl font-bold text-foreground text-center mb-6">Plugin Features</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-8">
            {features.map((feature) => (
              <div key={feature.title} className="rounded-xl bg-muted/50 border border-border/30 p-4">
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-foreground text-sm">{feature.title}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{feature.desc}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Installation */}
          <h2 className="text-xl sm:text-2xl font-bold text-foreground text-center mb-6">Installation</h2>
          <Card className="border border-border/30 shadow-sm mb-8">
            <CardContent className="p-4 sm:p-6 space-y-3 text-sm text-muted-foreground">
              <p className="font-semibold text-foreground flex items-center gap-2"><span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-primary text-xs font-bold shrink-0">1</span> Download the plugin .zip file</p>
              <p className="font-semibold text-foreground flex items-center gap-2"><span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-primary text-xs font-bold shrink-0">2</span> Go to WordPress Admin → Plugins → Add New → Upload Plugin</p>
              <p className="font-semibold text-foreground flex items-center gap-2"><span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-primary text-xs font-bold shrink-0">3</span> Upload <code className="bg-muted px-1.5 py-0.5 rounded text-xs">qrendlesspro-qr-tools.zip</code> and click Install</p>
              <p className="font-semibold text-foreground flex items-center gap-2"><span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-primary text-xs font-bold shrink-0">4</span> Activate the plugin — 6 tool pages are auto-created</p>
              <p className="font-semibold text-foreground flex items-center gap-2"><span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-primary text-xs font-bold shrink-0">5</span> Use shortcodes like <code className="bg-muted px-1.5 py-0.5 rounded text-xs">[qr_generator]</code> or Gutenberg blocks</p>
            </CardContent>
          </Card>

          {/* Trust badges */}
          <div className="grid grid-cols-3 gap-3 mb-8">
            <div className="text-center p-3 rounded-xl bg-muted/30 border border-border/20">
              <Shield className="h-6 w-6 text-emerald-600 dark:text-emerald-400 mx-auto mb-1" />
              <p className="text-[10px] font-semibold text-foreground">Zero Harm</p>
              <p className="text-[9px] text-muted-foreground">Main site untouched</p>
            </div>
            <div className="text-center p-3 rounded-xl bg-muted/30 border border-border/20">
              <Zap className="h-6 w-6 text-amber-600 dark:text-amber-400 mx-auto mb-1" />
              <p className="text-[10px] font-semibold text-foreground">Super Fast</p>
              <p className="text-[9px] text-muted-foreground">23KB total size</p>
            </div>
            <div className="text-center p-3 rounded-xl bg-muted/30 border border-border/20">
              <CheckCircle2 className="h-6 w-6 text-primary mx-auto mb-1" />
              <p className="text-[10px] font-semibold text-foreground">AdSense Ready</p>
              <p className="text-[9px] text-muted-foreground">6 SEO pages</p>
            </div>
          </div>

          {/* Download CTA */}
          <div className="rounded-2xl bg-gradient-to-br from-primary/5 to-primary/10 dark:from-primary/10 dark:to-primary/20 border border-primary/20 p-6 text-center">
            <h3 className="text-lg font-bold text-foreground mb-2">Ready to Install?</h3>
            <p className="text-sm text-muted-foreground mb-4">Download the free plugin and add 6 QR code tools to your WordPress site in minutes.</p>
            <a href="/downloads/qrendlesspro-qr-tools.zip" download className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-primary text-primary-foreground text-sm font-bold hover:bg-primary/90 active:scale-95 transition-all shadow-lg">
              <Download className="h-5 w-5" />
              Download Plugin (.zip, 23KB)
            </a>
            <p className="text-xs text-muted-foreground/60 mt-3">Free · GPL v2 · No registration required</p>
          </div>

          {/* Footer */}
          <div className="mt-8 pt-6 border-t border-border/20 text-center">
            <p className="text-[11px] text-muted-foreground/40">
              © {new Date().getFullYear()} QREndlessPro. Plugin powered by <Link href="/" className="text-primary underline">qrendless.pro</Link> — 100% browser-based QR tools.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
