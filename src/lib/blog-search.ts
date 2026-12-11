/**
 * Blog Search — shared client-safe matching helper (BUGFIX).
 * ─────────────────────────────────────────────────────────────────────────────
 * Replaces the old raw substring match (`haystack.includes(wholeQuery)`), which
 * was INACCURATE for real-world searches:
 *   - "restaurant qr" never matched "QR Codes for Restaurants — …" (word order)
 *   - "wifi code" never matched "WiFi QR Code Generator" (word gap)
 *   - searching a category like "printing" only worked if the exact phrase
 *     appeared contiguously in title/description.
 *
 * New rule: split the query into words; a post matches when EVERY word appears
 * somewhere in title + description + category + slug (dash-normalized). Word
 * order is irrelevant, so users find posts in any category naturally.
 *
 * Pure client-side filtering — nothing here touches URLs, metadata, canonical
 * values, JSON-LD or the sitemap, so it is 100% SEO-safe for indexed pages.
 */

/** Minimal shape both the blog listing and the article sidebar already have. */
export interface BlogSearchable {
  title: string;
  description: string;
  category: string;
  slug: string;
}

/** Normalize a slug into words so "vcard-qr-code" matches a "vcard" query. */
function searchableHaystack(post: BlogSearchable): string {
  return `${post.title} ${post.description} ${post.category} ${post.slug.replace(/-/g, ' ')}`.toLowerCase();
}

/** True when every query word occurs in the post's searchable fields. */
export function matchesBlogSearch(post: BlogSearchable, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const haystack = searchableHaystack(post);
  const words = q.split(/\s+/).filter(Boolean);
  return words.every((w) => haystack.includes(w));
}

/** Filter a post list by the search query (empty query → unchanged list). */
export function filterBlogPosts<T extends BlogSearchable>(posts: readonly T[], query: string): T[] {
  if (!query.trim()) return [...posts];
  return posts.filter((p) => matchesBlogSearch(p, query));
}
