import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

/**
 * QREndless — Domain Redirect Middleware
 * Ensures only qrendless.pro serves the website.
 * Redirects pages.dev and any non-production domain to the canonical domain.
 */

export function middleware(request: NextRequest) {
  const { hostname, pathname, search } = request.nextUrl;

  // Only allow qrendless.pro (and www.qrendless.pro which Cloudflare redirects separately)
  // Redirect any other domain (pages.dev, localhost in production, etc.) to qrendless.pro
  if (hostname !== 'qrendless.pro' && hostname !== 'www.qrendless.pro' && hostname !== 'localhost') {
    const url = new URL(`https://qrendless.pro${pathname}${search}`);
    return NextResponse.redirect(url, 301);
  }

  return NextResponse.next();
}

export const config = {
  // Run on all routes except static assets and Next.js internals
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization)
     * - favicon.ico, robots.txt, sitemap.xml
     * - demo-images, og-images
     */
    '/((?!_next/static|_next/image|favicon\\.ico|robots\\.txt|sitemap\\.xml|demo-images|og-|icon-|manifest\\.webmanifest|sw\\.js|workbox-).*)',
  ],
};
