/**
 * QREndless — Edge-Compatible Database Client
 * ─────────────────────────────────────────────────────────────────────────────
 * Provides a Prisma client that works in BOTH environments:
 *
 * 1. Development (Node.js or Edge-simulated): Standard PrismaClient with
 *    libquery engine + SQLite — works in `bun run dev` even for edge routes
 *    because Next.js dev server runs edge routes in a Node.js worker.
 *
 * 2. Cloudflare Edge (Workers/Pages): PrismaClient from @prisma/client/edge
 *    with the PrismaD1 adapter connecting to Cloudflare D1 database.
 *
 * IMPORTANT: This file NEVER imports '@prisma/client' (the Node.js entry point)
 * at all — not even as a type import. This prevents webpack from bundling it
 * into the edge runtime chunk, which would cause "ReferenceError: document is
 * not defined" because the Node.js PrismaClient references `document` internally.
 *
 * The PrismaClient type is imported from '@prisma/client/edge' instead, which
 * is edge-safe and does not reference `document`.
 *
 * For production Cloudflare D1, the D1Database binding must be available as the
 * `DB` environment variable (set in wrangler.toml / Cloudflare dashboard).
 */

// ─── Type Import (edge-safe) ─────────────────────────────────────────────────
// Import the type from the EDGE entry point, not the Node.js one.
// This prevents webpack from ever bundling '@prisma/client' (Node.js) into
// the edge runtime chunk.
import type { PrismaClient } from '@prisma/client/edge'

// ─── Lazy Node.js Singleton ─────────────────────────────────────────────────
// Standard PrismaClient with libquery engine + SQLite.
// Used in local dev (including edge-routed dev mode) and non-D1 environments.
//
// IMPORTANT: Instantiated lazily using eval('require') to prevent webpack
// from statically analyzing and bundling the '@prisma/client' import.
// This is the ONLY way to guarantee webpack won't include it in the edge bundle.

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

let _nodeClient: PrismaClient | null = null

async function getNodeClient(): Promise<PrismaClient> {
  if (_nodeClient) return _nodeClient

  // Use eval to prevent webpack from statically analyzing this require.
  // This ensures '@prisma/client' (Node.js) is NEVER bundled into the
  // edge runtime webpack chunk. The eval trick makes the import opaque
  // to webpack's static analysis.
  // eslint-disable-next-line no-eval
  const { PrismaClient: NodePrismaClient } = await eval('import("@prisma/client")') as typeof import('@prisma/client')

  const logLevel = process.env.NODE_ENV === 'development' ? ['query'] : []

  _nodeClient =
    globalForPrisma.prisma ??
    new NodePrismaClient({
      log: logLevel as Array<'query'>,
    })

  if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = _nodeClient

  return _nodeClient
}

// ─── Edge (Cloudflare D1) Client ────────────────────────────────────────────
// Lazy-initialised only when running on Cloudflare Edge with a D1 binding.
// Uses PrismaClient from @prisma/client/edge + PrismaD1 driver adapter.

let edgeClient: PrismaClient | null = null

async function createEdgeD1Client(): Promise<PrismaClient> {
  const { PrismaClient: EdgePrismaClient } = await import('@prisma/client/edge')
  const { PrismaD1 } = await import('@prisma/adapter-d1')

  // In Cloudflare Workers, the D1 binding is available via process.env
  // (injected by @cloudflare/next-on-pages). The binding name 'DB' must
  // match the wrangler.toml d1_databases binding name.
  const d1Database = process.env.DB as unknown

  if (!d1Database || typeof d1Database !== 'object' || !('prepare' in (d1Database as object))) {
    throw new Error(
      'Cloudflare D1 database binding not found. ' +
      'Ensure "DB" is set in your wrangler.toml d1_databases config and ' +
      'the binding is exposed via @cloudflare/next-on-pages.'
    )
  }

  const adapter = new PrismaD1(d1Database as import('@cloudflare/workers-types').D1Database)
  return new EdgePrismaClient({ adapter }) as unknown as PrismaClient
}

// ─── Database Access ────────────────────────────────────────────────────────
// Returns the appropriate PrismaClient based on the current runtime.
//
// - Non-edge runtime (nodejs): returns the lazy Node.js singleton
// - Edge runtime + D1 available: returns the D1-backed edge client
// - Edge runtime + no D1 (local dev): falls back to Node.js singleton
//
// IMPORTANT: In Next.js dev mode, edge routes are actually run in Node.js
// workers. This means the Node.js PrismaClient works fine even for routes
// with `export const runtime = 'edge'`. The edge-only code path only
// activates in production Cloudflare Workers where D1 bindings exist.

export async function getDb(): Promise<PrismaClient> {
  const runtime = process.env.NEXT_RUNTIME || 'nodejs'

  // Non-edge → lazy Node.js singleton
  if (runtime !== 'edge') {
    return getNodeClient()
  }

  // Edge + D1 already initialised → return cached client
  if (edgeClient) {
    return edgeClient
  }

  // Edge + try to init D1 client
  try {
    edgeClient = await createEdgeD1Client()
    return edgeClient
  } catch (error) {
    console.warn('[DB] D1 client init failed, falling back to Node.js client:', error);
    // No D1 binding (local dev with edge runtime) → fall back to Node.js client
    // This works because Next.js dev server runs edge routes in Node.js workers
    return getNodeClient()
  }
}
