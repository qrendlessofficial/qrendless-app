/**
 * Silent Logger — Production-Safe Console Wrapper
 * ──────────────────────────────────────────────────
 * Replaces raw `console.log/warn/error` calls with a wrapper that:
 * - In development: logs normally (useful for debugging)
 * - In production: silently discards (no data leaks to users)
 *
 * Usage:
 *   import { logger } from '@/lib/logger';
 *   logger.log('debug info', data);   // dev only
 *   logger.warn('warning', details);  // dev only
 *   logger.error('error', err);       // dev only (use toast for user-facing errors)
 *
 * For errors that MUST be tracked in production, use a monitoring service
 * (Sentry, LogRocket, etc.) instead of this logger.
 */

const isDev = typeof process !== 'undefined' && process.env.NODE_ENV === 'development';

export const logger = {
  log: isDev ? console.log.bind(console) : () => {},
  warn: isDev ? console.warn.bind(console) : () => {},
  error: isDev ? console.error.bind(console) : () => {},
  info: isDev ? console.info.bind(console) : () => {},
  debug: isDev ? console.debug.bind(console) : () => {},
};
