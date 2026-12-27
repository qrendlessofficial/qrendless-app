
import { 
  Loader2
} from 'lucide-react';
import React, { useCallback, useEffect, useState, Suspense } from 'react';
import { flushSync } from 'react-dom';
import { HashRouter, Link, Route, Routes, useLocation } from 'react-router-dom';
import QrendlessHeader from './components/QrendlessHeader';
import QrendlessFooter from './components/QrendlessFooter';
import { APP_ROUTES, BRAND_LOCK, resolveRouteSeo, STORAGE_KEYS } from './config/brandConfig';
import { RESPONSIVE_LOCK } from './config/designTokens';
import { scrollToTopWave } from './config/scrollUtils';
import {
  applyThemeInstant,
  cleanupThemeTransitionClasses,
  runThemeTransitionWave,
} from './config/themeUtils';
import { PDF_TOOLS_REGISTRY } from './config/pdfToolsRegistry';

const BlogPage = React.lazy(() => import('./pages/Blog'));
const BlogPostPage = React.lazy(() => import('./pages/BlogPost'));
const HomePage = React.lazy(() => import('./pages/Home'));
const LegalPage = React.lazy(() => import('./pages/Legal'));
const ContactPage = React.lazy(() => import('./pages/Contact'));
const AboutPage = React.lazy(() => import('./pages/About'));
const DisclaimerPage = React.lazy(() => import('./pages/Disclaimer'));
const SitemapPage = React.lazy(() => import('./pages/SitemapPage'));
const PdfHubPage = React.lazy(() => import('./pages/PdfHub'));
const PdfToolPage = React.lazy(() => import('./pages/PdfToolPage'));
const ExtensionPluginPage = React.lazy(() => import('./pages/ExtensionPluginPage'));

const ScrollToTop = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    scrollToTopWave();
  }, [pathname]);
  return null;
};

const SEOHandler = () => {
  const location = useLocation();

  useEffect(() => {
    const seo = resolveRouteSeo(location.pathname);
    document.title = seo.title;
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) metaDesc.setAttribute('content', seo.description);
  }, [location.pathname]);

  return null;
};

const CookieConsent = () => {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const consent = localStorage.getItem(STORAGE_KEYS.cookieConsent);
    if (!consent) {
      const timer = setTimeout(() => setIsVisible(true), 2000);
      return () => clearTimeout(timer);
    }
  }, []);

  const handleAccept = () => {
    localStorage.setItem(STORAGE_KEYS.cookieConsent, 'true');
    setIsVisible(false);
  };

  if (!isVisible) return null;

  return (
    <div className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-4 right-4 sm:bottom-6 sm:left-auto sm:right-6 sm:w-96 max-w-[calc(100vw-2rem)] z-[85]">
      <div className="bg-slate-900 dark:bg-white text-white dark:text-slate-900 p-5 sm:p-6 rounded-3xl sm:rounded-[2rem] shadow-2xl border border-slate-800 dark:border-slate-200">
        <h4 className="text-xs font-black uppercase tracking-widest mb-2">Cookie Notice</h4>
        <p className="text-[10px] font-medium leading-relaxed mb-4 opacity-80 uppercase tracking-tight">
          We use cookies to enhance your experience and deliver personalized ads. By continuing to use {BRAND_LOCK.name}, you agree to our privacy policy.
        </p>
        <div className="flex gap-2">
          <button 
            onClick={handleAccept}
            className="flex-grow min-h-[44px] bg-primary-600 hover:bg-primary-700 text-white text-[10px] font-black uppercase tracking-widest py-3 rounded-2xl transition-all cursor-pointer"
          >
            Accept All
          </button>
          <Link 
            to={APP_ROUTES.privacy}
            className="px-4 min-h-[44px] flex items-center justify-center border border-slate-700 dark:border-slate-300 text-[10px] font-black uppercase tracking-widest rounded-2xl hover:bg-slate-800 dark:hover:bg-slate-100 transition-all"
          >
            Details
          </Link>
        </div>
      </div>
    </div>
  );
};

export default function App() {
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem(STORAGE_KEYS.theme) === 'dark');

  useEffect(() => {
    applyThemeInstant(localStorage.getItem(STORAGE_KEYS.theme) === 'dark');
  }, []);

  useEffect(() => {
    return () => cleanupThemeTransitionClasses();
  }, []);

  const handleSetDarkMode = useCallback((nextIsDark: boolean) => {
    runThemeTransitionWave(nextIsDark, () => {
      flushSync(() => {
        setDarkMode(nextIsDark);
      });
    });
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'd') {
        e.preventDefault();
        handleSetDarkMode(!document.documentElement.classList.contains('dark'));
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleSetDarkMode]);

  return (
    <HashRouter>
      <ScrollToTop />
      <SEOHandler />
      <CookieConsent />
      <div className={RESPONSIVE_LOCK.rootShell}>
        <QrendlessHeader darkMode={darkMode} setDarkMode={handleSetDarkMode} />
        <main className="flex-grow w-full min-w-0">
          <Suspense fallback={<div className="flex items-center justify-center min-h-[50vh]"><Loader2 className="w-8 h-8 animate-spin text-primary-500" /></div>}>
            <Routes>
              <Route path={APP_ROUTES.home} element={<HomePage />} />
              <Route path="/blog" element={<BlogPage />} />
              <Route path="/blog/:slug" element={<BlogPostPage />} />
              <Route path={APP_ROUTES.contact} element={<ContactPage />} />
              <Route path={APP_ROUTES.about} element={<AboutPage />} />
              <Route path={APP_ROUTES.disclaimer} element={<DisclaimerPage />} />
              <Route path={APP_ROUTES.sitemap} element={<SitemapPage />} />
              <Route path="/sitemap-page" element={<SitemapPage />} />
              <Route path={APP_ROUTES.privacy} element={<LegalPage title="Privacy Policy" />} />
              <Route path={APP_ROUTES.terms} element={<LegalPage title="Terms of Service" />} />
              <Route path={APP_ROUTES.cookies} element={<LegalPage title="Cookie Policy" />} />
              <Route path={APP_ROUTES.pdf} element={<PdfHubPage />} />
              <Route path="/chrome-extension/" element={<ExtensionPluginPage />} />
              <Route path="/wordpress-plugin/" element={<ExtensionPluginPage />} />
              {PDF_TOOLS_REGISTRY.map((tool) => (
                <Route
                  key={tool.mode}
                  path={tool.path}
                  element={<PdfToolPage tool={tool} />}
                />
              ))}
              
              <Route path="*" element={<HomePage />} />
            </Routes>
          </Suspense>
        </main>
        <QrendlessFooter />
      </div>
    </HashRouter>
  );
}
