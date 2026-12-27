import React, { Suspense, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, ChevronDown, ChevronRight, LayoutGrid, Loader2 } from 'lucide-react';
import {
  getRelatedPdfTools,
  PDF_HUB_META,
  PDF_TOOLS_REGISTRY,
  type PdfToolDefinition,
} from '../config/pdfToolsRegistry';
import { getPdfToolRichContent } from '../config/pdfToolContent';
import { QRENDLESS_BLOG_META } from '../data/qrendlessBlogMeta';
import { APP_ROUTES } from '../config/brandConfig';
import { COLOR_LOCK, FONT_LOCK, RESPONSIVE_LOCK } from '../config/designTokens';
import { renderQrendlessIcon } from '../components/qrendlessIconMap';
import { PdfAllToolsDrawer } from '../components/pdf/PdfAllToolsDrawer';

const OrganizePdfTools = React.lazy(() => import('../components/pdf/OrganizePdfTools'));
const ConvertPdfTools = React.lazy(() => import('../components/pdf/ConvertPdfTools'));
const EditPdfTools = React.lazy(() => import('../components/pdf/EditPdfTools'));
const SecurityViewPdfTools = React.lazy(() => import('../components/pdf/SecurityViewPdfTools'));

interface PdfToolPageProps {
  tool: PdfToolDefinition;
}

export default function PdfToolPage({ tool }: PdfToolPageProps) {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [allToolsOpen, setAllToolsOpen] = useState(false);
  const related = getRelatedPdfTools(tool, 6);
  const rich = getPdfToolRichContent(tool);
  const guidePost = rich.guide
    ? QRENDLESS_BLOG_META.find((p) => p.slug === rich.guide?.slug)
    : undefined;

  const renderWorkspace = () => {
    switch (tool.engine) {
      case 'merge':
      case 'split':
      case 'extract-pages':
      case 'remove-pages':
      case 'reorder-pages':
      case 'organizer':
      case 'rotate':
      case 'flip':
      case 'crop':
      case 'booklet':
        return <OrganizePdfTools key={tool.mode} tool={tool} />;

      case 'images-to-pdf':
      case 'pdf-to-jpg':
      case 'pdf-to-word':
      case 'pdf-to-text':
      case 'pdf-to-html':
      case 'html-to-pdf':
      case 'pdf-to-markdown':
      case 'text-to-pdf':
      case 'ocr':
      case 'grayscale':
      case 'document-scanner':
      case 'blank-pdf':
      case 'compress':
        return <ConvertPdfTools key={tool.mode} tool={tool} />;

      case 'edit-studio':
      case 'add-text':
      case 'add-image':
      case 'annotate':
      case 'sign':
      case 'watermark':
      case 'page-numbers':
      case 'header-footer':
      case 'bates-numbering':
      case 'background':
      case 'form-maker':
      case 'form-filler':
      case 'links':
      case 'bookmarks':
      case 'attachments':
        return <EditPdfTools key={tool.mode} tool={tool} />;

      case 'protect':
      case 'unlock':
      case 'redact':
      case 'sanitize':
      case 'metadata':
      case 'viewer':
      case 'reader':
      case 'compare':
      case 'word-count':
      case 'image-extract':
        return <SecurityViewPdfTools key={tool.mode} tool={tool} />;
    }
  };

  return (
    <article className="w-full pt-6 sm:pt-8 pb-16 sm:pb-24">
      <div className="max-w-5xl mx-auto w-full px-4 sm:px-6 lg:px-8">
        {/* Compact Breadcrumb */}
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400 mb-4">
          <Link to={APP_ROUTES.home} className="hover:text-primary-600 transition-colors">
            Home
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <Link to={PDF_HUB_META.path} className="hover:text-primary-600 transition-colors">
            PDF Tools Home
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <span className="text-slate-900 dark:text-white font-bold">{tool.label}</span>
        </nav>

        {/* Compact, Well-Proportioned Hero */}
        <header className="mb-6">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className={`w-10 h-10 sm:w-11 sm:h-11 rounded-xl ${COLOR_LOCK.hubAccents.pdf} text-white flex items-center justify-center shrink-0`}>
              {renderQrendlessIcon(tool.icon, 'w-5 h-5')}
            </div>
            <div className="min-w-0">
              <h1 className={FONT_LOCK.role.toolH1}>{tool.label}</h1>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 max-w-3xl leading-relaxed">
                {tool.description}
              </p>
            </div>
          </div>
        </header>

        {/* Quick Sub-Links & All 49 Tools Drawer Trigger */}
        <nav aria-label="Related tools" className="flex items-center gap-2 overflow-x-auto pb-4 mb-2 scrollbar-none">
          <button
            type="button"
            onClick={() => setAllToolsOpen(true)}
            className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-slate-800 dark:text-slate-100 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-primary-500 hover:text-primary-600 dark:hover:text-primary-400 transition-colors whitespace-nowrap cursor-pointer"
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            All {PDF_TOOLS_REGISTRY.length} PDF Tools
          </button>
          {related.map((rel) => (
            <Link
              key={rel.mode}
              to={rel.path}
              className="shrink-0 px-3 py-1.5 rounded-lg text-xs font-semibold text-primary-600 dark:text-primary-400 bg-primary-50 dark:bg-primary-950/40 hover:bg-primary-100 dark:hover:bg-primary-900/50 transition-colors whitespace-nowrap"
            >
              {rel.label}
            </Link>
          ))}
        </nav>
      </div>

      {/* Roomy Full-Width Interactive Workspace / Post-Upload Dashboard */}
      <section className="max-w-[1440px] mx-auto w-full px-3 sm:px-6 lg:px-8 mt-4 mb-10">
        <Suspense
          fallback={
            <div className="flex items-center justify-center rounded-3xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 py-16">
              <Loader2 className="w-7 h-7 animate-spin text-primary-500" />
            </div>
          }
        >
          {renderWorkspace()}
        </Suspense>
      </section>

      <div className="max-w-5xl mx-auto w-full px-4 sm:px-6 lg:px-8">
      {/* Landing Section 1: How It Works (3-Step Editorial Guide) */}
      <section className="pt-10 pb-12 border-t border-slate-200 dark:border-slate-800">
        <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white tracking-tight mb-6">
          How to use {tool.label}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
          {rich.steps.map((step, idx) => (
            <div key={step.title} className="space-y-2">
              <p className="text-xs font-black text-primary-600 dark:text-primary-400 tabular-nums">
                0{idx + 1}.
              </p>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">{step.title}</h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{step.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Landing Section 2: Deep Guide (6 Sections) */}
      <section className="py-12 border-t border-slate-200 dark:border-slate-800">
        <div className="mb-6">
          <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white tracking-tight">
            {tool.label} deep guide
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Six key details covering how this tool handles your file, settings, quality, and output.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
          {rich.deepGuide.map((section, idx) => (
            <div
              key={section.title}
              className={`${COLOR_LOCK.surface.cardCompact} p-5 flex flex-col gap-2`}
            >
              <span className="text-xs font-black text-primary-600 dark:text-primary-400 tabular-nums">
                {String(idx + 1).padStart(2, '0')}
              </span>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white leading-snug">
                {section.title}
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                {section.body}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Landing Section 3: Complete A-to-Z Guide */}
      <section className="py-12 border-t border-slate-200 dark:border-slate-800">
        <div className="mb-6">
          <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white tracking-tight">
            Complete A-to-Z guide
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Every control, limit, preview option, and export behavior available in {tool.label}.
          </p>
        </div>
        <dl className="divide-y divide-slate-200 dark:divide-slate-800 border-y border-slate-200 dark:border-slate-800">
          {rich.aToZGuide.map((item) => (
            <div
              key={item.area}
              className="py-3.5 sm:py-4 grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-6 items-start"
            >
              <dt className="sm:col-span-4 text-sm font-bold text-slate-900 dark:text-white leading-snug">
                {item.area}
              </dt>
              <dd className="sm:col-span-8 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                {item.details}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      {/* Landing Section 4: Key Capabilities & Technical Specifications */}
      <section className="py-12 border-t border-slate-200 dark:border-slate-800">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10">
          <div className="lg:col-span-7">
            <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white tracking-tight mb-6">
              Key capabilities
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-6">
              {rich.features.map((feat) => (
                <div key={feat.title} className="space-y-1.5">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">{feat.title}</h3>
                  <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{feat.body}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5">
            <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white tracking-tight mb-6">
              Specifications
            </h2>
            <dl className="divide-y divide-slate-200 dark:divide-slate-800 border-y border-slate-200 dark:border-slate-800 text-sm">
              {rich.specs.map((spec) => (
                <div key={spec.label} className="flex items-start justify-between gap-4 py-3">
                  <dt className="text-slate-500 dark:text-slate-400 font-medium shrink-0">{spec.label}</dt>
                  <dd className="text-slate-900 dark:text-white font-semibold text-right">{spec.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      {/* Landing Section 3: Common Use Cases + Optional Matching QREndless Guide */}
      <section className="py-12 border-t border-slate-200 dark:border-slate-800">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className={rich.guide ? 'lg:col-span-7' : 'lg:col-span-12'}>
            <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white tracking-tight mb-5">
              Common use cases
            </h2>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              {rich.useCases.map((uc) => (
                <li key={uc} className="pb-3 border-b border-slate-100 dark:border-slate-800/80">
                  {uc}
                </li>
              ))}
            </ul>
          </div>

          {rich.guide && (
            <div className="lg:col-span-5">
              <p className="text-xs font-bold text-primary-600 dark:text-primary-400 mb-2">
                Related QREndless guide
              </p>
              <Link
                to={`/blog/${rich.guide.slug}`}
                className={`${COLOR_LOCK.surface.cardCompact} ${COLOR_LOCK.surface.cardHover} overflow-hidden flex flex-col group`}
              >
                {guidePost?.coverImage && (
                  <div className="aspect-video w-full bg-slate-100 dark:bg-slate-900 overflow-hidden border-b border-slate-200 dark:border-slate-700">
                    <img
                      src={guidePost.coverImage}
                      alt={guidePost.coverImageAlt || rich.guide.title}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                      className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
                    />
                  </div>
                )}
                <div className="p-5 flex flex-col gap-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                    <BookOpen className="w-4 h-4 text-primary-600 shrink-0" />
                    <span>Tutorial</span>
                    {guidePost?.readTime && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{guidePost.readTime}</span>
                      </>
                    )}
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-primary-600 transition-colors leading-snug">
                    {rich.guide.title}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    {rich.guide.summary}
                  </p>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-primary-600 pt-1">
                    Read guide <ChevronRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* Landing Section 4: FAQ Accordion */}
      <section className="py-12 border-t border-slate-200 dark:border-slate-800">
        <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white tracking-tight mb-6">
          Frequently asked questions
        </h2>
        <div className="divide-y divide-slate-200 dark:divide-slate-800 border-y border-slate-200 dark:border-slate-800">
          {rich.faqs.map((faq, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={faq.q}>
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="w-full flex items-center justify-between gap-4 py-4 text-left text-sm font-bold text-slate-900 dark:text-white hover:text-primary-600 transition-colors cursor-pointer"
                >
                  <span>{faq.q}</span>
                  <ChevronDown
                    className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <p className="pb-4 text-sm text-slate-600 dark:text-slate-400 leading-relaxed max-w-3xl">
                    {faq.a}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Landing Section 5: Related PDF Tools */}
      <section className="pt-12 border-t border-slate-200 dark:border-slate-800">
        <div className="flex items-center justify-between gap-3 mb-6">
          <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white tracking-tight">
            Related PDF tools
          </h2>
          <Link to={PDF_HUB_META.path} className="inline-flex items-center gap-1 text-xs font-bold text-primary-600 hover:underline whitespace-nowrap">
            View all 49 <ChevronRight size={14} />
          </Link>
        </div>
        <div className={RESPONSIVE_LOCK.grid.cards3}>
          {related.map((item) => (
            <Link
              key={item.mode}
              to={item.path}
              className={`${COLOR_LOCK.surface.cardCompact} ${COLOR_LOCK.surface.cardHover} p-4 group flex items-center gap-3`}
            >
              <div className="w-9 h-9 rounded-xl bg-rose-50 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                {renderQrendlessIcon(item.icon, 'w-4 h-4')}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-slate-900 dark:text-white truncate group-hover:text-primary-600 transition-colors">
                  {item.label}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                  {item.shortLabel}
                </p>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
            </Link>
          ))}
        </div>
      </section>
      </div>

      <PdfAllToolsDrawer
        open={allToolsOpen}
        onClose={() => setAllToolsOpen(false)}
        currentMode={tool.mode}
      />
    </article>
  );
}
