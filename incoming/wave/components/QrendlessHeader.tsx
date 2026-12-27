import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Bookmark,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  History as HistoryIcon,
  Home as HomeIcon,
  Menu,
  Moon,
  QrCode,
  Search,
  Sun,
  Trash2,
  X,
} from 'lucide-react';
import {
  HEADER_CATEGORIES,
  type HeaderCategorySection,
  type HeaderNavItem,
} from '../data/qrendlessHeaderData';
import { renderQrendlessIcon } from './qrendlessIconMap';
import { APP_ROUTES, BRAND_LOCK, STORAGE_KEYS, WORKSPACE_EVENTS } from '../config/brandConfig';
import { RESPONSIVE_LOCK } from '../config/designTokens';
import { acquireScrollLockWave } from '../config/scrollUtils';

interface StoredQrRecord {
  id: string;
  mode: string;
  preset: string;
  fg: string;
  format?: string;
  payload: string;
  createdAt: string;
}

interface MobileSearchEntry extends HeaderNavItem {
  categoryKey: HeaderCategorySection['key'];
  categoryLabel: string;
}

const MOBILE_SEARCH_INDEX: MobileSearchEntry[] = HEADER_CATEGORIES.flatMap((cat) =>
  cat.items.map((item) => ({
    ...item,
    categoryKey: cat.key,
    categoryLabel: cat.fullLabel,
  }))
);

function pathsMatch(currentPathname: string, itemHref: string): boolean {
  const norm = (p: string) => (p.length > 1 && p.endsWith('/') ? p.slice(0, -1) : p);
  return norm(currentPathname) === norm(itemHref);
}

function CategoryDropdown({
  section,
  currentPath,
  isOpen,
  onToggle,
  onClose,
}: {
  section: HeaderCategorySection;
  currentPath: string;
  isOpen: boolean;
  onToggle: () => void;
  onClose: () => void;
}) {
  const isActive = section.items.some((item) => pathsMatch(currentPath, item.href));

  return (
    <div className="relative">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        aria-haspopup="menu"
        className={`flex items-center gap-1 shrink-0 rounded-xl px-2.5 py-2 text-[10px] font-black uppercase tracking-widest transition-colors cursor-pointer ${
          isActive
            ? 'bg-gradient-to-br from-primary-500 to-primary-700 text-white shadow-md shadow-primary-500/20'
            : isOpen
              ? 'text-primary-600 dark:text-primary-400 bg-primary-50 dark:bg-primary-900/30'
              : 'text-slate-600 dark:text-slate-400 hover:text-primary-500 hover:bg-slate-100/80 dark:hover:bg-slate-800/80'
        }`}
      >
        <span className="whitespace-nowrap">{section.label}</span>
        <ChevronDown
          className={`h-3 w-3 transition-transform duration-150 ${isOpen ? 'rotate-180' : ''}`}
        />
      </button>

      {isOpen && (
        <div
          role="menu"
          aria-label={section.fullLabel}
          data-lenis-prevent="true"
          className="absolute left-0 top-full mt-2 w-64 max-h-[62vh] overflow-y-auto overscroll-contain custom-scrollbar rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl p-1.5 z-[120]"
        >
          {section.items.map((tool) => {
            const active = pathsMatch(currentPath, tool.href);
            return (
              <Link
                key={tool.href}
                to={tool.href}
                title={tool.title}
                role="menuitem"
                onClick={onClose}
                className={`group flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-colors ${
                  active
                    ? 'bg-primary-50 dark:bg-primary-900/30 text-primary-600 dark:text-primary-400 font-black'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-primary-500'
                }`}
              >
                {renderQrendlessIcon(
                  tool.icon,
                  active
                    ? 'h-3.5 w-3.5 shrink-0 text-primary-600 dark:text-primary-400'
                    : 'h-3.5 w-3.5 shrink-0 text-slate-400 dark:text-slate-500 group-hover:text-primary-500 transition-colors'
                )}
                <span className="flex-1 truncate">{tool.label}</span>
                {active && (
                  <Check className="h-3.5 w-3.5 shrink-0 text-primary-600 dark:text-primary-400" />
                )}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function QrendlessHeader({
  darkMode,
  setDarkMode,
}: {
  darkMode: boolean;
  setDarkMode: (v: boolean) => void;
}) {
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [expandedMobileCat, setExpandedMobileCat] = useState<string | null>('qr');
  const [mobileQuery, setMobileQuery] = useState('');
  const [workspaceDrawer, setWorkspaceDrawer] = useState<'designs' | 'history' | null>(null);
  const [workspaceItems, setWorkspaceItems] = useState<StoredQrRecord[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const navContainerRef = useRef<HTMLDivElement>(null);
  const location = useLocation();

  const loadWorkspaceRecords = (kind: 'designs' | 'history') => {
    try {
      const storageKey = kind === 'designs' ? STORAGE_KEYS.qrDesigns : STORAGE_KEYS.qrHistory;
      const parsed = JSON.parse(localStorage.getItem(storageKey) || '[]');
      setWorkspaceItems(Array.isArray(parsed) ? parsed : []);
    } catch {
      setWorkspaceItems([]);
    }
  };

  const mobileSearchResults = useMemo(() => {
    const q = mobileQuery.trim().toLowerCase();
    if (!q) return [];
    const tokens = q.split(/\s+/).filter(Boolean);
    return MOBILE_SEARCH_INDEX.filter((item) => {
      const hay = `${item.label} ${item.title} ${item.categoryLabel} ${item.href}`.toLowerCase();
      return tokens.every((tok) => hay.includes(tok));
    }).slice(0, 14);
  }, [mobileQuery]);

  useEffect(() => {
    setOpenDropdown(null);
    setMobileMenuOpen(false);
    setMobileQuery('');
  }, [location.pathname]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (navContainerRef.current && !navContainerRef.current.contains(e.target as Node)) {
        setOpenDropdown(null);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenDropdown(null);
        setMobileMenuOpen(false);
        setWorkspaceDrawer(null);
      }
    };
    const openDesignsListener = () => {
      loadWorkspaceRecords('designs');
      setWorkspaceDrawer('designs');
    };
    const openHistoryListener = () => {
      loadWorkspaceRecords('history');
      setWorkspaceDrawer('history');
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleKey);
    window.addEventListener(WORKSPACE_EVENTS.openDesigns, openDesignsListener);
    window.addEventListener(WORKSPACE_EVENTS.openHistory, openHistoryListener);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleKey);
      window.removeEventListener(WORKSPACE_EVENTS.openDesigns, openDesignsListener);
      window.removeEventListener(WORKSPACE_EVENTS.openHistory, openHistoryListener);
    };
  }, []);

  useEffect(() => {
    if (!mobileMenuOpen && !workspaceDrawer) return;
    return acquireScrollLockWave();
  }, [mobileMenuOpen, workspaceDrawer]);

  const handleOpenMyDesigns = () => {
    window.dispatchEvent(new CustomEvent(WORKSPACE_EVENTS.openDesigns));
  };

  const handleOpenHistory = () => {
    window.dispatchEvent(new CustomEvent(WORKSPACE_EVENTS.openHistory));
  };

  const handleClearWorkspace = () => {
    if (!workspaceDrawer) return;
    const key = workspaceDrawer === 'designs' ? STORAGE_KEYS.qrDesigns : STORAGE_KEYS.qrHistory;
    localStorage.removeItem(key);
    setWorkspaceItems([]);
  };

  const handleCopyPayload = async (id: string, payload: string) => {
    try {
      await navigator.clipboard.writeText(payload);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1500);
    } catch {
      // Ignore clipboard permission denial
    }
  };

  const isHome = location.pathname === APP_ROUTES.home;
  const isBlog = location.pathname.startsWith('/blog');

  return (
    <>
      <header
        className={`fixed top-0 inset-x-0 z-[90] w-full border-b border-slate-200 dark:border-slate-800 ${
          mobileMenuOpen
            ? 'bg-white dark:bg-slate-900'
            : 'bg-white/95 dark:bg-slate-900/95 backdrop-blur-md'
        }`}
      >
        <div
          ref={navContainerRef}
          className="max-w-7xl mx-auto px-3 sm:px-4 h-16 flex items-center justify-between gap-1.5 sm:gap-4"
        >
          {/* Brand Lockup */}
          <Link to={APP_ROUTES.home} className="flex items-center gap-2 sm:gap-3 shrink-0 group">
            <div className="w-9 h-9 sm:w-10 sm:h-10 bg-gradient-to-br from-primary-500 to-primary-700 rounded-xl flex items-center justify-center text-white shadow-lg shadow-primary-500/20 group-hover:scale-110 group-hover:rotate-3 transition-all duration-300 shrink-0">
              <QrCode className="w-5 h-5" />
            </div>
            <span className="hidden min-[360px]:inline text-xl sm:text-2xl font-black tracking-tighter text-slate-900 dark:text-white uppercase whitespace-nowrap leading-none">
              {BRAND_LOCK.name}<span className="text-primary-500">.</span>
            </span>
          </Link>

          {/* Desktop Category Dropdowns */}
          <nav className="hidden lg:flex items-center gap-1.5 ml-2" aria-label="Tool navigation">
            {HEADER_CATEGORIES.map((section) => (
              <CategoryDropdown
                key={section.key}
                section={section}
                currentPath={location.pathname}
                isOpen={openDropdown === section.key}
                onToggle={() =>
                  setOpenDropdown((prev) => (prev === section.key ? null : section.key))
                }
                onClose={() => setOpenDropdown(null)}
              />
            ))}
            <Link
              to={APP_ROUTES.blog}
              className={`px-2.5 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-colors whitespace-nowrap ${
                isBlog
                  ? 'text-primary-600 dark:text-primary-400'
                  : 'text-slate-600 dark:text-slate-400 hover:text-primary-500'
              }`}
            >
              Blog
            </Link>
          </nav>

          <div className="flex-1" />

          {/* Right Controls: My Designs, History, Theme, 3-Line Hamburger */}
          <div className="flex items-center gap-1 sm:gap-2 shrink-0">

            <button
              type="button"
              onClick={handleOpenMyDesigns}
              title="My Designs"
              aria-label="My Designs"
              className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-primary-500 transition-colors cursor-pointer"
            >
              <Bookmark size={20} />
            </button>

            <button
              type="button"
              onClick={handleOpenHistory}
              title="History"
              aria-label="History"
              className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-primary-500 transition-colors cursor-pointer"
            >
              <HistoryIcon size={20} />
            </button>

            <button
              type="button"
              onClick={() => setDarkMode(!darkMode)}
              title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              aria-label="Toggle Dark Mode"
              className="relative w-9 h-9 flex items-center justify-center rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400 active:scale-90 transition-all duration-200 cursor-pointer"
            >
              <Sun
                size={20}
                className={`absolute transition-all duration-300 ease-out ${
                  darkMode
                    ? 'opacity-100 rotate-0 scale-100'
                    : 'opacity-0 -rotate-90 scale-50 pointer-events-none'
                }`}
              />
              <Moon
                size={20}
                className={`absolute transition-all duration-300 ease-out ${
                  darkMode
                    ? 'opacity-0 rotate-90 scale-50 pointer-events-none'
                    : 'opacity-100 rotate-0 scale-100'
                }`}
              />
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              className="lg:hidden p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400 transition-colors cursor-pointer"
            >
              {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>
      </header>
      <div className="h-16 shrink-0" aria-hidden="true" />

      {/* Full-Screen 3-Line Hamburger Overlay (Covers 0 -> 100dvh with solid opaque header bar; zero background bleed-through) */}
      {mobileMenuOpen && (
        <div
          data-lenis-prevent="true"
          className="lg:hidden fixed inset-0 z-[120] h-[100dvh] w-full bg-white dark:bg-slate-900 flex flex-col overflow-hidden overscroll-none"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
        >
          {/* Solid Pinned Overlay Top Bar */}
          <div className="h-16 shrink-0 w-full bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800">
            <div className="max-w-7xl mx-auto px-3 sm:px-4 h-full flex items-center justify-between gap-1.5 sm:gap-4">
              <Link
                to={APP_ROUTES.home}
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2 sm:gap-3 shrink-0 group"
              >
                <div className="w-9 h-9 sm:w-10 sm:h-10 bg-gradient-to-br from-primary-500 to-primary-700 rounded-xl flex items-center justify-center text-white shadow-lg shadow-primary-500/20 shrink-0">
                  <QrCode className="w-5 h-5" />
                </div>
                <span className="hidden min-[360px]:inline text-xl sm:text-2xl font-black tracking-tighter text-slate-900 dark:text-white uppercase whitespace-nowrap leading-none">
                  {BRAND_LOCK.name}<span className="text-primary-500">.</span>
                </span>
              </Link>

              <div className="flex items-center gap-1 sm:gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    handleOpenMyDesigns();
                  }}
                  title="My Designs"
                  aria-label="My Designs"
                  className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-primary-500 transition-colors cursor-pointer"
                >
                  <Bookmark size={20} />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    handleOpenHistory();
                  }}
                  title="History"
                  aria-label="History"
                  className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-primary-500 transition-colors cursor-pointer"
                >
                  <HistoryIcon size={20} />
                </button>
                <button
                  type="button"
                  onClick={() => setDarkMode(!darkMode)}
                  title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
                  aria-label="Toggle Dark Mode"
                  className="relative w-9 h-9 flex items-center justify-center rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400 active:scale-90 transition-all duration-200 cursor-pointer"
                >
                  <Sun
                    size={20}
                    className={`absolute transition-all duration-300 ease-out ${
                      darkMode
                        ? 'opacity-100 rotate-0 scale-100'
                        : 'opacity-0 -rotate-90 scale-50 pointer-events-none'
                    }`}
                  />
                  <Moon
                    size={20}
                    className={`absolute transition-all duration-300 ease-out ${
                      darkMode
                        ? 'opacity-0 rotate-90 scale-50 pointer-events-none'
                        : 'opacity-100 rotate-0 scale-100'
                    }`}
                  />
                </button>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close navigation menu"
                  aria-expanded={true}
                  className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400 transition-colors cursor-pointer"
                >
                  <X size={24} />
                </button>
              </div>
            </div>
          </div>

          <div
            data-lenis-prevent="true"
            className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y custom-scrollbar bg-white dark:bg-slate-900"
          >
          <div className="p-4 sm:p-6 pb-[max(3.5rem,env(safe-area-inset-bottom))] flex flex-col gap-2">
            {/* Mobile-Only Search Bar Inside 3-Line Hamburger */}
            <div className="mb-3">
              <div className="flex items-center gap-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl px-3.5 sm:px-4 py-2.5 focus-within:border-primary-500 transition-colors">
                <Search className="h-4 w-4 shrink-0 text-primary-500" aria-hidden="true" />
                <input
                  type="search"
                  value={mobileQuery}
                  onChange={(e) => setMobileQuery(e.target.value)}
                  placeholder="Search 264+ tools..."
                  aria-label="Search tools in mobile menu"
                  className={`w-full min-w-0 bg-transparent border-none outline-none ${RESPONSIVE_LOCK.inputText} font-bold text-slate-900 dark:text-white placeholder:text-slate-400`}
                />
                {mobileQuery && (
                  <button
                    type="button"
                    onClick={() => setMobileQuery('')}
                    aria-label="Clear mobile search"
                    className="p-1 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>

              {mobileQuery.trim().length > 0 && (
                <div
                  data-lenis-prevent="true"
                  className="mt-2 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 p-2 space-y-1 max-h-64 overflow-y-auto overscroll-contain custom-scrollbar"
                >
                  {mobileSearchResults.length > 0 ? (
                    mobileSearchResults.map((tool) => (
                      <Link
                        key={`${tool.categoryKey}-${tool.href}`}
                        to={tool.href}
                        onClick={() => {
                          setMobileQuery('');
                          setMobileMenuOpen(false);
                        }}
                        className="flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl bg-white dark:bg-slate-900 hover:bg-primary-50 dark:hover:bg-primary-900/30 transition-colors"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          {renderQrendlessIcon(tool.icon, 'h-4 w-4 shrink-0 text-primary-500')}
                          <div className="min-w-0">
                            <p className="text-xs font-black uppercase tracking-tight text-slate-900 dark:text-white truncate">
                              {tool.label}
                            </p>
                            <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 truncate">
                              {tool.categoryLabel}
                            </p>
                          </div>
                        </div>
                        <ArrowRight className="h-3.5 w-3.5 shrink-0 text-primary-500" />
                      </Link>
                    ))
                  ) : (
                    <p className="py-4 text-center text-xs font-black uppercase tracking-widest text-slate-500">
                      No matching tools found
                    </p>
                  )}
                </div>
              )}
            </div>

            <Link
              to="/"
              onClick={() => setMobileMenuOpen(false)}
              className={`p-4 text-2xl font-black uppercase tracking-tighter border-b border-slate-100 dark:border-slate-800 flex items-center justify-between ${
                isHome ? 'text-primary-600 dark:text-primary-400' : 'text-slate-900 dark:text-white'
              }`}
            >
              <span>Home</span>
              <HomeIcon size={20} className="opacity-60" />
            </Link>

            {/* Bold Uppercase QREndless Tool Category Accordions inside Mobile Menu */}
            <div className="pt-2 space-y-1">
              {HEADER_CATEGORIES.map((section) => {
                const isExpanded = expandedMobileCat === section.key;
                return (
                  <div
                    key={section.key}
                    className="border-b border-slate-100 dark:border-slate-800"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedMobileCat((prev) =>
                          prev === section.key ? null : section.key
                        )
                      }
                      aria-expanded={isExpanded}
                      className="w-full p-4 flex items-center justify-between text-xl font-black uppercase tracking-tighter text-slate-900 dark:text-white hover:text-primary-500 transition-colors cursor-pointer"
                    >
                      <span>{section.fullLabel}</span>
                      <ChevronRight
                        size={20}
                        className={`transition-transform duration-200 text-slate-400 ${
                          isExpanded ? 'rotate-90 text-primary-500' : ''
                        }`}
                      />
                    </button>

                    {isExpanded && (
                      <div className="px-4 pb-4 grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                        {section.items.map((tool) => {
                          const active = pathsMatch(location.pathname, tool.href);
                          return (
                            <Link
                              key={tool.href}
                              to={tool.href}
                              title={tool.title}
                              onClick={() => setMobileMenuOpen(false)}
                              className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-black uppercase tracking-tight transition-colors ${
                                active
                                  ? 'bg-gradient-to-br from-primary-500 to-primary-700 text-white shadow-sm'
                                  : 'bg-slate-50 dark:bg-slate-800/80 text-slate-800 dark:text-slate-100 hover:bg-primary-50 dark:hover:bg-primary-900/30 hover:text-primary-600'
                              }`}
                            >
                              {renderQrendlessIcon(
                                tool.icon,
                                active
                                  ? 'h-4 w-4 shrink-0 text-white'
                                  : 'h-4 w-4 shrink-0 text-primary-500'
                              )}
                              <span className="truncate">{tool.label}</span>
                            </Link>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Blog placed cleanly at the end after all category accordions */}
            <Link
              to="/blog/"
              onClick={() => setMobileMenuOpen(false)}
              className={`p-4 text-2xl font-black uppercase tracking-tighter border-b border-slate-100 dark:border-slate-800 flex items-center justify-between ${
                isBlog ? 'text-primary-600 dark:text-primary-400' : 'text-slate-900 dark:text-white'
              }`}
            >
              <span>Blog</span>
              <BookOpen size={20} className="opacity-60" />
            </Link>

            <div className="mt-6 px-4 pb-8">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary-50 dark:bg-primary-900/30 text-primary-600 text-[10px] font-black uppercase tracking-widest border border-primary-100 dark:border-primary-800">
                <QrCode className="w-4 h-4" /> All 264+ Browser Tools Client-Side
              </div>
            </div>
          </div>
          </div>
        </div>
      )}

      {/* Workspace Drawer Modal for My Designs / History */}
      {workspaceDrawer && (
        <div
          className="fixed inset-0 z-[130] bg-slate-900/50 backdrop-blur-sm flex justify-end"
          onClick={() => setWorkspaceDrawer(null)}
          role="dialog"
          aria-modal="true"
          aria-label={workspaceDrawer === 'designs' ? 'Saved QR Designs' : 'Recent QR Exports'}
        >
          <div
            data-lenis-prevent="true"
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-md h-full bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 shadow-2xl p-4 sm:p-6 ${RESPONSIVE_LOCK.safeBottom} flex flex-col`}
          >
            <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
              <div>
                <p className="text-[10px] font-black uppercase tracking-widest text-primary-600">
                  {BRAND_LOCK.name} Local Storage
                </p>
                <h2 className="text-xl font-black uppercase tracking-tighter text-slate-900 dark:text-white">
                  {workspaceDrawer === 'designs' ? 'My Designs' : 'Export History'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setWorkspaceDrawer(null)}
                aria-label="Close drawer"
                className="p-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-primary-600 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto overscroll-contain custom-scrollbar py-5 space-y-3">
              {workspaceItems.length === 0 ? (
                <div className="p-8 rounded-3xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-center">
                  <QrCode className="w-8 h-8 text-primary-500 mx-auto mb-3" />
                  <p className="text-xs font-black uppercase tracking-tight text-slate-900 dark:text-white mb-1">
                    {workspaceDrawer === 'designs' ? 'No Saved Designs Yet' : 'No QR Exports Yet'}
                  </p>
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    {workspaceDrawer === 'designs'
                      ? 'Save custom styles in the QR Customizer to access them locally here.'
                      : 'Download any QR code in PNG, SVG, JPG, PDF, WebP, or EPS from Quick QR to log it locally.'}
                  </p>
                </div>
              ) : (
                workspaceItems.map((entry) => (
                  <div
                    key={entry.id}
                    className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0 border border-black/10"
                          style={{ backgroundColor: entry.fg }}
                        />
                        <span className="text-[10px] font-black uppercase tracking-widest text-primary-600">
                          {entry.mode} · {entry.preset}
                        </span>
                        {entry.format && (
                          <span className="px-2 py-0.5 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[9px] font-black uppercase tracking-widest text-slate-500">
                            {entry.format}
                          </span>
                        )}
                      </div>
                      <p className="text-xs font-bold text-slate-800 dark:text-slate-200 break-all line-clamp-2">
                        {entry.payload}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopyPayload(entry.id, entry.payload)}
                      aria-label="Copy QR payload"
                      className="p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-primary-600 shrink-0 cursor-pointer"
                    >
                      {copiedId === entry.id ? (
                        <Check size={14} className="text-emerald-600" />
                      ) : (
                        <Copy size={14} />
                      )}
                    </button>
                  </div>
                ))
              )}
            </div>

            {workspaceItems.length > 0 && (
              <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
                <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                  Stored locally in browser
                </span>
                <button
                  type="button"
                  onClick={handleClearWorkspace}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[10px] font-black uppercase tracking-widest text-rose-600 hover:border-rose-500 cursor-pointer"
                >
                  <Trash2 size={12} /> Clear
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
