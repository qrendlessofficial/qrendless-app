'use client';

/**
 * Chrome Extension page — WAVE THEME layout (ExtensionPluginPage parity).
 * ─────────────────────────────────────────────────────────────────────────────
 * Wave shell: back link · pill hero · uppercase display H1 · CTA · specs bar
 * (Version / Package Size / Compatibility) · features card · trust rows ·
 * FAQ · dark "Ready to Install?" banner. ALL original content, download
 * countdown modal and routes preserved byte-for-byte. Zero URL/SEO/security
 * change — purely presentational.
 */

import Link from 'next/link';
import { useState, useEffect, useCallback } from 'react';
import {
  Download,
  Shield,
  Zap,
  CheckCircle2,
  QrCode,
  ScanLine,
  Wifi,
  User,
  Layers,
  X,
  Clock,
  ChevronLeft,
  ShieldCheck,
  LayoutGrid,
} from '@/components/shared/sprite-icons';
import { ContentPageHeader } from '@/components/shared/ContentPageShell';
import PremiumFooter from '@/components/shared/PremiumFooter';

const DOWNLOAD_URL = '/downloads/qrendless-extension.zip';

const features = [
  { icon: QrCode, title: 'Page QR', desc: 'Generate QR from current page URL with Alt+Q' },
  { icon: Layers, title: 'Text QR', desc: 'Generate QR from any text — all 1,420+ types' },
  { icon: ScanLine, title: 'Scan QR', desc: 'Scan QR codes from images with Alt+S' },
  { icon: Wifi, title: 'WiFi QR', desc: 'Generate WiFi network QR codes' },
  { icon: User, title: 'vCard QR', desc: 'Generate contact card QR codes' },
  { icon: Layers, title: 'Batch QR', desc: 'Generate up to 50 QR codes at once' },
];

export default function ChromeExtensionClient() {
  const [showModal, setShowModal] = useState(false);
  const [countdown, setCountdown] = useState(3);
  const [downloadStarted, setDownloadStarted] = useState(false);

  const handleDownload = useCallback(() => {
    setShowModal(true);
    setCountdown(3);
    setDownloadStarted(false);
  }, []);

  useEffect(() => {
    if (!showModal || downloadStarted) return;
    if (countdown <= 0) {
      const link = document.createElement('a');
      link.href = DOWNLOAD_URL;
      link.download = 'qrendless-extension.zip';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setDownloadStarted(true);
      return;
    }
    const timer = setTimeout(() => setCountdown(c => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [showModal, countdown, downloadStarted]);

  useEffect(() => {
    if (!showModal) return;
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') setShowModal(false); };
    document.addEventListener('keydown', handler);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', handler); document.body.style.overflow = ''; };
  }, [showModal]);

  return (
    <div className="min-h-dvh flex flex-col bg-background">
      {/* Site-wide top header (same as every QREndless page): logo/home, tool
          dropdowns, theme toggle, mobile drawer. Replaces the old standalone
          "Back to Home" mini-header — download CTA lives in the hero below. */}
      <ContentPageHeader />

      <main className="flex-1">
        {/* ─── WAVE document shell (max-w-5xl, wave gutters) ─── */}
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
              <span>QREndless · Browser Extension</span>
            </div>

            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8">
              <div>
                <h1 className="text-3xl min-[380px]:text-4xl md:text-6xl font-black text-foreground tracking-tighter uppercase leading-none break-words mb-3">
                  QREndless QR Toolkit
                </h1>
                <p className="text-sm min-[380px]:text-base md:text-lg font-medium leading-relaxed text-muted-foreground max-w-2xl">
                  Generate, scan, customize &amp; share QR codes from your browser. 6 tools in one popup. Runs 100% locally — no server, no tracking.
                </p>
              </div>
              <div className="shrink-0">
                <button
                  type="button"
                  onClick={handleDownload}
                  className="inline-flex items-center gap-2.5 bg-primary-600 hover:bg-primary-700 text-white rounded-2xl text-sm font-black uppercase tracking-widest shadow-lg shadow-primary-500/20 px-8 py-4 transition-colors cursor-pointer min-h-[44px]"
                >
                  <Download className="h-5 w-5" />
                  <span>Download Extension</span>
                </button>
                <p className="text-[11px] font-bold text-muted-foreground mt-2 text-center">
                  Free · Manifest V3 · No sign-up
                </p>
              </div>
            </div>

            {/* WAVE Specs Bar */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-card rounded-2xl border border-border p-5 shadow-sm">
                <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60 mb-1">Version</p>
                <p className="text-sm font-black text-foreground">v1.0.0</p>
              </div>
              <div className="bg-card rounded-2xl border border-border p-5 shadow-sm">
                <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60 mb-1">Package Size</p>
                <p className="text-sm font-black text-foreground">96 KB</p>
              </div>
              <div className="bg-card rounded-2xl border border-border p-5 shadow-sm">
                <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60 mb-1">Compatibility</p>
                <p className="text-sm font-black text-foreground">Chrome, Edge, Brave, Opera</p>
              </div>
            </div>
          </header>

          {/* WAVE Features Card — "Key Features & Capabilities" */}
          <section className="bg-card rounded-3xl border border-border p-6 sm:p-10 mb-12 shadow-sm">
            <h2 className="text-xl sm:text-2xl font-black uppercase tracking-tight text-foreground mb-6 flex items-center gap-3">
              <span className="flex h-10 w-10 rounded-xl bg-primary-600 text-white items-center justify-center shadow-md shrink-0">
                <LayoutGrid className="h-5 w-5" />
              </span>
              <span>6 Tools in One Extension</span>
            </h2>
            <ul className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {features.map((f) => {
                const Icon = f.icon;
                return (
                  <li
                    key={f.title}
                    className="flex items-start gap-3 p-4 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-800"
                  >
                    <Icon className="h-5 w-5 text-primary-600 dark:text-primary-400 shrink-0 mt-0.5" />
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200 leading-relaxed">
                      <span className="font-black uppercase tracking-tight text-foreground">{f.title}</span>
                      {' — '}
                      {f.desc}
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>

          {/* Installation — content unchanged, WAVE card styling */}
          <h2 className="text-2xl sm:text-3xl font-black uppercase tracking-tighter text-foreground mb-6">
            How to Install (2 Minutes)
          </h2>
          <div className="bg-card rounded-3xl border-2 border-primary-500/30 shadow-lg mb-4">
            <div className="p-5 sm:p-8">
              <div className="space-y-4">
                <div className="flex items-start gap-3"><div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-primary-500 to-primary-700 text-white text-sm font-black shrink-0">1</div><div><p className="font-black uppercase tracking-tight text-foreground text-sm">Download the extension</p><p className="text-xs text-muted-foreground mt-0.5">Click the download button above. A ZIP file (96KB) will save to your computer.</p></div></div>
                <div className="flex items-start gap-3"><div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-primary-500 to-primary-700 text-white text-sm font-black shrink-0">2</div><div><p className="font-black uppercase tracking-tight text-foreground text-sm">Extract the ZIP</p><p className="text-xs text-muted-foreground mt-0.5">Right-click the ZIP file → "Extract All" (Windows) or double-click (Mac). Remember the folder location.</p></div></div>
                <div className="flex items-start gap-3"><div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-primary-500 to-primary-700 text-white text-sm font-black shrink-0">3</div><div><p className="font-black uppercase tracking-tight text-foreground text-sm">Open Chrome extensions page</p><p className="text-xs text-muted-foreground mt-0.5">Type <code className="bg-muted px-1.5 py-0.5 rounded text-xs">chrome://extensions/</code> in your browser address bar and press Enter.</p></div></div>
                <div className="flex items-start gap-3"><div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-primary-500 to-primary-700 text-white text-sm font-black shrink-0">4</div><div><p className="font-black uppercase tracking-tight text-foreground text-sm">Turn on Developer mode</p><p className="text-xs text-muted-foreground mt-0.5">Click the "Developer mode" toggle in the top right corner of the extensions page.</p></div></div>
                <div className="flex items-start gap-3"><div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-primary-500 to-primary-700 text-white text-sm font-black shrink-0">5</div><div><p className="font-black uppercase tracking-tight text-foreground text-sm">Click "Load unpacked"</p><p className="text-xs text-muted-foreground mt-0.5">Click "Load unpacked" button → select the extracted folder → extension is installed! The QREndless icon appears in your toolbar.</p></div></div>
              </div>
            </div>
          </div>

          {/* Also works on — WAVE chips */}
          <div className="grid grid-cols-3 gap-3 mb-8">
            <div className="text-center p-3 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"><p className="text-sm font-black uppercase tracking-tight text-foreground">Chrome</p><p className="text-[10px] text-muted-foreground">Google Chrome</p></div>
            <div className="text-center p-3 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"><p className="text-sm font-black uppercase tracking-tight text-foreground">Edge</p><p className="text-[10px] text-muted-foreground">Microsoft Edge</p></div>
            <div className="text-center p-3 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"><p className="text-sm font-black uppercase tracking-tight text-foreground">Brave</p><p className="text-[10px] text-muted-foreground">Brave Browser</p></div>
          </div>

          {/* Trust badges — WAVE chips */}
          <div className="grid grid-cols-3 gap-3 mb-8">
            <div className="text-center p-3 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"><Shield className="h-6 w-6 text-emerald-600 dark:text-emerald-400 mx-auto mb-1" /><p className="text-[10px] font-black uppercase tracking-tight text-foreground">100% Local</p><p className="text-[9px] text-muted-foreground">No server needed</p></div>
            <div className="text-center p-3 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"><Zap className="h-6 w-6 text-amber-600 dark:text-amber-400 mx-auto mb-1" /><p className="text-[10px] font-black uppercase tracking-tight text-foreground">Super Fast</p><p className="text-[9px] text-muted-foreground">96KB total</p></div>
            <div className="text-center p-3 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"><CheckCircle2 className="h-6 w-6 text-primary-600 mx-auto mb-1" /><p className="text-[10px] font-black uppercase tracking-tight text-foreground">No Tracking</p><p className="text-[9px] text-muted-foreground">Zero data collection</p></div>
          </div>

          {/* FAQ — content unchanged, WAVE accordion card styling */}
          <h2 className="text-2xl sm:text-3xl font-black uppercase tracking-tighter text-foreground mb-6">
            Common Questions
          </h2>
          <div className="space-y-3 mb-12">
            {[{q:'Is this extension free?',a:'Yes, completely free. No premium tiers, no watermarks, no sign-up. GPL open source.'},{q:'Does anything I type leave my browser?',a:'No. All QR code generation and scanning happens locally in your browser. Nothing is sent to any server.'},{q:'Is my data safe?',a:'Yes. No data is sent to any server. All QR codes are generated and stored locally in your browser.'},{q:'Do I need the Chrome Web Store?',a:'No. You download the extension directly from our website and install it using Chrome Developer mode. No Web Store account needed.'},{q:'Does it work on Edge and Brave?',a:'Yes. Any Chromium-based browser works: Chrome, Edge, Brave, Opera, Vivaldi.'}].map((f,i)=>(
              <details key={i} className="bg-card border border-border rounded-2xl p-4 sm:p-5 shadow-sm">
                <summary className="font-black uppercase tracking-tight text-foreground text-sm cursor-pointer">{f.q}</summary>
                <p className="text-sm text-muted-foreground mt-2 leading-relaxed font-medium">{f.a}</p>
              </details>
            ))}
          </div>

          {/* WAVE Bottom CTA Banner — dark slate with primary glow */}
          <div className="bg-slate-900 dark:bg-slate-950 rounded-3xl p-8 sm:p-12 text-center text-white relative overflow-hidden shadow-2xl">
            <div className="absolute top-0 right-0 w-96 h-96 bg-primary-600/10 blur-[120px] rounded-full pointer-events-none" />
            <h2 className="text-2xl sm:text-3xl font-black uppercase tracking-tight mb-4 relative">
              Ready to streamline your workflow?
            </h2>
            <p className="text-slate-400 text-sm max-w-xl mx-auto mb-8 relative font-medium leading-relaxed">
              Install the QREndless extension today and generate codes instantly from your browser toolbar. Free, 100% local, no sign-up.
            </p>
            <button
              type="button"
              onClick={handleDownload}
              className="relative inline-flex items-center gap-2 bg-white text-primary-700 px-8 py-4 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-slate-100 transition-all shadow-xl cursor-pointer min-h-[44px]"
            >
              <Download className="h-4 w-4" />
              Download Extension (96KB)
            </button>
            <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500 mt-4 relative">Free · GPL · No registration</p>
          </div>

          <div className="mt-8 pt-6 border-t border-border/20 text-center">
            <p className="text-[11px] text-muted-foreground/40">© {new Date().getFullYear()} QREndless. Extension powered by <Link href="/" className="text-primary underline">qrendless.pro</Link> — 100% browser-based QR tools.</p>
          </div>
        </article>
      </main>

      {/* Site-wide footer (same as every QREndless page); mt-auto pins it to
          the viewport bottom when content is shorter than one screen */}
      <div className="mt-auto">
        <PremiumFooter />
      </div>

      {/* Download Modal — logic & content unchanged */}
      {showModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" onClick={(e) => { if (e.target === e.currentTarget) setShowModal(false); }}>
          <div className="w-full max-w-md rounded-2xl bg-background border border-border/40 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-border/30">
              <div className="flex items-center gap-2"><div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-primary-500 to-primary-700"><QrCode className="h-4 w-4 text-white" /></div><span className="font-black uppercase tracking-tight text-foreground text-sm">Downloading Extension</span></div>
              <button onClick={() => setShowModal(false)} className="h-8 w-8 flex items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors" aria-label="Close"><X className="h-4 w-4" /></button>
            </div>
            <div className="p-5 space-y-4">
              {!downloadStarted ? (
                <div className="text-center py-4"><div className="inline-flex items-center justify-center h-16 w-16 rounded-full bg-primary-50 dark:bg-primary-900/30 mb-3"><Clock className="h-8 w-8 text-primary-600 animate-pulse" /></div><p className="text-sm font-black text-foreground">Your download starts in <span className="text-primary-600 text-lg">{countdown}</span></p><p className="text-xs text-muted-foreground mt-1">Preparing qrendless-extension.zip (96KB)</p></div>
              ) : (
                <div className="text-center py-4"><div className="inline-flex items-center justify-center h-16 w-16 rounded-full bg-emerald-500/10 mb-3"><CheckCircle2 className="h-8 w-8 text-emerald-600 dark:text-emerald-400" /></div><p className="text-sm font-black text-foreground">Download started!</p><p className="text-xs text-muted-foreground mt-1">Check your downloads folder.</p></div>
              )}
              {downloadStarted && (
                <div className="rounded-2xl bg-muted/50 border border-border/30 p-3 text-center">
                  <p className="text-xs text-muted-foreground mb-2">Didn't start? Click here:</p>
                  <a href={DOWNLOAD_URL} download="qrendless-extension.zip" className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"><Download className="h-3.5 w-3.5" />Download manually</a>
                </div>
              )}
              <div className="border-t border-border/20 pt-4">
                <p className="text-xs font-black uppercase tracking-tight text-foreground mb-2">Next steps after download:</p>
                <ol className="space-y-1.5">
                  <li className="text-xs text-muted-foreground flex items-start gap-2"><span className="font-black text-primary-600 shrink-0">1.</span>Extract the ZIP file</li>
                  <li className="text-xs text-muted-foreground flex items-start gap-2"><span className="font-black text-primary-600 shrink-0">2.</span>Open chrome://extensions/ in your browser</li>
                  <li className="text-xs text-muted-foreground flex items-start gap-2"><span className="font-black text-primary-600 shrink-0">3.</span>Turn on Developer mode → Load unpacked → select folder</li>
                </ol>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
