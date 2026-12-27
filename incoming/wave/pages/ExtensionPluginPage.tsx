import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronLeft, Download, ShieldCheck, Globe, Blocks, CheckCircle2, ArrowRight } from 'lucide-react';
import { APP_ROUTES, BRAND_LOCK } from '../config/brandConfig';
import { COLOR_LOCK, FONT_LOCK } from '../config/designTokens';

export default function ExtensionPluginPage() {
  const { pathname } = useLocation();
  const isExtension = pathname.includes('chrome-extension');
  const [installed, setInstalled] = useState(false);

  const data = isExtension ? {
    title: 'QREndless Chrome Extension',
    tag: 'Browser Extension',
    desc: 'Generate QR codes for any open browser tab, right-click highlighted text, or decode on-screen QR codes instantly with 100% client-side privacy.',
    icon: Blocks,
    version: 'v2.4.0',
    size: '1.2 MB',
    compatibility: 'Chrome, Edge, Brave, Opera',
    features: [
      'One-click tab QR generation for any active webpage URL',
      'Context menu support: right-click any selected text to instantly make a QR code',
      'On-screen QR code scanner & decoder for images on any website',
      '100% offline & client-side processing — zero server tracking or data logging',
      'Custom vector SVG & high-res PNG export straight from the extension popup'
    ],
    ctaText: installed ? 'Extension Installed Successfully' : 'Add to Chrome — Free',
  } : {
    title: 'QREndless WordPress Plugin',
    tag: 'CMS Plugin',
    desc: 'Embed crisp QR shortcodes, WooCommerce product barcodes, and contact cards directly inside WordPress pages and posts.',
    icon: Globe,
    version: 'v3.1.2',
    size: '840 KB',
    compatibility: 'WordPress 5.8 to 6.x+, WooCommerce',
    features: [
      'Simple Gutenberg blocks and shortcodes: [qrendless_qr data="..."]',
      'Automatic WooCommerce product SKU and inventory barcode generation',
      'Lightweight vanilla JavaScript execution with zero external API calls or bloat',
      'High-speed SVG rendering for lightning-fast site page speed scores',
      'Full translation & multisite network compatibility'
    ],
    ctaText: installed ? 'Plugin Downloaded' : 'Download WordPress Plugin (.zip)',
  };

  const IconComp = data.icon;

  const handleAction = () => {
    setInstalled(true);
    setTimeout(() => setInstalled(false), 3500);
  };

  return (
    <article className="max-w-5xl mx-auto w-full px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 pb-16 sm:pb-24">
      {/* Back Button */}
      <div className="mb-8">
        <Link to={APP_ROUTES.home} className={COLOR_LOCK.surface.backLink}>
          <ChevronLeft size={16} /> Back to Home
        </Link>
      </div>

      {/* Hero Header */}
      <header className="mb-12">
        <div className={`${COLOR_LOCK.surface.pill} mb-5`}>
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>{BRAND_LOCK.name} · {data.tag}</span>
        </div>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8">
          <div>
            <h1 className={`${FONT_LOCK.role.heroH1} mb-3`}>
              {data.title}
            </h1>
            <p className={`${FONT_LOCK.role.leadCopy} max-w-2xl`}>
              {data.desc}
            </p>
          </div>
          <div className="shrink-0">
            <button
              type="button"
              onClick={handleAction}
              className={`${COLOR_LOCK.surface.primaryBtn} px-8 py-4 inline-flex items-center gap-2.5 text-sm`}
            >
              <Download size={18} />
              <span>{data.ctaText}</span>
            </button>
            {installed && (
              <p className="text-[11px] font-bold text-emerald-600 mt-2 text-center">
                ✓ Ready for deployment
              </p>
            )}
          </div>
        </div>

        {/* Specs Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className={`${COLOR_LOCK.surface.cardCompact} p-5 shadow-sm`}>
            <p className={`${FONT_LOCK.role.eyebrow} text-slate-400 mb-1`}>Version</p>
            <p className="text-sm font-black text-slate-900 dark:text-white">{data.version}</p>
          </div>
          <div className={`${COLOR_LOCK.surface.cardCompact} p-5 shadow-sm`}>
            <p className={`${FONT_LOCK.role.eyebrow} text-slate-400 mb-1`}>Package Size</p>
            <p className="text-sm font-black text-slate-900 dark:text-white">{data.size}</p>
          </div>
          <div className={`${COLOR_LOCK.surface.cardCompact} p-5 shadow-sm`}>
            <p className={`${FONT_LOCK.role.eyebrow} text-slate-400 mb-1`}>Compatibility</p>
            <p className="text-sm font-black text-slate-900 dark:text-white">{data.compatibility}</p>
          </div>
        </div>
      </header>

      {/* Features List */}
      <section className={`${COLOR_LOCK.surface.card} p-6 sm:p-10 mb-12 shadow-sm`}>
        <h2 className="text-xl sm:text-2xl font-black uppercase tracking-tight text-slate-900 dark:text-white mb-6 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary-600 text-white flex items-center justify-center shadow-md">
            <IconComp className="w-5 h-5" />
          </div>
          <span>Key Features &amp; Capabilities</span>
        </h2>
        <ul className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {data.features.map((feat, idx) => (
            <li key={idx} className="flex items-start gap-3 p-4 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-800">
              <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200 leading-relaxed">{feat}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* Bottom CTA Banner */}
      <div className="bg-slate-900 rounded-3xl p-8 sm:p-12 text-center text-white relative overflow-hidden shadow-2xl">
        <div className="absolute top-0 right-0 w-96 h-96 bg-primary-600/10 blur-[120px] rounded-full pointer-events-none" />
        <h2 className="text-2xl sm:text-3xl font-black uppercase tracking-tight mb-4 relative">
          Ready to streamline your workflow?
        </h2>
        <p className="text-slate-400 text-sm max-w-xl mx-auto mb-8 relative font-medium leading-relaxed">
          {isExtension ? 'Install the QREndless extension today and generate codes instantly from your browser toolbar.' : 'Empower your WordPress site with lightweight, high-performance QR and barcode shortcodes.'}
        </p>
        <button
          type="button"
          onClick={handleAction}
          className="relative inline-flex items-center gap-2 bg-white text-primary-700 px-8 py-4 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-slate-100 transition-all shadow-xl cursor-pointer"
        >
          <span>{data.ctaText}</span>
          <ArrowRight size={16} />
        </button>
      </div>
    </article>
  );
}
