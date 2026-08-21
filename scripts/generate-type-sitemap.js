/**
 * Generate type sitemap URLs + type data as static JSON files.
 * This avoids loading the heavy qr-types.ts (14K lines) during build.
 *
 * Generates two files:
 * 1. public/type-sitemap-urls.json — sitemap URLs
 * 2. public/type-data.json — full type data (name, description, icon, etc.)
 *    Used by type pages instead of importing qr-types.ts
 */

const fs = require('fs');
const path = require('path');

// Category slug mapping
const CATEGORY_SLUGS = {
  1: 'communication', 2: 'social-media', 3: 'payment', 4: 'business-marketing',
  5: 'networking-identity', 6: 'events-venues', 7: 'education', 8: 'healthcare-wellness',
  9: 'food-restaurant', 10: 'smart-packaging', 11: 'government', 12: 'real-estate',
  13: 'automotive', 14: 'legal-compliance', 15: 'environment-sustainability',
  16: 'personal-lifestyle', 17: 'creative-design', 18: 'security-verification',
  19: 'gaming-esports', 20: 'travel-tourism', 21: 'ecommerce', 22: 'calendar-scheduling',
  23: 'office-productivity', 24: 'brand-logo', 25: 'music-audio', 26: 'pdf-documents',
  27: 'resume-career', 28: 'ai-automation', 29: 'marketing-analytics', 30: 'website-landing-pages',
  31: 'creator-content', 32: 'finance-investment', 33: 'url-website', 34: 'cloud-kitchen-delivery',
  35: 'google-services', 36: 'microsoft-services', 37: 'apple-services', 38: 'productivity-apps',
};

// Category names
const CATEGORY_NAMES = {
  1: 'Communication', 2: 'Social Media', 3: 'Payment', 4: 'Business & Marketing',
  5: 'Networking & Identity', 6: 'Events & Venues', 7: 'Education', 8: 'Healthcare & Wellness',
  9: 'Food & Restaurant', 10: 'Smart Packaging & Product', 11: 'Government & Public Services',
  12: 'Real Estate', 13: 'Automotive', 14: 'Legal & Compliance',
  15: 'Environment & Sustainability', 16: 'Personal & Lifestyle',
  17: 'Creative & Design', 18: 'Security & Verification',
  19: 'Gaming & Esports', 20: 'Travel & Tourism', 21: 'E-Commerce',
  22: 'Calendar & Scheduling', 23: 'Office & Productivity', 24: 'Brand & Logo',
  25: 'Music & Audio', 26: 'PDF & Documents', 27: 'Resume & Career',
  28: 'AI & Automation', 29: 'Marketing & Analytics', 30: 'Website & Landing Pages',
  31: 'Creator & Content Economy', 32: 'Finance & Investment', 33: 'URL & Website',
  34: 'Cloud Kitchen & Delivery', 35: 'Google Services', 36: 'Microsoft Services',
  37: 'Apple Services', 38: 'Productivity App',
};

// Extract type data from qr-types.ts using regex (avoids loading the full module)
const qrTypesPath = path.join(__dirname, '..', 'src', 'lib', 'qr-types.ts');
const content = fs.readFileSync(qrTypesPath, 'utf-8');

// Match: id: N, name: '...', description: '...', icon: '...', categoryId: N, ..., filenamePrefix: '...'
const pattern = /id:\s*(\d+),\s*name:\s*'([^']+)',\s*description:\s*'([^']+)',\s*icon:\s*'([^']+)',.*?categoryId:\s*(\d+),.*?filenamePrefix:\s*'([^']+)'/gs;
const matches = [...content.matchAll(pattern)];

const seen = new Set();
const typeUrls = [];
const typeData = {};

for (const match of matches) {
  const [, id, name, description, icon, catId, prefix] = match;
  const typeId = parseInt(id);
  const categoryId = parseInt(catId);
  if (categoryId > 38) continue; // Skip non-SEO categories

  const catSlug = CATEGORY_SLUGS[categoryId];
  if (!catSlug) continue;

  // Deduplicate by name
  const nameKey = name.toLowerCase().trim();
  if (seen.has(nameKey)) continue;
  seen.add(nameKey);

  // Clean name (strip trailing "QR")
  const cleanName = name.replace(/\s+QR$/i, '').trim();

  typeUrls.push({
    url: `https://qrendless.pro/qr-generator/${catSlug}/${prefix}/`,
    category: catSlug,
    type: prefix,
  });

  // Store full type data for use by type pages (avoids loading qr-types.ts)
  const key = `${catSlug}/${prefix}`;
  typeData[key] = {
    typeId,
    typeName: name,
    cleanName,
    typeDescription: description,
    typeIcon: icon,
    filenamePrefix: prefix,
    categoryId,
    categorySlug: catSlug,
    categoryName: CATEGORY_NAMES[categoryId],
  };
}

// Write sitemap URLs
const sitemapPath = path.join(__dirname, '..', 'public', 'type-sitemap-urls.json');
fs.writeFileSync(sitemapPath, JSON.stringify(typeUrls, null, 2));
console.log(`Generated ${typeUrls.length} type sitemap URLs → public/type-sitemap-urls.json`);

// Write type data
const dataPath = path.join(__dirname, '..', 'public', 'type-data.json');
fs.writeFileSync(dataPath, JSON.stringify(typeData, null, 2));
console.log(`Generated ${Object.keys(typeData).length} type data entries → public/type-data.json`);
