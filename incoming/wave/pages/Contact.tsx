import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, ChevronLeft, Copy, Mail } from 'lucide-react';
import { APP_ROUTES, BRAND_LOCK } from '../config/brandConfig';
import { COLOR_LOCK, FONT_LOCK, RESPONSIVE_LOCK } from '../config/designTokens';

const SUPPORT_EMAIL = BRAND_LOCK.supportEmail;

const TOPICS = [
  'Technical issue',
  'Bug report',
  'Feature request',
  'Extension & plugin support',
  'Business inquiry',
];

export default function ContactPage() {
  const [name, setName] = useState('');
  const [topic, setTopic] = useState(TOPICS[0]);
  const [message, setMessage] = useState('');
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');
  const [openedDraft, setOpenedDraft] = useState(false);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(SUPPORT_EMAIL);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = SUPPORT_EMAIL;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) {
      setError('Please enter a short message before opening your email draft.');
      setOpenedDraft(false);
      return;
    }
    setError('');
    const subject = `[QREndless] ${topic}`;
    const body = `${message.trim()}\n\n---\n${name.trim() ? `From: ${name.trim()}` : 'Sent from QREndless Contact page'}`;
    window.location.href = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    setOpenedDraft(true);
  };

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
          <Mail className="w-3.5 h-3.5" /> {BRAND_LOCK.name} · Support &amp; Inquiries
        </div>

        <h1 className={`${FONT_LOCK.role.heroH1} mb-5`}>
          Contact <span className="text-primary-500">Us</span>
        </h1>

        <p className={`${FONT_LOCK.role.leadCopy} max-w-3xl`}>
          We&apos;re here to help with questions about {BRAND_LOCK.name} tools, technical support, bug reports, or Chrome extension and WordPress plugin issues.
        </p>
      </header>

      {/* QREndless Info Cards */}
      <dl className={`${RESPONSIVE_LOCK.grid.statsStack4} mb-10 sm:mb-12`}>
        <div className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700 p-6 shadow-sm">
          <dt className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">Email</dt>
          <dd className="flex flex-col items-start gap-2">
            <a
              href={`mailto:${SUPPORT_EMAIL}`}
              className="text-sm font-black tracking-tight text-primary-600 dark:text-primary-400 hover:underline underline-offset-4 break-all"
            >
              {SUPPORT_EMAIL}
            </a>
            <button
              type="button"
              onClick={handleCopyEmail}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[10px] font-black uppercase tracking-widest text-slate-600 dark:text-slate-300 hover:border-primary-500 hover:text-primary-600 transition-colors cursor-pointer"
            >
              {copied ? <Check size={12} className="text-emerald-600" /> : <Copy size={12} />}
              <span>{copied ? 'Copied' : 'Copy Email'}</span>
            </button>
          </dd>
        </div>

        <div className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700 p-6 shadow-sm">
          <dt className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">Response Time</dt>
          <dd className="text-lg font-black uppercase tracking-tight text-slate-900 dark:text-white">
            Within 48 Hours
          </dd>
        </div>

        <div className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700 p-6 shadow-sm">
          <dt className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">Languages</dt>
          <dd className="text-lg font-black uppercase tracking-tight text-slate-900 dark:text-white">
            English
          </dd>
        </div>

        <div className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700 p-6 shadow-sm">
          <dt className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">Support Hours</dt>
          <dd className="text-lg font-black uppercase tracking-tight text-slate-900 dark:text-white">
            Mon–Fri, 9–6 IST
          </dd>
        </div>
      </dl>

      {/* Main Content + Form */}
      <div className="grid lg:grid-cols-2 gap-8 items-start">
        <div className="space-y-4">
          {[
            { title: 'Technical issues & bug reports', desc: 'Include the page URL, your browser name and version, and what you expected versus what happened.' },
            { title: 'Feature requests', desc: 'Let us know what QR code types, export formats, or tools you would like added.' },
            { title: 'Extension & plugin support', desc: 'Mention your Chrome extension version or WordPress version so we can reproduce the issue.' },
            { title: 'Privacy & data', desc: 'Your QR data never uploads. Contact form submissions are deleted permanently within 90 days.' },
          ].map((item) => (
            <div
              key={item.title}
              className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700 p-6 shadow-sm"
            >
              <p className="text-xs font-black uppercase tracking-tight text-slate-900 dark:text-white mb-1.5">
                {item.title}
              </p>
              <p className="text-sm font-medium text-slate-600 dark:text-slate-400 leading-relaxed">
                {item.desc}
              </p>
            </div>
          ))}
        </div>

        <form
          onSubmit={handleSubmit}
          className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700 p-6 sm:p-8 shadow-xl space-y-5"
          noValidate
        >
          <h2 className="text-2xl font-black uppercase tracking-tighter text-slate-900 dark:text-white">
            Send a Message
          </h2>

          <div>
            <label
              htmlFor="c-name"
              className="block text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2"
            >
              Name (Optional)
            </label>
            <input
              id="c-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name"
              className={`w-full px-4 py-3 ${RESPONSIVE_LOCK.inputHeight} ${RESPONSIVE_LOCK.inputText} font-bold bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary-500 transition-colors`}
            />
          </div>

          <div>
            <label
              htmlFor="c-topic"
              className="block text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2"
            >
              Topic
            </label>
            <select
              id="c-topic"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              className={`w-full px-4 py-3 ${RESPONSIVE_LOCK.inputHeight} ${RESPONSIVE_LOCK.inputText} font-bold bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl text-slate-900 dark:text-white focus:outline-none focus:border-primary-500 transition-colors`}
            >
              {TOPICS.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="c-msg"
              className="block text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2"
            >
              Message
            </label>
            <textarea
              id="c-msg"
              rows={5}
              value={message}
              onChange={(e) => {
                setMessage(e.target.value);
                setError('');
                setOpenedDraft(false);
              }}
              placeholder="How can we help?"
              className={`w-full px-4 py-3 ${RESPONSIVE_LOCK.inputText} font-medium bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary-500 resize-y transition-colors`}
            />
            {error && (
              <p role="alert" className="mt-2 text-xs font-bold text-red-600 dark:text-red-400">
                {error}
              </p>
            )}
            {openedDraft && !error && (
              <p role="status" className="mt-2 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                Your email app should open with a draft to {SUPPORT_EMAIL}.
              </p>
            )}
          </div>

          <button
            type="submit"
            className="w-full sm:w-auto min-h-[48px] px-7 py-3.5 rounded-2xl bg-primary-600 hover:bg-primary-700 text-white text-xs font-black uppercase tracking-widest shadow-lg shadow-primary-500/20 transition-colors cursor-pointer"
          >
            Open Email Draft
          </button>
        </form>
      </div>
    </article>
  );
}
