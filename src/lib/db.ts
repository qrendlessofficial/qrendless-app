/**
 * QREndless — Database Client (OpenNext + Cloudflare)
 * ─────────────────────────────────────────────────────────────────────────────
 * Provides a Prisma client that works in BOTH environments:
 *
 * 1. Development (Node.js): Standard PrismaClient with libquery engine + SQLite.
 *    Works in `bun run dev` and local testing.
 *
 * 2. Production (Cloudflare Workers via @opennextjs/cloudflare): PrismaClient
 *    from @prisma/client/edge with the PrismaD1 adapter connecting to
 *    Cloudflare D1 database. Bindings are accessed via getCloudflareContext()
 *    from @opennextjs/cloudflare.
 *
 * IMPORTANT: With @opennextjs/cloudflare, routes do NOT use
 * `export const runtime = 'edge'`. OpenNext handles the runtime automatically.
 * The D1 binding is accessed through getCloudflareContext().env.DB instead of
 * process.env.DB.
 *
 * NOTE: The @opennextjs/cloudflare import uses a variable-based dynamic import
 * to prevent webpack from statically analyzing and bundling it. This is needed
 * because @opennextjs/cloudflare depends on lru-cache@11 (ESM-only) which
 * breaks webpack's require() interop with "_lruCache is not a constructor".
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
  // This is lazy so that @prisma/client (Node.js) is never imported in
  // the Cloudflare Workers bundle.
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

// ─── Edge (Cloudflare D1) Client ────────────────────────────────────────────
// Used when running on Cloudflare Workers via @opennextjs/cloudflare.
// Accesses the D1 binding through getCloudflareContext() from the OpenNext
// Cloudflare adapter.

let edgeClient: PrismaClient | null = null

async function createEdgeD1Client(): Promise<PrismaClient> {
  const { PrismaClient: EdgePrismaClient } = await import('@prisma/client/edge')
  const { PrismaD1 } = await import('@prisma/adapter-d1')

  // Use a variable-based dynamic import to prevent webpack from statically
  // analyzing and bundling @opennextjs/cloudflare. This is critical because
  // @opennextjs/cloudflare depends on lru-cache@11 (ESM-only) which breaks
  // webpack's require() interop with "_lruCache is not a constructor".
  const openNextModule = '@opennextjs/cloudflare'
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { getCloudflareContext } = await (import(openNextModule) as Promise<any>)

  // Access D1 binding via OpenNext's getCloudflareContext()
  const { env } = await getCloudflareContext({ async: true })

  const d1Database = (env as Record<string, unknown>).DB

  if (!d1Database || typeof d1Database !== 'object' || !('prepare' in (d1Database as object))) {
    throw new Error(
      'Cloudflare D1 database binding not found. ' +
      'Ensure "DB" is set in your wrangler.jsonc d1_databases config.'
    )
  }

  const adapter = new PrismaD1(d1Database as import('@cloudflare/workers-types').D1Database)
  return new EdgePrismaClient({ adapter }) as unknown as PrismaClient
}

// ─── Database Access ────────────────────────────────────────────────────────
// Returns the appropriate PrismaClient based on the current runtime.
//
// - Cloudflare Workers (D1 available): returns the D1-backed edge client
// - Local dev / Node.js: returns the lazy Node.js singleton
//
// Detection: We try to get the Cloudflare context first. If it succeeds
// and has a D1 binding, we use the edge client. Otherwise, we fall back
// to the Node.js client.

export async function getDb(): Promise<PrismaClient> {
  // Edge + D1 already initialised → return cached client
  if (edgeClient) {
    return edgeClient
  }

  // Try to init D1 client (Cloudflare Workers production)
  try {
    edgeClient = await createEdgeD1Client()
    return edgeClient
  } catch {
    // Not on Cloudflare Workers or no D1 binding → fall back to Node.js client
    // This is the expected path for local development
  }

  // Fall back to Node.js PrismaClient (local dev)
  return getNodeClient()
}
