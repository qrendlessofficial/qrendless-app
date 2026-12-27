import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, QrCode, ShieldCheck } from 'lucide-react';
import { APP_ROUTES, BRAND_LOCK } from '../config/brandConfig';
import { COLOR_LOCK, FONT_LOCK, RESPONSIVE_LOCK } from '../config/designTokens';
import { ABOUT_CORE_QR_TOOLS } from '../config/featuresRegistry';

export default function AboutPage() {
  return (
    <article className="max-w-5xl mx-auto w-full px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 pb-16 sm:pb-24">
      <div className="mb-10">
        <Link to={APP_ROUTES.home} className={COLOR_LOCK.surface.backLink}>
          <ChevronLeft size={16} className="group-hover:-translate-x-0.5 transition-transform" /> Back to Home
        </Link>
      </div>

      {/* QREndless Hero Header */}
      <header className="mb-12">
        <div className={`${COLOR_LOCK.surface.pill} mb-5`}>
          <QrCode className="w-3.5 h-3.5" /> {BRAND_LOCK.name} · About Us
        </div>

        <h1 className={`${FONT_LOCK.role.heroH1} mb-5`}>
          About <span className="text-primary-500">{BRAND_LOCK.name}</span>
        </h1>

        <p className={`${FONT_LOCK.role.leadCopy} max-w-3xl`}>
          A privacy-first toolkit of 260+ free browser tools — QR codes, barcodes, PDF, image, and calculator utilities. 100% free, browser-based, no sign-up.
        </p>
      </header>

      {/* QREndless Stat Cards */}
      <dl className={`${RESPONSIVE_LOCK.grid.stats4} mb-10 sm:mb-12`}>
        {[
          { value: '1,420+', label: 'QR Code Types' },
          { value: '260+', label: 'Free Tools' },
          { value: '7', label: 'Export Formats' },
          { value: '100%', label: 'Free Forever' },
        ].map((stat) => (
          <div
            key={stat.label}
            className="bg-white dark:bg-slate-800 rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-slate-700 p-4 sm:p-6 shadow-sm min-w-0"
          >
            <dt className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">
              {stat.label}
            </dt>
            <dd className="text-2xl min-[380px]:text-3xl md:text-4xl font-black tracking-tighter text-primary-600 dark:text-primary-400">
              {stat.value}
            </dd>
          </div>
        ))}
      </dl>

      {/* QREndless Content Sections */}
      <div className="space-y-8">
        <section className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700 p-6 sm:p-8 shadow-sm">
          <h2 className="text-2xl md:text-3xl font-black uppercase tracking-tighter text-slate-900 dark:text-white mb-4">
            Who We Are &amp; Mission
          </h2>
          <div className="space-y-4 text-sm sm:text-base font-medium leading-relaxed text-slate-600 dark:text-slate-300 max-w-4xl">
            <p>
              QREndless is a free, browser-based toolkit designed for individuals, businesses, and developers who need a reliable, privacy-respecting way to create, customize, scan, decode, and enhance QR codes — no sign-up, no watermarks.
            </p>
            <p>
              We built QREndless because every free generator forced a watermark, an account wall, or server uploads just to render a simple code. Everything runs quietly in your browser tab and hands you a clean file.
            </p>
          </div>
        </section>

        <section className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700 p-6 sm:p-8 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <h2 className="text-2xl md:text-3xl font-black uppercase tracking-tighter text-slate-900 dark:text-white">
              Our 7 Core QR Tools
            </h2>
            <span className="px-3 py-1 rounded-full bg-primary-50 dark:bg-primary-900/30 text-primary-600 text-[10px] font-black uppercase tracking-widest border border-primary-100 dark:border-primary-800">
              Client-Side Engine
            </span>
          </div>
          <ul className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {ABOUT_CORE_QR_TOOLS.map((tool) => (
              <li
                key={tool.name}
                className={`p-5 ${COLOR_LOCK.surface.subCard}`}
              >
                <p className={`text-xs ${FONT_LOCK.role.cardH3} mb-1.5`}>
                  {tool.name}
                </p>
                <p className="text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-400 leading-relaxed">
                  {tool.desc}
                </p>
              </li>
            ))}
          </ul>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <section className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700 p-6 sm:p-8 shadow-sm">
            <div className="inline-flex items-center gap-2 text-primary-600 text-[10px] font-black uppercase tracking-widest mb-3">
              <ShieldCheck className="w-4 h-4" /> Zero Server Storage
            </div>
            <h2 className="text-xl md:text-2xl font-black uppercase tracking-tighter text-slate-900 dark:text-white mb-4">
              Export Formats &amp; Privacy
            </h2>
            <div className="space-y-4 text-sm font-medium leading-relaxed text-slate-600 dark:text-slate-300">
              <p>
                Every QR code downloads in 7 formats: PNG, SVG, PDF, JPG, WebP, EPS, and Transparent PNG. Bulk codes export as print-ready Grid PDFs (3×3, 4×4, 5×5) or ZIP archives.
              </p>
              <p>
                All processing happens locally in your browser — never uploaded to our servers unless you create an optional share link for a very large design (auto-deleted after 30 days).
              </p>
            </div>
          </section>

          <section className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700 p-6 sm:p-8 shadow-sm">
            <div className="inline-flex items-center gap-2 text-primary-600 text-[10px] font-black uppercase tracking-widest mb-3">
              Ecosystem
            </div>
            <h2 className="text-xl md:text-2xl font-black uppercase tracking-tighter text-slate-900 dark:text-white mb-4">
              Beyond the Website
            </h2>
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                <p className="text-xs font-black uppercase tracking-tight text-slate-900 dark:text-white mb-1">
                  Chrome Extension
                </p>
                <p className="text-sm font-medium text-slate-600 dark:text-slate-400 leading-relaxed">
                  QREndless QR Toolkit for Chrome, Edge, and Brave — generate and scan QR codes from any page. 100% local, no tracking, 96KB.
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                <p className="text-xs font-black uppercase tracking-tight text-slate-900 dark:text-white mb-1">
                  WordPress Plugin
                </p>
                <p className="text-sm font-medium text-slate-600 dark:text-slate-400 leading-relaxed">
                  QREndless QR Tools for WordPress — 6 tools, Gutenberg blocks, shortcodes, and auto-created SEO pages.
                </p>
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* QREndless Footer Navigation Row */}
      <footer className="mt-12 pt-8 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
        <a
          href={`mailto:${BRAND_LOCK.supportEmail}`}
          className={`inline-flex items-center gap-2 px-5 py-3 min-h-[44px] max-w-full break-all ${COLOR_LOCK.surface.primaryBtn} text-[10px]`}
        >
          <span>{BRAND_LOCK.supportEmail}</span> <ChevronRight size={14} className="shrink-0" />
        </a>
        <div className="flex flex-wrap gap-2">
          {[
            { label: 'Privacy Policy', to: APP_ROUTES.privacy },
            { label: 'Terms of Service', to: APP_ROUTES.terms },
            { label: 'Sitemap', to: APP_ROUTES.sitemap },
          ].map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className={`px-4 py-2.5 ${COLOR_LOCK.surface.secondaryBtn}`}
            >
              {item.label}
            </Link>
          ))}
        </div>
      </footer>
    </article>
  );
}
