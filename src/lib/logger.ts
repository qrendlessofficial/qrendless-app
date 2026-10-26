/**
 * Silent Logger — Production-Safe Console Wrapper
 * ──────────────────────────────────────────────────
 * Replaces raw `console.log/warn/error` calls with a wrapper that:
 * - In development: logs everything normally
 * - In production: log/info/debug discarded; warn/error always emitted
 *
 * Usage:
 *   import { logger } from '@/lib/logger';
 *   logger.log('debug info', data);   // dev only
 *   logger.warn('warning', details);  // ALWAYS visible (real degradation signal)
 *   logger.error('error', err);       // ALWAYS visible (real failure signal)
 *
 * log/info/debug stay silent in production (noise + noise-only data).
 * warn/error are always emitted to the console: they mark genuine failure
 * paths (storage failures, restore failures, decode fallbacks) and hiding
 * them made production defects undiagnosable. For aggregated monitoring,
 * add a monitoring service (Sentry, LogRocket, etc.) on top.
 */

const isDev = typeof process !== 'undefined' && process.env.NODE_ENV === 'development';

export const logger = {
  log: isDev ? console.log.bind(console) : () => {},
  warn: console.warn.bind(console),
  error: console.error.bind(console),
  info: isDev ? console.info.bind(console) : () => {},
  debug: isDev ? console.debug.bind(console) : () => {},
};
