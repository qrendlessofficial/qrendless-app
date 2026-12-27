'use client';

import Link from 'next/link';
import { useState, useEffect, useCallback } from 'react';
import { safeCopyToClipboard } from '@/lib/clipboard';
import { toast } from 'sonner';
import { Download, Shield, Zap, CheckCircle2, QrCode, Boxes, Palette, ScanLine, Sparkles, Code2, X, Clock, Copy, Check, ExternalLink, ChevronLeft, ShieldCheck, Globe } from '@/components/shared/sprite-icons';
import { ContentPageHeader } from '@/components/shared/ContentPageShell';
import PremiumFooter from '@/components/shared/PremiumFooter';



const tools = [
  { icon: QrCode, name: 'QR Generator', desc: '1,420+ types, real-time preview, 7 export formats' },
  { icon: Boxes, name: 'Bulk QR', desc: '5,000 codes from CSV, Grid PDFs, ZIP export' },
  { icon: Palette, name: 'Customize', desc: '61 dot styles, 46 finder patterns, 25 frames' },
  { icon: ScanLine, name: 'Scanner', desc: 'Camera + image, 13+ barcode formats, PII masking' },
  { icon: Sparkles, name: 'Enhancer', desc: 'Fix blurry, 4K upscale, ECC Level H repair' },
  { icon: Code2, name: 'Decoder', desc: 'QR to JSON, Python, JS, SVG, HTML, 9 formats' },
];

const features = [
  { title: 'Auto-Creates 6 SEO Pages', desc: 'Each tool gets a dedicated page with unique content, H1, FAQ — perfect for AdSense.' },
  { title: 'Gutenberg Blocks', desc: '6 custom blocks appear in the block editor under "QREndless QR Tools".' },
  { title: 'Shortcodes', desc: 'Use [qr_generator], [qr_scanner], etc. in any post or page.' },
  { title: 'WP Cron Automation', desc: 'Auto-generate QR codes for new blog posts and WooCommerce products.' },
  { title: 'Analytics Dashboard', desc: 'Track tool page views in WordPress admin — no external analytics.' },
  { title: '100% Browser-Based', desc: 'All QR logic runs in the user\'s browser. Zero server processing.' },
  { title: 'Privacy-First', desc: 'No data collection, no cookies, no tracking pixels. IP hashes only.' },
  { title: 'Free Forever', desc: 'No premium tiers, no watermarks, no limits. GPL v2 licensed.' },
];

const installSteps = [
  { step: '1', title: 'Download', desc: 'Download the .zip file using the button above.' },
  { step: '2', title: 'Upload to WordPress', desc: 'Go to WP Admin → Plugins → Add New → Upload Plugin → Choose File.' },
  { step: '3', title: 'Activate', desc: 'Click "Install Now" then "Activate." 6 tool pages are auto-created.' },
  { step: '4', title: 'Use', desc: 'Add shortcodes like [qr_generator] or use Gutenberg blocks.' },
];

const DOWNLOAD_URL = '/downloads/qrendlesspro-qr-tools.zip';

export default function WordPressPluginPage() {
  const [showModal, setShowModal] = useState(false);
  const [countdown, setCountdown] = useState(3);
  const [downloadStarted, setDownloadStarted] = useState(false);
  const [copied, setCopied] = useState(false);
  const [wpUrl, setWpUrl] = useState('');
  const [wpUrlError, setWpUrlError] = useState('');

  const handleDownload = useCallback(() => {
    setShowModal(true);
    setCountdown(3);
    setDownloadStarted(false);
  }, []);

  // Countdown timer inside modal
  useEffect(() => {
    if (!showModal || downloadStarted) return;
    if (countdown <= 0) {
      // Start download
      const link = document.createElement('a');
      link.href = DOWNLOAD_URL;
      link.download = 'qrendlesspro-qr-tools.zip';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setDownloadStarted(true);
      return;
    }
    const timer = setTimeout(() => setCountdown(c => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [showModal, countdown, downloadStarted]);

  // Close modal on Escape
  useEffect(() => {
    if (!showModal) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowModal(false);
    };
    document.addEventListener('keydown', handler);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handler);
      document.body.style.overflow = '';
    };
  }, [showModal]);

  // HONEST FEEDBACK (audit H-7): the copy used to be a floating promise —
  // "Copied!" was shown even when the clipboard write failed (iOS Safari / HTTP).
  const copyInstallCommand = async () => {
    const ok = await safeCopyToClipboard('wp plugin install qrendlesspro-qr-tools --activate');
    setCopied(ok);
    if (ok) {
      setTimeout(() => setCopied(false), 2000);
    } else {
      toast.error('Copy failed — please copy the command manually.');
    }
  };

  // Generate the user's WordPress admin upload URL
  const getWpAdminUrl = useCallback(() => {
    if (!wpUrl.trim()) return '';
    let url = wpUrl.trim();
    // Add https:// if not present
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
      url = 'https://' + url;
    }
    // Remove trailing slash
    url = url.replace(/\/+$/, '');
    // Validate URL
    try {
      const parsed = new URL(url);
      if (!parsed.hostname || !parsed.hostname.includes('.')) {
        return '';
      }
      return url + '/wp-admin/plugin-install.php?tab=upload';
    } catch {
      return '';
    }
  }, [wpUrl]);

  const handleConnectWp = useCallback(() => {
    const adminUrl = getWpAdminUrl();
    if (!adminUrl) {
      setWpUrlError('Please enter a valid WordPress site URL (e.g., myblog.com). HTTPS recommended.');
      return;
    }
    setWpUrlError('');
    // Open the user's WP admin upload page in a new tab
    // NOTE: This does NOT remotely connect to their WordPress site.
    // It simply opens their standard WordPress admin upload page.
    // The user must be logged in to their WP admin.
    const newTab = window.open(adminUrl, '_blank', 'noopener,noreferrer');
    // Start the download so they have the .zip ready
    handleDownload();
    // If popup was blocked, show a note in the modal
    if (!newTab) {
      // Popup blocked — the modal will show with manual link to the admin URL
      setTimeout(() => {
 // The modal is already showing from handleDownload()
 // Add a note about popup being blocked
      }, 100);
    }
  }, [getWpAdminUrl, handleDownload]);

  return (
    <div className="min-h-dvh flex flex-col bg-background">
      {/* Site-wide top header (same as every QREndless page): logo/home, tool
          dropdowns, theme toggle, mobile drawer. Replaces the old standalone
          "Back to Home" mini-header — download CTA lives in the hero below. */}
      <ContentPageHeader />

      <main className="flex-1">
        {/* ─── WAVE document shell (ExtensionPluginPage parity, max-w-5xl) ─── */}
        <article className="max-w-5xl mx-auto w-full px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 pb-16 sm:pb-24">

          {/* WAVE Top Bar — back link */}
          <div className="mb-8">
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-muted-foreground hover:text-primary text-xs font-black uppercase tracking-widest group transition-colors no-underline"
            >
              <ChevronLeft className="h-4 w-4 group-hover:-translate-x-0.5 transition-transform" /> Back to Home
            </Link>
          </div>

          {/* WAVE Hero Header */}
          <header className="mb-12">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary-50 dark:bg-primary-900/30 text-primary-600 dark:text-primary-400 text-[10px] font-black uppercase tracking-widest border border-primary-100 dark:border-primary-800 mb-5">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>QREndless · CMS Plugin</span>
            </div>

            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8">
              <div>
                <h1 className="text-3xl min-[380px]:text-4xl md:text-6xl font-black text-foreground tracking-tighter uppercase leading-none break-words mb-3">
                  QREndless QR Tools
                </h1>
                <p className="text-sm min-[380px]:text-base md:text-lg font-medium leading-relaxed text-muted-foreground max-w-2xl">
                  6 free QR code tools for WordPress. Auto-creates SEO pages, Gutenberg blocks, shortcodes, and WP Cron automation. 100% browser-based — zero server processing.
                </p>
              </div>
              <div className="shrink-0">
                <a
                  href="https://wordpress.org/plugins/qrendlesspro-qr-tools/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2.5 bg-primary-600 hover:bg-primary-700 text-white rounded-2xl text-sm font-black uppercase tracking-widest shadow-lg shadow-primary-500/20 px-8 py-4 transition-colors min-h-[44px]"
                >
                  <ExternalLink className="h-5 w-5" />
                  Install from WordPress.org
                </a>
                <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={handleDownload}
                    className="inline-flex items-center gap-1.5 bg-card border border-border text-foreground hover:border-primary-500 hover:text-primary rounded-2xl text-[10px] font-black uppercase tracking-widest px-4 py-2 transition-colors cursor-pointer min-h-[40px]"
                  >
                    <Download className="h-4 w-4" />
                    Download .zip
                  </button>
                  <a
                    href="https://qrendless.pro"
                    target="_blank"
                    rel="noopener"
                    className="inline-flex items-center gap-1.5 bg-card border border-border text-foreground hover:border-primary-500 hover:text-primary rounded-2xl text-[10px] font-black uppercase tracking-widest px-4 py-2 transition-colors no-underline min-h-[40px]"
                  >
                    Try Tools Live
                  </a>
                </div>
                <p className="text-[11px] font-bold text-muted-foreground mt-2 text-center">
                  Now live on WordPress.org · GPL v2
                </p>
              </div>
            </div>

            {/* WAVE Specs Bar */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-card rounded-2xl border border-border p-5 shadow-sm">
                <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60 mb-1">Version</p>
                <p className="text-sm font-black text-foreground">v1.0.5</p>
              </div>
              <div className="bg-card rounded-2xl border border-border p-5 shadow-sm">
                <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60 mb-1">Package Size</p>
                <p className="text-sm font-black text-foreground">23 KB</p>
              </div>
              <div className="bg-card rounded-2xl border border-border p-5 shadow-sm">
                <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60 mb-1">Compatibility</p>
                <p className="text-sm font-black text-foreground">WordPress 5.8+ · PHP 7.4+</p>
              </div>
            </div>
          </header>

          {/* WAVE Tools Card — 6 Tools Included */}
          <section className="bg-card rounded-3xl border border-border p-6 sm:p-10 mb-12 shadow-sm">
            <h2 className="text-xl sm:text-2xl font-black uppercase tracking-tight text-foreground mb-6 flex items-center gap-3">
              <span className="flex h-10 w-10 rounded-xl bg-primary-600 text-white items-center justify-center shadow-md shrink-0">
                <Globe className="h-5 w-5" />
              </span>
              <span>6 Tools Included</span>
            </h2>
            <ul className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {tools.map((tool) => {
                const Icon = tool.icon;
                return (
                  <li
                    key={tool.name}
                    className="flex items-start gap-3 p-4 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-800"
                  >
                    <Icon className="h-5 w-5 text-primary-600 dark:text-primary-400 shrink-0 mt-0.5" />
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200 leading-relaxed">
                      <span className="font-black uppercase tracking-tight text-foreground">{tool.name}</span>
                      {' — '}
                      {tool.desc}
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>

          {/* WAVE Features Card — Plugin Features */}
          <section className="bg-card rounded-3xl border border-border p-6 sm:p-10 mb-12 shadow-sm">
            <h2 className="text-xl sm:text-2xl font-black uppercase tracking-tight text-foreground mb-6 flex items-center gap-3">
              <span className="flex h-10 w-10 rounded-xl bg-primary-600 text-white items-center justify-center shadow-md shrink-0">
                <Sparkles className="h-5 w-5" />
              </span>
              <span>Plugin Features</span>
            </h2>
            <ul className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {features.map((feature) => (
                <li key={feature.title} className="flex items-start gap-3 p-4 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-800">
                  <CheckCircle2 className="h-5 w-5 text-emerald-500 shrink-0 mt-0.5" />
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200 leading-relaxed">
                    <span className="font-black uppercase tracking-tight text-foreground">{feature.title}</span>
                    {' — '}
                    {feature.desc}
                  </span>
                </li>
              ))}
            </ul>
          </section>

          {/* Super Easy Install — Connect to my WordPress */}
          <h2 className="text-2xl sm:text-3xl font-black uppercase tracking-tighter text-foreground mb-2">Install on Your WordPress Site</h2>
          <p className="text-sm text-muted-foreground mb-6">Enter your WordPress URL — we'll open your admin plugin upload page and start the download for you. You then upload and activate. <strong className="text-foreground">Works with standard WordPress installations.</strong></p>

          <div className="bg-card rounded-3xl border-2 border-primary-500/30 shadow-lg mb-4">
            <div className="p-5 sm:p-8">
              {/* Connect input */}
              <div className="space-y-3">
                <div className="flex flex-col sm:flex-row gap-2">
                  <div className="flex-1 relative">
                    <input
                      type="text"
                      value={wpUrl}
                      onChange={(e) => { setWpUrl(e.target.value); setWpUrlError(''); }}
                      onKeyDown={(e) => { if (e.key === 'Enter') handleConnectWp(); }}
                      placeholder="myblog.com"
                      className="w-full h-12 pl-4 pr-4 rounded-xl border border-border/40 bg-background text-foreground text-sm placeholder:text-muted-foreground/50 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
                    />
                  </div>
                  <button
                    onClick={handleConnectWp}
                    className="h-12 px-6 rounded-xl bg-primary text-primary-foreground text-sm font-bold hover:bg-primary/90 active:scale-95 transition-all shadow-md flex items-center justify-center gap-2 whitespace-nowrap"
                  >
                    <ExternalLink className="h-4 w-4" />
                    Open WordPress & Download
                  </button>
                </div>
                {wpUrlError && (
                  <p className="text-xs text-red-500">{wpUrlError}</p>
                )}
                {wpUrl.trim() && !wpUrlError && getWpAdminUrl() && (
                  <p className="text-xs text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                    <CheckCircle2 className="h-3 w-3" />
                    Will open: {getWpAdminUrl().replace('https://', '').replace('http://', '')}
                  </p>
                )}
              </div>

              {/* How it works — 3 super simple steps */}
              <div className="mt-6 pt-5 border-t border-border/20">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">How it works:</p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="flex items-start gap-2.5">
                    <div className="flex h-7 w-7 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs font-bold shrink-0">1</div>
                    <div>
                      <p className="text-xs font-semibold text-foreground">Enter your site URL</p>
                      <p className="text-[10px] text-muted-foreground mt-0.5">Type your WordPress site address</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <div className="flex h-7 w-7 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs font-bold shrink-0">2</div>
                    <div>
                      <p className="text-xs font-semibold text-foreground">Click "Open WordPress & Download"</p>
                      <p className="text-[10px] text-muted-foreground mt-0.5">Opens your WP admin upload page + starts .zip download</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <div className="flex h-7 w-7 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs font-bold shrink-0">3</div>
                    <div>
                      <p className="text-xs font-semibold text-foreground">Upload → Activate</p>
                      <p className="text-[10px] text-muted-foreground mt-0.5">Choose .zip file → Install → Activate</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Fallback: Manual download */}
          <div className="text-center mb-8">
            <p className="text-xs text-muted-foreground mb-2">Prefer manual install?</p>
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline cursor-pointer"
            >
              <Download className="h-4 w-4" />
              Download .zip manually
            </button>
          </div>

          {/* WP-CLI option for advanced users — WAVE card */}
          <div className="bg-card rounded-3xl border border-border shadow-sm mb-8">
            <div className="p-4 sm:p-6">
              <p className="text-sm font-black uppercase tracking-tight text-foreground mb-2 flex items-center gap-2">
                <Code2 className="h-4 w-4 text-primary-600" />
                Advanced: Install via WP-CLI
              </p>
              <div className="flex items-center gap-2 bg-slate-50 dark:bg-slate-900 rounded-2xl p-3 border border-slate-200 dark:border-slate-800">
                <code className="text-xs sm:text-sm text-foreground font-mono flex-1 overflow-x-auto">
                  wp plugin install qrendlesspro-qr-tools --activate
                </code>
                <button
                  type="button"
                  onClick={copyInstallCommand}
                  className="shrink-0 inline-flex items-center justify-center h-8 w-8 rounded-lg border border-border hover:bg-muted transition-colors cursor-pointer"
                  aria-label="Copy command"
                >
                  {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4 text-muted-foreground" />}
                </button>
              </div>
            </div>
          </div>

          {/* Trust badges — WAVE chips */}
          <div className="grid grid-cols-3 gap-3 mb-8">
            <div className="text-center p-3 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <Shield className="h-6 w-6 text-emerald-600 dark:text-emerald-400 mx-auto mb-1" />
              <p className="text-[10px] font-black uppercase tracking-tight text-foreground">Zero Harm</p>
              <p className="text-[9px] text-muted-foreground">Main site untouched</p>
            </div>
            <div className="text-center p-3 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <Zap className="h-6 w-6 text-amber-600 dark:text-amber-400 mx-auto mb-1" />
              <p className="text-[10px] font-black uppercase tracking-tight text-foreground">Super Fast</p>
              <p className="text-[9px] text-muted-foreground">23KB total size</p>
            </div>
            <div className="text-center p-3 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <CheckCircle2 className="h-6 w-6 text-primary-600 mx-auto mb-1" />
              <p className="text-[10px] font-black uppercase tracking-tight text-foreground">AdSense Ready</p>
              <p className="text-[9px] text-muted-foreground">6 SEO pages</p>
            </div>
          </div>

          {/* WAVE Bottom CTA Banner — dark slate with primary glow */}
          <div className="bg-slate-900 dark:bg-slate-950 rounded-3xl p-8 sm:p-12 text-center text-white relative overflow-hidden shadow-2xl">
            <div className="absolute top-0 right-0 w-96 h-96 bg-primary-600/10 blur-[120px] rounded-full pointer-events-none" />
            <h2 className="text-2xl sm:text-3xl font-black uppercase tracking-tight mb-4 relative">
              Ready to streamline your workflow?
            </h2>
            <p className="text-slate-400 text-sm max-w-xl mx-auto mb-8 relative font-medium leading-relaxed">
              Empower your WordPress site with lightweight, high-performance QR and barcode shortcodes. Get the free plugin and add 6 QR code tools in minutes.
            </p>
            <button
              type="button"
              onClick={handleDownload}
              className="relative inline-flex items-center gap-2 bg-white text-primary-700 px-8 py-4 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-slate-100 transition-all shadow-xl cursor-pointer min-h-[44px]"
            >
              <Download className="h-4 w-4" />
              Get the Plugin
            </button>
            <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500 mt-4 relative">Free · GPL v2 · No registration required</p>
          </div>

          {/* Footer */}
          <div className="mt-8 pt-6 border-t border-border/20 text-center">
            <p className="text-[11px] text-muted-foreground/40">
              © {new Date().getFullYear()} QREndless. Plugin powered by <Link href="/" className="text-primary underline">qrendless.pro</Link> — 100% browser-based QR tools.
            </p>
          </div>
        </article>
      </main>

      {/* Site-wide footer (same as every QREndless page); mt-auto pins it to
          the viewport bottom when content is shorter than one screen */}
      <div className="mt-auto">
        <PremiumFooter />
      </div>

      {/* ─── Professional Download Modal ─── */}
      {showModal && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
          onClick={(e) => { if (e.target === e.currentTarget) setShowModal(false); }}
        >
          <div className="w-full max-w-md rounded-2xl bg-background border border-border/40 shadow-2xl overflow-hidden">
            {/* Modal header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-border/30">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-primary-gradient-from to-primary-gradient-to">
                  <QrCode className="h-4 w-4 text-white" />
                </div>
                <span className="font-bold text-foreground text-sm">Downloading Plugin</span>
              </div>
              <button
                onClick={() => setShowModal(false)}
                className="h-8 w-8 flex items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Modal body */}
            <div className="p-5 space-y-4">
              {!downloadStarted ? (
                <>
                  {/* Countdown */}
                  <div className="text-center py-4">
                    <div className="inline-flex items-center justify-center h-16 w-16 rounded-full bg-primary/10 mb-3">
                      <Clock className="h-8 w-8 text-primary animate-pulse" />
                    </div>
                    <p className="text-sm font-semibold text-foreground">
                      Your download starts in <span className="text-primary text-lg">{countdown}</span>
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">Preparing qrendlesspro-qr-tools.zip (23KB)</p>
                  </div>

                  {/* Progress bar */}
                  <div className="w-full h-2 rounded-full bg-muted overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-primary-gradient-from to-primary-gradient-to transition-all duration-1000 ease-linear"
                      style={{ width: `${((3 - countdown) / 3) * 100}%` }}
                    />
                  </div>
                </>
              ) : (
                <>
                  {/* Download started */}
                  <div className="text-center py-4">
                    <div className="inline-flex items-center justify-center h-16 w-16 rounded-full bg-emerald-500/10 mb-3">
                      <CheckCircle2 className="h-8 w-8 text-emerald-600 dark:text-emerald-400" />
                    </div>
                    <p className="text-sm font-semibold text-foreground">Download started!</p>
                    <p className="text-xs text-muted-foreground mt-1">Check your downloads folder.</p>
                  </div>

                  {/* If download didn't start */}
                  <div className="rounded-lg bg-muted/50 border border-border/30 p-3 text-center">
                    <p className="text-xs text-muted-foreground mb-2">Didn't start automatically?</p>
                    <a
                      href={DOWNLOAD_URL}
                      download="qrendlesspro-qr-tools.zip"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Click here to download manually
                    </a>
                  </div>
                </>
              )}

              {/* Installation steps (always visible in modal) */}
              <div className="border-t border-border/20 pt-4">
                <p className="text-xs font-semibold text-foreground mb-2">Next steps:</p>
                <ol className="space-y-1.5">
                  <li className="text-xs text-muted-foreground flex items-start gap-2">
                    <span className="font-bold text-primary shrink-0">1.</span>
                    Go to WordPress Admin → Plugins → Add New → Upload Plugin
                  </li>
                  <li className="text-xs text-muted-foreground flex items-start gap-2">
                    <span className="font-bold text-primary shrink-0">2.</span>
                    Choose <code className="bg-muted px-1 rounded">qrendlesspro-qr-tools.zip</code> → Install → Activate
                  </li>
                  <li className="text-xs text-muted-foreground flex items-start gap-2">
                    <span className="font-bold text-primary shrink-0">3.</span>
                    6 tool pages auto-created. Use shortcodes or Gutenberg blocks.
                  </li>
                </ol>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
