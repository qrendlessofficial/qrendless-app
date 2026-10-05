'use client';

import Link from 'next/link';
import { useState, useEffect, useCallback } from 'react';
import { ArrowLeft, Download, Shield, Zap, CheckCircle2, QrCode, ScanLine, Wifi, User, Layers, X, Clock, Copy, Check, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

const DOWNLOAD_URL = '/downloads/qrendless-extension.zip';

const features = [
  { icon: QrCode, title: 'Page QR', desc: 'Generate QR from current page URL with Alt+Q' },
  { icon: Layers, title: 'Text QR', desc: 'Generate QR from any text — all 1,421+ types' },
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
      <header className="shrink-0 border-b border-border/40 bg-background/95 backdrop-blur-md sticky top-0 z-50">
        <div className="mx-auto max-w-5xl flex items-center gap-3 px-4 sm:px-6 h-14 sm:h-16">
          <Button variant="ghost" size="sm" asChild className="gap-1.5 text-muted-foreground hover:text-foreground shrink-0 -ml-1">
            <Link href="/"><ArrowLeft className="h-4 w-4" /><span className="text-sm font-medium hidden sm:inline">Back to Home</span></Link>
          </Button>
          <div className="flex-1" />
          <button onClick={handleDownload} className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 active:scale-95 transition-all">
            <Download className="h-4 w-4" /><span className="hidden sm:inline">Download Extension</span><span className="sm:hidden">Get</span>
          </button>
        </div>
      </header>

      <main className="flex-1">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 py-4 sm:py-8 pb-[max(2rem,env(safe-area-inset-bottom)+2rem)]">

          {/* Hero */}
          <div className="rounded-2xl overflow-hidden bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to shadow-lg shadow-primary/20 -mx-4 sm:mx-0 mb-4 sm:mb-8">
            <div className="px-4 sm:px-8 py-4 sm:py-8 text-center">
              <Badge variant="outline" className="mb-3 px-3 py-1 text-xs font-medium border-0 bg-white/20 text-white">Free Chrome Extension · v1.0.0</Badge>
              <h1 className="text-white font-extrabold text-xl sm:text-2xl lg:text-4xl tracking-tight mb-3">QREndlessPro QR Toolkit</h1>
              <p className="text-white/90 text-sm sm:text-base max-w-2xl mx-auto leading-relaxed">Generate, scan, customize & share QR codes from your browser. 6 tools in one popup. 100% offline — no server, no tracking, works without internet.</p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <button onClick={handleDownload} className="inline-flex items-center gap-2 px-4 py-2.5 sm:px-6 sm:py-3 rounded-xl bg-white text-primary text-sm font-bold hover:bg-white/90 active:scale-95 transition-all shadow-lg max-w-[280px] mx-auto"><Download className="h-5 w-5" />Download Extension</button>
                <a href="https://qrendless.pro" target="_blank" rel="noopener" className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white/15 backdrop-blur-sm text-white text-sm font-semibold hover:bg-white/25 transition-all">Try Tools Online</a>
              </div>
              <p className="text-white/70 text-[10px] mt-2">96KB · Manifest V3 · Chrome/Edge/Brave · No sign-up</p>
            </div>
          </div>

          {/* 6 Features */}
          <h2 className="text-xl sm:text-2xl font-bold text-foreground text-center mb-6">6 Tools in One Extension</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
            {features.map((f) => { const Icon = f.icon; return (
              <Card key={f.title} className="border border-border/30 shadow-sm hover:shadow-md transition-shadow"><CardContent className="p-4 flex items-start gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 shrink-0"><Icon className="h-5 w-5 text-primary" /></div>
                <div><p className="font-semibold text-foreground text-sm">{f.title}</p><p className="text-xs text-muted-foreground mt-0.5">{f.desc}</p></div>
              </CardContent></Card>
            ); })}
          </div>

          {/* Installation */}
          <h2 className="text-xl sm:text-2xl font-bold text-foreground text-center mb-6">How to Install (2 Minutes)</h2>
          <Card className="border-2 border-primary/20 shadow-lg mb-4"><CardContent className="p-5 sm:p-6">
            <div className="space-y-4">
              <div className="flex items-start gap-3"><div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground text-sm font-bold shrink-0">1</div><div><p className="font-semibold text-foreground text-sm">Download the extension</p><p className="text-xs text-muted-foreground mt-0.5">Click the download button above. A ZIP file (96KB) will save to your computer.</p></div></div>
              <div className="flex items-start gap-3"><div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground text-sm font-bold shrink-0">2</div><div><p className="font-semibold text-foreground text-sm">Extract the ZIP</p><p className="text-xs text-muted-foreground mt-0.5">Right-click the ZIP file → "Extract All" (Windows) or double-click (Mac). Remember the folder location.</p></div></div>
              <div className="flex items-start gap-3"><div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground text-sm font-bold shrink-0">3</div><div><p className="font-semibold text-foreground text-sm">Open Chrome extensions page</p><p className="text-xs text-muted-foreground mt-0.5">Type <code className="bg-muted px-1.5 py-0.5 rounded text-xs">chrome://extensions/</code> in your browser address bar and press Enter.</p></div></div>
              <div className="flex items-start gap-3"><div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground text-sm font-bold shrink-0">4</div><div><p className="font-semibold text-foreground text-sm">Turn on Developer mode</p><p className="text-xs text-muted-foreground mt-0.5">Click the "Developer mode" toggle in the top right corner of the extensions page.</p></div></div>
              <div className="flex items-start gap-3"><div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground text-sm font-bold shrink-0">5</div><div><p className="font-semibold text-foreground text-sm">Click "Load unpacked"</p><p className="text-xs text-muted-foreground mt-0.5">Click "Load unpacked" button → select the extracted folder → extension is installed! The QREndlessPro icon appears in your toolbar.</p></div></div>
            </div>
          </CardContent></Card>

          {/* Also works on */}
          <div className="grid grid-cols-3 gap-3 mb-8">
            <div className="text-center p-3 rounded-xl bg-muted/30 border border-border/20"><p className="text-sm font-semibold text-foreground">Chrome</p><p className="text-[10px] text-muted-foreground">Google Chrome</p></div>
            <div className="text-center p-3 rounded-xl bg-muted/30 border border-border/20"><p className="text-sm font-semibold text-foreground">Edge</p><p className="text-[10px] text-muted-foreground">Microsoft Edge</p></div>
            <div className="text-center p-3 rounded-xl bg-muted/30 border border-border/20"><p className="text-sm font-semibold text-foreground">Brave</p><p className="text-[10px] text-muted-foreground">Brave Browser</p></div>
          </div>

          {/* Trust badges */}
          <div className="grid grid-cols-3 gap-3 mb-8">
            <div className="text-center p-3 rounded-xl bg-muted/30 border border-border/20"><Shield className="h-6 w-6 text-emerald-600 dark:text-emerald-400 mx-auto mb-1" /><p className="text-[10px] font-semibold text-foreground">100% Offline</p><p className="text-[9px] text-muted-foreground">No server needed</p></div>
            <div className="text-center p-3 rounded-xl bg-muted/30 border border-border/20"><Zap className="h-6 w-6 text-amber-600 dark:text-amber-400 mx-auto mb-1" /><p className="text-[10px] font-semibold text-foreground">Super Fast</p><p className="text-[9px] text-muted-foreground">96KB total</p></div>
            <div className="text-center p-3 rounded-xl bg-muted/30 border border-border/20"><CheckCircle2 className="h-6 w-6 text-primary mx-auto mb-1" /><p className="text-[10px] font-semibold text-foreground">No Tracking</p><p className="text-[9px] text-muted-foreground">Zero data collection</p></div>
          </div>

          {/* FAQ */}
          <h2 className="text-xl sm:text-2xl font-bold text-foreground text-center mb-6">Common Questions</h2>
          <div className="space-y-2 mb-8">
            {[{q:'Is this extension free?',a:'Yes, completely free. No premium tiers, no watermarks, no sign-up. GPL open source.'},{q:'Does it work offline?',a:'Yes. All QR code generation and scanning happens in your browser. No internet needed after install.'},{q:'Is my data safe?',a:'Yes. No data is sent to any server. All QR codes are generated and stored locally in your browser.'},{q:'Do I need the Chrome Web Store?',a:'No. You download the extension directly from our website and install it using Chrome Developer mode. No Web Store account needed.'},{q:'Does it work on Edge and Brave?',a:'Yes. Any Chromium-based browser works: Chrome, Edge, Brave, Opera, Vivaldi.'}].map((f,i)=>(
              <details key={i} className="border border-border/30 rounded-xl p-4 bg-card shadow-sm"><summary className="font-semibold text-foreground text-sm cursor-pointer">{f.q}</summary><p className="text-sm text-muted-foreground mt-2 leading-relaxed">{f.a}</p></details>
            ))}
          </div>

          {/* Download CTA */}
          <div className="rounded-2xl bg-gradient-to-br from-primary/5 to-primary/10 dark:from-primary/10 dark:to-primary/20 border border-primary/20 p-6 text-center">
            <h3 className="text-lg font-bold text-foreground mb-2">Ready to Install?</h3>
            <p className="text-sm text-muted-foreground mb-4">Download the extension and install in 2 minutes. Free, offline, no sign-up.</p>
            <button onClick={handleDownload} className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-primary text-primary-foreground text-sm font-bold hover:bg-primary/90 active:scale-95 transition-all shadow-lg"><Download className="h-5 w-5" />Download Extension (96KB)</button>
            <p className="text-xs text-muted-foreground/60 mt-3">Free · GPL · No registration</p>
          </div>

          <div className="mt-8 pt-6 border-t border-border/20 text-center">
            <p className="text-[11px] text-muted-foreground/40">© {new Date().getFullYear()} QREndlessPro. Extension powered by <Link href="/" className="text-primary underline">qrendless.pro</Link> — 100% browser-based QR tools.</p>
          </div>
        </div>
      </main>

      {/* Download Modal */}
      {showModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" onClick={(e) => { if (e.target === e.currentTarget) setShowModal(false); }}>
          <div className="w-full max-w-md rounded-2xl bg-background border border-border/40 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-border/30">
              <div className="flex items-center gap-2"><div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-primary-gradient-from to-primary-gradient-to"><QrCode className="h-4 w-4 text-white" /></div><span className="font-bold text-foreground text-sm">Downloading Extension</span></div>
              <button onClick={() => setShowModal(false)} className="h-8 w-8 flex items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors" aria-label="Close"><X className="h-4 w-4" /></button>
            </div>
            <div className="p-5 space-y-4">
              {!downloadStarted ? (
                <div className="text-center py-4"><div className="inline-flex items-center justify-center h-16 w-16 rounded-full bg-primary/10 mb-3"><Clock className="h-8 w-8 text-primary animate-pulse" /></div><p className="text-sm font-semibold text-foreground">Your download starts in <span className="text-primary text-lg">{countdown}</span></p><p className="text-xs text-muted-foreground mt-1">Preparing qrendless-extension.zip (96KB)</p></div>
              ) : (
                <div className="text-center py-4"><div className="inline-flex items-center justify-center h-16 w-16 rounded-full bg-emerald-500/10 mb-3"><CheckCircle2 className="h-8 w-8 text-emerald-600 dark:text-emerald-400" /></div><p className="text-sm font-semibold text-foreground">Download started!</p><p className="text-xs text-muted-foreground mt-1">Check your downloads folder.</p></div>
              )}
              {downloadStarted && (
                <div className="rounded-lg bg-muted/50 border border-border/30 p-3 text-center">
                  <p className="text-xs text-muted-foreground mb-2">Didn't start? Click here:</p>
                  <a href={DOWNLOAD_URL} download="qrendless-extension.zip" className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"><Download className="h-3.5 w-3.5" />Download manually</a>
                </div>
              )}
              <div className="border-t border-border/20 pt-4">
                <p className="text-xs font-semibold text-foreground mb-2">Next steps after download:</p>
                <ol className="space-y-1.5">
                  <li className="text-xs text-muted-foreground flex items-start gap-2"><span className="font-bold text-primary shrink-0">1.</span>Extract the ZIP file</li>
                  <li className="text-xs text-muted-foreground flex items-start gap-2"><span className="font-bold text-primary shrink-0">2.</span>Open chrome://extensions/ in your browser</li>
                  <li className="text-xs text-muted-foreground flex items-start gap-2"><span className="font-bold text-primary shrink-0">3.</span>Turn on Developer mode → Load unpacked → select folder</li>
                </ol>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
