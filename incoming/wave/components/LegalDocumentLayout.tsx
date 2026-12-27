import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronLeft, Printer, ShieldCheck } from 'lucide-react';
import { APP_ROUTES, BRAND_LOCK, LEGAL_RELATED_LINKS } from '../config/brandConfig';
import { COLOR_LOCK, FONT_LOCK } from '../config/designTokens';
import { scrollToElementWave } from '../config/scrollUtils';

export interface LegalSection {
  id: string;
  title: string;
  content: React.ReactNode;
}

interface LegalDocumentLayoutProps {
  title: string;
  category?: string;
  summary: string;
  effectiveDate: string;
  lastUpdated: string;
  sections: LegalSection[];
}

export default function LegalDocumentLayout({
  title,
  category = 'Legal',
  summary,
  effectiveDate,
  lastUpdated,
  sections,
}: LegalDocumentLayoutProps) {
  const { pathname } = useLocation();
  const [activeId, setActiveId] = useState<string>(sections[0]?.id ?? '');

  const jumpToSection = (id: string) => {
    setActiveId(id);
    scrollToElementWave(id);
  };

  return (
    <article className="max-w-5xl mx-auto w-full px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 pb-16 sm:pb-24">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-10 print:hidden">
        <Link to={APP_ROUTES.home} className={COLOR_LOCK.surface.backLink}>
          <ChevronLeft size={16} className="group-hover:-translate-x-0.5 transition-transform" /> Back to Home
        </Link>

        <button
          type="button"
          onClick={() => window.print()}
          className={`inline-flex items-center gap-2 px-4 py-2.5 ${COLOR_LOCK.surface.secondaryBtn}`}
        >
          <Printer size={14} aria-hidden="true" />
          <span>Print Page</span>
        </button>
      </div>

      {/* QREndless Hero Header */}
      <header className="mb-12">
        <div className={`${COLOR_LOCK.surface.pill} mb-5`}>
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>{BRAND_LOCK.name} · {category}</span>
        </div>

        <h1 className={`${FONT_LOCK.role.heroH1} mb-5`}>
          {title}
        </h1>

        <p className={`${FONT_LOCK.role.leadCopy} max-w-3xl mb-8`}>
          {summary}
        </p>

        {/* QREndless Metadata Cards */}
        <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className={`${COLOR_LOCK.surface.cardCompact} p-5 shadow-sm`}>
            <dt className={`${FONT_LOCK.role.eyebrow} text-slate-400 mb-1.5`}>
              Effective Date
            </dt>
            <dd className={`text-sm ${FONT_LOCK.role.cardH3}`}>
              {effectiveDate}
            </dd>
          </div>
          <div className={`${COLOR_LOCK.surface.cardCompact} p-5 shadow-sm`}>
            <dt className={`${FONT_LOCK.role.eyebrow} text-slate-400 mb-1.5`}>
              Last Updated
            </dt>
            <dd className={`text-sm ${FONT_LOCK.role.cardH3}`}>
              {lastUpdated}
            </dd>
          </div>
          <div className={`${COLOR_LOCK.surface.cardCompact} p-5 shadow-sm`}>
            <dt className={`${FONT_LOCK.role.eyebrow} text-slate-400 mb-1.5`}>
              Applies To
            </dt>
            <dd className={`text-sm ${FONT_LOCK.role.cardH3}`}>
              {BRAND_LOCK.name} Web Studio
            </dd>
          </div>
          <div className={`${COLOR_LOCK.surface.cardCompact} p-5 shadow-sm`}>
            <dt className={`${FONT_LOCK.role.eyebrow} text-slate-400 mb-1.5`}>
              Support Contact
            </dt>
            <dd>
              <a
                href={`mailto:${BRAND_LOCK.supportEmail}`}
                className="text-sm font-black tracking-tight text-primary-600 dark:text-primary-400 hover:underline underline-offset-4 break-all"
              >
                {BRAND_LOCK.supportEmail}
              </a>
            </dd>
          </div>
        </dl>
      </header>

      {/* Mobile Table of Contents Card */}
      <nav
        aria-label="Table of contents"
        className="lg:hidden mb-8 bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700 p-6 shadow-sm print:hidden"
      >
        <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 mb-4">
          On This Page
        </p>
        <ol className="space-y-2.5">
          {sections.map((section, idx) => (
            <li key={section.id}>
              <button
                type="button"
                onClick={() => jumpToSection(section.id)}
                className="text-left text-xs font-black uppercase tracking-tight text-slate-700 dark:text-slate-200 hover:text-primary-600 transition-colors cursor-pointer"
              >
                <span className="text-primary-600 mr-2">{idx + 1}.</span>
                {section.title}
              </button>
            </li>
          ))}
        </ol>
      </nav>

      {/* Main Content + QREndless Sidebar */}
      <div className="grid lg:grid-cols-[250px_minmax(0,1fr)] gap-8 items-start">
        <aside className="hidden lg:block sticky top-24 bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700 p-6 shadow-sm print:hidden">
          <nav aria-label="On this page">
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 mb-4">
              On This Page
            </p>
            <ol className="space-y-1.5">
              {sections.map((section, idx) => {
                const isActive = activeId === section.id;
                return (
                  <li key={section.id}>
                    <button
                      type="button"
                      onClick={() => jumpToSection(section.id)}
                      className={`text-left w-full px-3 py-2 rounded-xl text-xs font-black uppercase tracking-tight transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-primary-50 dark:bg-primary-900/30 text-primary-600 dark:text-primary-400'
                          : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-900 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      <span className="mr-1.5 opacity-60">{idx + 1}.</span>
                      {section.title}
                    </button>
                  </li>
                );
              })}
            </ol>
          </nav>

          <div className="mt-8 pt-6 border-t border-slate-200 dark:border-slate-700">
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 mb-4">
              Related Pages
            </p>
            <ul className="space-y-2">
              {LEGAL_RELATED_LINKS.map((item) => {
                const isCurrent = pathname === item.to;
                return (
                  <li key={item.to}>
                    <Link
                      to={item.to}
                      className={`block px-3 py-1.5 rounded-xl text-[11px] font-black uppercase tracking-widest transition-colors ${
                        isCurrent
                          ? 'text-primary-600 dark:text-primary-400 bg-primary-50 dark:bg-primary-900/30'
                          : 'text-slate-500 dark:text-slate-400 hover:text-primary-600 dark:hover:text-primary-400'
                      }`}
                    >
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        </aside>

        <div className="space-y-6">
          {sections.map((section, idx) => (
            <section
              key={section.id}
              id={section.id}
              className={`scroll-mt-24 ${COLOR_LOCK.surface.card} p-5 sm:p-8 shadow-sm min-w-0`}
            >
              <h2 className="text-lg sm:text-xl md:text-2xl font-black uppercase tracking-tighter text-slate-900 dark:text-white mb-4 flex items-start sm:items-center gap-3 leading-tight break-words">
                <span className="w-8 h-8 rounded-xl bg-primary-50 dark:bg-primary-900/30 text-primary-600 dark:text-primary-400 text-xs font-black flex items-center justify-center shrink-0">
                  {idx + 1}
                </span>
                <span className="min-w-0">{section.title}</span>
              </h2>
              <div className={`space-y-4 min-w-0 ${FONT_LOCK.role.bodyCopy}`}>
                {section.content}
              </div>
            </section>
          ))}
        </div>
      </div>

      {/* Mobile Related Pages Card */}
      <footer className={`lg:hidden mt-10 ${COLOR_LOCK.surface.card} p-6 print:hidden`}>
        <p className={`${FONT_LOCK.role.microLabel} text-slate-400 mb-4`}>
          Related Pages
        </p>
        <div className="flex flex-wrap gap-2">
          {LEGAL_RELATED_LINKS.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[10px] font-black uppercase tracking-widest text-slate-600 dark:text-slate-300 hover:border-primary-500 hover:text-primary-600 transition-colors"
            >
              {item.label}
            </Link>
          ))}
        </div>
      </footer>
    </article>
  );
}
