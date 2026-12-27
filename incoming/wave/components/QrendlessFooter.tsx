import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  Briefcase,
  CalendarDays,
  ChevronRight,
  CreditCard,
  FolderOpen,
  Globe,
  GraduationCap,
  Heart,
  Lock,
  Mail,
  QrCode,
  Share2,
  Shield,
  Users,
  type LucideIcon,
} from 'lucide-react';
import {
  FOOTER_BLOG_POSTS,
  FOOTER_BOTTOM_LINKS,
  FOOTER_CATEGORIES,
  FOOTER_GROUPS,
  FOOTER_LEGAL_LINKS,
  FOOTER_SERVICES,
  FOOTER_TOOLS,
  type FooterGroup,
} from '../data/qrendlessFooterData';
import { renderQrendlessIcon } from './qrendlessIconMap';
import { APP_ROUTES, BRAND_LOCK } from '../config/brandConfig';

const CATEGORY_ICONS: Record<number, LucideIcon> = {
  1: Mail,
  2: Share2,
  3: CreditCard,
  4: Briefcase,
  5: Users,
  6: CalendarDays,
  7: GraduationCap,
  8: Heart,
};

function ExpandableGroup({ group }: { group: FooterGroup }) {
  const [expanded, setExpanded] = useState(false);
  const over = group.items.length > group.cap;

  return (
    <div className="text-center md:text-left">
      <h4 className="font-black text-[10px] uppercase tracking-[0.2em] mb-8 text-slate-900 dark:text-white">
        {group.title}
      </h4>
      <ul
        id={`footer-group-${group.key}`}
        className="space-y-3 text-xs font-bold text-slate-500 uppercase tracking-widest"
        role="list"
      >
        {group.items.map((item, idx) => {
          const isHidden = idx >= group.cap && !expanded;
          return (
            <li key={item.href} className={isHidden ? 'hidden' : undefined}>
              <Link
                to={item.href}
                className={
                  item.isHub
                    ? 'inline-flex items-center gap-2 text-primary-600 dark:text-primary-400 hover:text-primary-500 transition-colors font-black'
                    : 'inline-flex items-center gap-2 hover:text-primary-500 transition-colors'
                }
              >
                {renderQrendlessIcon(
                  item.icon,
                  item.isHub
                    ? 'h-3.5 w-3.5 text-primary-600 dark:text-primary-400 shrink-0'
                    : 'h-3.5 w-3.5 text-slate-400 dark:text-slate-500 shrink-0'
                )}
                <span className="truncate">{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
      {over && (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          aria-expanded={expanded}
          aria-controls={`footer-group-${group.key}`}
          className="mt-5 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 hover:border-primary-500 text-slate-700 dark:text-slate-200 hover:text-primary-500 border border-slate-200 dark:border-slate-800 text-[10px] font-black uppercase tracking-widest transition-all cursor-pointer"
        >
          <ChevronRight
            className={`h-3 w-3 transition-transform ${expanded ? 'rotate-90' : ''}`}
          />
          <span>
            {expanded ? 'Show less' : `+${group.items.length - group.cap} more ${group.unit}`}
          </span>
        </button>
      )}
    </div>
  );
}

export default function QrendlessFooter() {
  return (
    <footer
      className="bg-slate-50 dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 pt-14 sm:pt-20 pb-8 sm:pb-10 mt-auto w-full"
      role="contentinfo"
    >
      <div className="max-w-7xl mx-auto px-3.5 sm:px-4 md:px-6">
        {/* Band 1: Brand + Core Columns (stacks on mobile, 2-col on tablet, 6-col on lg+) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-10 lg:gap-8 mb-14 sm:mb-16">
          {/* Column 1: Brand & About (spans 2 on sm+ and lg+) */}
          <div className="space-y-6 text-center sm:text-left sm:col-span-2 lg:col-span-2">
            <Link
              to={APP_ROUTES.home}
              className="flex items-center justify-center md:justify-start gap-3 group"
            >
              <div className="w-8 h-8 bg-gradient-to-br from-primary-500 to-primary-700 rounded-lg flex items-center justify-center text-white shadow-md group-hover:rotate-6 transition-transform shrink-0">
                <QrCode className="w-4 h-4" />
              </div>
              <span className="text-xl font-black text-slate-900 dark:text-white uppercase tracking-tighter">
                {BRAND_LOCK.name}<span className="text-primary-500">.</span>
              </span>
            </Link>

            <p className="text-slate-500 text-sm leading-relaxed font-medium max-w-sm mx-auto md:mx-0">
              {BRAND_LOCK.footerDescription}
            </p>

            <div className="flex flex-wrap justify-center md:justify-start gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary-50 dark:bg-primary-900/30 text-primary-600 dark:text-primary-400 border border-primary-100 dark:border-primary-800 text-[10px] font-black uppercase tracking-widest">
                <Shield className="h-3 w-3 shrink-0" />
                Zero-Upload
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary-50 dark:bg-primary-900/30 text-primary-600 dark:text-primary-400 border border-primary-100 dark:border-primary-800 text-[10px] font-black uppercase tracking-widest">
                <Lock className="h-3 w-3 shrink-0" />
                Client-Side
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary-50 dark:bg-primary-900/30 text-primary-600 dark:text-primary-400 border border-primary-100 dark:border-primary-800 text-[10px] font-black uppercase tracking-widest">
                <Globe className="h-3 w-3 shrink-0" />
                Runs Locally
              </span>
            </div>

            <div className="flex items-center justify-center md:justify-start gap-3">
              <a
                href={BRAND_LOCK.redditUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${BRAND_LOCK.name} on Reddit`}
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-500 dark:text-slate-400 transition-all hover:border-primary-500 hover:bg-primary-600 hover:text-white shadow-sm"
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
                  <path d="M12 0C5.373 0 0 5.373 0 12c0 3.314 1.343 6.314 3.515 8.485l-2.286 2.286C.775 23.225 1.097 24 1.738 24H12c6.627 0 12-5.373 12-12S18.627 0 12 0Zm4.388 3.199c1.104 0 1.999.895 1.999 1.999 0 1.105-.895 2-1.999 2-.946 0-1.739-.657-1.947-1.539v.002c-1.147.162-2.032 1.15-2.032 2.341v.007c1.776.067 3.4.567 4.686 1.363.473-.363 1.064-.58 1.707-.58 1.547 0 2.802 1.254 2.802 2.802 0 1.117-.655 2.081-1.601 2.531-.088 3.256-3.637 5.876-7.997 5.876-4.361 0-7.905-2.617-7.998-5.87-.954-.447-1.614-1.415-1.614-2.538 0-1.548 1.255-2.802 2.803-2.802.645 0 1.239.218 1.712.585 1.275-.79 2.881-1.291 4.64-1.365v-.01c0-1.663 1.263-3.034 2.88-3.207.188-.911.993-1.595 1.959-1.595Zm-8.085 8.376c-.784 0-1.459.78-1.506 1.797-.047 1.016.64 1.429 1.426 1.429.786 0 1.371-.369 1.418-1.385.047-1.017-.553-1.841-1.338-1.841Zm7.406 0c-.786 0-1.385.824-1.338 1.841.047 1.017.634 1.385 1.418 1.385.785 0 1.473-.413 1.426-1.429-.046-1.017-.721-1.797-1.506-1.797Zm-3.703 4.013c-.974 0-1.907.048-2.77.135-.147.015-.241.168-.183.305.483 1.154 1.622 1.964 2.953 1.964 1.33 0 2.47-.81 2.953-1.964.057-.137-.037-.29-.184-.305-.863-.087-1.795-.135-2.769-.135Z" />
                </svg>
              </a>
              <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                Follow us on Reddit
              </span>
            </div>
          </div>

          {/* Column 2: QR Tools */}
          <div className="text-center md:text-left">
            <h4 className="font-black text-[10px] uppercase tracking-[0.2em] mb-8 text-slate-900 dark:text-white">
              QR Tools
            </h4>
            <ul className="space-y-4 text-xs font-bold text-slate-500 uppercase tracking-widest" role="list">
              {FOOTER_TOOLS.map((tool) => (
                <li key={tool.href}>
                  <Link
                    to={tool.href}
                    className="inline-flex items-center gap-2 hover:text-primary-500 transition-colors"
                  >
                    {renderQrendlessIcon(tool.icon, 'h-3.5 w-3.5 text-primary-500/80 shrink-0')}
                    <span>{tool.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: Categories */}
          <div className="text-center md:text-left">
            <h4 className="font-black text-[10px] uppercase tracking-[0.2em] mb-8 text-slate-900 dark:text-white">
              Categories
            </h4>
            <ul className="space-y-4 text-xs font-bold text-slate-500 uppercase tracking-widest" role="list">
              {FOOTER_CATEGORIES.map((cat) => {
                const CatIcon = CATEGORY_ICONS[cat.id] ?? FolderOpen;
                return (
                  <li key={cat.id}>
                    <Link
                      to={cat.href}
                      className="inline-flex items-center gap-2 hover:text-primary-500 transition-colors"
                    >
                      <CatIcon className="h-3.5 w-3.5 text-slate-400 dark:text-slate-500 shrink-0" />
                      <span>{cat.name}</span>
                    </Link>
                  </li>
                );
              })}
              <li>
                <Link
                  to="/qr-generator/"
                  className="inline-flex items-center gap-1.5 text-primary-600 dark:text-primary-400 hover:text-primary-500 font-black transition-colors"
                >
                  <FolderOpen className="h-3.5 w-3.5 shrink-0" />
                  <span>All 38 Categories</span>
                  <ChevronRight className="h-3.5 w-3.5 shrink-0" />
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 4: Blog & Resources */}
          <div className="text-center md:text-left">
            <h4 className="font-black text-[10px] uppercase tracking-[0.2em] mb-8 text-slate-900 dark:text-white">
              Blog &amp; Resources
            </h4>
            <ul className="space-y-4" role="list">
              <li>
                <Link
                  to={APP_ROUTES.blog}
                  className="group inline-flex items-start gap-2.5 text-left"
                >
                  <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-primary-500 to-primary-700 text-white shadow-sm shrink-0 mt-0.5">
                    <BookOpen className="h-3.5 w-3.5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-black uppercase tracking-widest text-primary-600 dark:text-primary-400 group-hover:text-primary-500 transition-colors leading-tight">
                      Blog
                    </p>
                    <p className="text-[11px] font-medium text-slate-500 leading-snug mt-0.5 line-clamp-1">
                      Browse all articles &amp; guides
                    </p>
                  </div>
                </Link>
              </li>
              {FOOTER_BLOG_POSTS.map((post) => (
                <li key={post.slug}>
                  <Link
                    to={post.href}
                    className="group inline-flex items-start gap-2.5 text-left"
                  >
                    <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary-50 dark:bg-primary-900/30 text-primary-600 dark:text-primary-400 group-hover:bg-primary-600 group-hover:text-white transition-colors shrink-0 mt-0.5">
                      {renderQrendlessIcon(post.icon, 'h-3.5 w-3.5')}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200 group-hover:text-primary-500 transition-colors leading-tight">
                        {post.title}
                      </p>
                      <p className="text-[11px] font-medium text-slate-500 leading-snug mt-0.5 line-clamp-1">
                        {post.desc}
                      </p>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 5: Services + Compliance / About & Legal */}
          <div className="text-center md:text-left">
            <h4 className="font-black text-[10px] uppercase tracking-[0.2em] mb-8 text-slate-900 dark:text-white">
              Services
            </h4>
            <ul className="space-y-4 text-xs font-bold text-slate-500 uppercase tracking-widest mb-10" role="list">
              {FOOTER_SERVICES.map((item) => (
                <li key={item.href}>
                  <Link
                    to={item.href}
                    className="inline-flex items-center gap-2 hover:text-primary-500 transition-colors"
                  >
                    {renderQrendlessIcon(item.icon, 'h-3.5 w-3.5 text-slate-400 shrink-0')}
                    <span>{item.label}</span>
                  </Link>
                </li>
              ))}
            </ul>

            <h4 className="font-black text-[10px] uppercase tracking-[0.2em] mb-6 text-slate-900 dark:text-white">
              About &amp; Legal
            </h4>
            <ul className="space-y-4 text-xs font-bold text-slate-500 uppercase tracking-widest" role="list">
              {FOOTER_LEGAL_LINKS.map((item) => (
                <li key={item.href}>
                  <Link
                    to={item.href}
                    className="inline-flex items-center gap-2 hover:text-primary-500 transition-colors"
                  >
                    {renderQrendlessIcon(item.icon, 'h-3.5 w-3.5 text-slate-400 shrink-0')}
                    <span>{item.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Band 2: Barcode Tools · Generators · PDF Tools · Calculators · Image Tools */}
        <div className="py-10 sm:py-12 border-t border-slate-200 dark:border-slate-800 grid grid-cols-1 min-[420px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-8 sm:gap-10">
          {FOOTER_GROUPS.map((group) => (
            <ExpandableGroup key={group.key} group={group} />
          ))}
        </div>

        {/* Bottom Bar: Copyright, Legal Links & Trust Badges */}
        <div className="pt-8 border-t border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row justify-between items-center gap-4 text-[10px] font-black uppercase tracking-widest text-slate-400">
          <p className="text-center lg:text-left">
            &copy; {new Date().getFullYear()} {BRAND_LOCK.name}. {BRAND_LOCK.copyrightSuffix}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
            {FOOTER_BOTTOM_LINKS.map((item) => (
              <Link
                key={item.href}
                to={item.href}
                className="hover:text-primary-500 transition-colors"
              >
                {item.label}
              </Link>
            ))}
          </div>

        </div>
      </div>
    </footer>
  );
}
