/**
 * QREndless — Database Client
 * ─────────────────────────────────────────────────────────────────────────────
 * Provides a Prisma client for local development (Node.js + SQLite).
 *
 * Production database access on Cloudflare Pages uses the /functions/ directory
 * (Cloudflare Pages Functions), which access D1 directly via context.env.DB.
 * This file is only used in local development.
 *
 * NOTE: @opennextjs/cloudflare was removed from dependencies because it
 * transitively depends on lru-cache@11 (ESM-only) which breaks webpack's
 * require() interop with "_lruCache is not a constructor". Since the static
 * export app doesn't use OpenNext at runtime, it's not needed.
 */

// ─── Type Import (edge-safe) ─────────────────────────────────────────────────
import type { PrismaClient } from '@prisma/client/edge'

// ─── Lazy Node.js Singleton ─────────────────────────────────────────────────
// Standard PrismaClient with libquery engine + SQLite.
// Used in local dev and non-Cloudflare environments.

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

let _nodeClient: PrismaClient | null = null

async function getNodeClient(): Promise<PrismaClient> {
  if (_nodeClient) return _nodeClient

  // Dynamic import of the Node.js PrismaClient — only used in dev/local.
  const { PrismaClient: NodePrismaClient } = await import('@prisma/client')

  const logLevel = process.env.NODE_ENV === 'development' ? ['query'] : []

  _nodeClient =
    globalForPrisma.prisma ??
    new NodePrismaClient({
      log: logLevel as Array<'query'>,
    })

  if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = _nodeClient

  return _nodeClient
}

// ─── Database Access ────────────────────────────────────────────────────────
// Returns the Node.js PrismaClient for local development.
// Production Cloudflare Pages Functions access D1 directly via context.env.DB.

export async function getDb(): Promise<PrismaClient> {
  return getNodeClient()
}
