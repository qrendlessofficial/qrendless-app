/**
 * QREndless - QR Category & Type Definitions (Lightweight)
 *
 * This file contains ONLY the types, categories array, and helper functions
 * that do NOT depend on the massive QR_TYPES array.
 * Import this when you only need category metadata or types — avoids loading
 * the full 1459-type dataset.
 */

// ─── TYPES ──────────────────────────────────────────────────────────────────

type FieldType =
  | 'text' | 'email' | 'url' | 'tel' | 'textarea' | 'number'
  | 'select' | 'checkbox' | 'date' | 'time' | 'datetime-local'
  | 'file' | 'password' | 'color' | 'range';

export interface FormField {
  name: string;
  label: string;
  type: FieldType;
  placeholder?: string;
  required?: boolean;
  defaultValue?: string;
  options?: { label: string; value: string }[];
  helperText?: string;
  prefix?: string;
  maxLength?: number;
  min?: number;
  max?: number;
  pattern?: string;
  autoComplete?: string;
  section?: string;
}

export interface QRType {
  id: number;
  name: string;
  description: string;
  icon: string;
  categoryId: number;
  formFields: FormField[];
  encodeData: (data: Record<string, string>) => string;
  popular?: boolean;
  filenamePrefix: string;
  subcategory?: string;  // Optional subcategory grouping within a category
}

interface QRCategory {
  id: number;
  name: string;
  icon: string;
  description: string;
  typeCount: number;
  color: string;
  active: boolean;  // only active categories show types
}

// ─── CATEGORIES ──────────────────────────────────────────────────────────────

export const CATEGORIES: QRCategory[] = [
  { id: 1, name: 'Communication', icon: '💬', description: 'SMS, Call, Email, Contact, vCard, WhatsApp, Telegram, Zoom, Calendly, Meeting Invite', typeCount: 24, color: 'blue', active: true},
  { id: 2, name: 'Social Media', icon: '📱', description: 'Instagram, Facebook, YouTube, LinkedIn, TikTok', typeCount: 22, color: 'pink', active: true},
  { id: 3, name: 'Payment', icon: '💳', description: 'UPI, PayPal, Razorpay, Bank Transfer', typeCount: 24, color: 'green', active: true},
  { id: 4, name: 'Business & Marketing', icon: '🏢', description: 'Google Maps, Reviews, App Links, Shopify, Menu, Booking', typeCount: 28, color: 'violet', active: true},
  { id: 5, name: 'Networking & Identity', icon: '👤', description: 'vCard, Business Card, Employee Badge, Student ID, Pet ID, Link in Bio', typeCount: 25, color: 'amber', active: true},
  { id: 6, name: 'Events & Venues', icon: '📅', description: 'Calendar, Tickets, RSVP, Venue Maps, Museum', typeCount: 17, color: 'orange', active: true},
  { id: 7, name: 'Education', icon: '🎓', description: 'Courses, Assignments, Attendance, Library, Exams', typeCount: 25, color: 'teal', active: true},
  { id: 8, name: 'Health & Emergency Info', icon: '🏥', description: 'Appointments, Telemedicine, Fitness, Emergency Contacts, Organ Donor', typeCount: 23, color: 'red', active: true},
  { id: 9, name: 'Food & Restaurant', icon: '🍽️', description: 'Menu, Ordering, Delivery, Kitchen, Reviews, Loyalty, Marketing, Staff, Cloud Kitchen, Franchise, Food Packaging, Analytics', typeCount: 162, color: 'yellow', active: true},
  { id: 10, name: 'Smart Packaging & Product', icon: '📦', description: 'Electronics, Product Lifecycle, Packaging, FMCG, Fashion, Cosmetics, Warranty, Authenticity, GS1, Size Guide', typeCount: 106, color: 'indigo', active: true},
  { id: 11, name: 'Public Services & Utilities', icon: '🏛️', description: 'Forms, Transport, Emergency, Recycling, Community', typeCount: 18, color: 'slate', active: true},
  { id: 12, name: 'Real Estate', icon: '🏠', description: 'Property, Rental, Smart Home, Building Access, Navigation, Property Management, Marketing, Documents, Virtual Tour, Floor Plan', typeCount: 96, color: 'emerald', active: true},
  { id: 13, name: 'Automotive', icon: '🚗', description: 'Vehicle, EV Charging, Parking, Fleet, Service, Insurance, Logistics, Transport, Dealership, Tracking', typeCount: 102, color: 'sky', active: true},
  { id: 14, name: 'Policy & Compliance Info', icon: '⚖️', description: 'Terms of Service, Privacy Policy, Compliance, Copyright, Cookie Consent', typeCount: 22, color: 'stone', active: true},
  { id: 15, name: 'Environment & Sustainability', icon: '🌿', description: 'Carbon, Recycling, EV Charging, Solar, Water Dashboard', typeCount: 24, color: 'lime', active: true},
  { id: 16, name: 'Personal & Lifestyle', icon: '✨', description: 'Portfolio, Resume, Blog, Gift Registry, Finance Tracker', typeCount: 17, color: 'sky', active: true},
  { id: 17, name: 'Creative & Design', icon: '🎨', description: 'Design Platforms, Portfolio, Showcase, Client Workflow, Design Files, Assets, Creative Marketing, AI Creative, Automation', typeCount: 69, color: 'fuchsia', active: true},
  { id: 18, name: 'Access & Verification QR', icon: '🔐', description: '2FA, Digital Signature, Authenticity, Access Control, Visitor Check-in', typeCount: 22, color: 'rose', active: true},
  { id: 19, name: 'Gaming & Esports', icon: '🎮', description: 'Gaming Platforms, Gamer Identity, Esports, Tournaments, Game Downloads, Streaming, Creator Economy, Community, Marketing, Analytics', typeCount: 77, color: 'cyan', active: true},
  { id: 20, name: 'Travel & Tourism', icon: '✈️', description: 'Boarding Pass, Hotel, Audio Guide, Walking Tour, Visa, Train Ticket', typeCount: 22, color: 'grape', active: true},
  { id: 21, name: 'E-Commerce', icon: '🛒', description: 'Amazon, Shopify, WooCommerce, Etsy, eBay, Flipkart, Meesho, Alibaba, Product, Checkout, Cart, Affiliate, Store, Flash Sale, Coupon, Discount, Catalog, Pre-order, Deals, Invoice, Receipt, Shipping, Alerts, Seller, Return', typeCount: 41, color: 'orange', active: true},
  { id: 22, name: 'Calendar & Scheduling', icon: '📆', description: 'Apple Calendar, Meeting Scheduler, Booking, Shift Roster, Countdown', typeCount: 18, color: 'teal', active: true},
  { id: 23, name: 'Office & Productivity', icon: '📊', description: 'Google Sheets, Excel, Forms, Docs, Slides, Notion, Trello, Figma', typeCount: 25, color: 'blue', active: true},
  { id: 24, name: 'Brand & Logo', icon: '🏷️', description: 'Brand Guidelines, Logo Download, Style Guide, Color Palette, Typography', typeCount: 25, color: 'purple', active: true},
  { id: 25, name: 'Music & Audio', icon: '🎵', description: 'YouTube Music, Amazon Music, Bandcamp, Sheet Music, Lyrics, Audiobook', typeCount: 17, color: 'violet', active: true},
  { id: 26, name: 'PDF & Documents', icon: '📄', description: 'PDF Brochure, Whitepaper, Invoice, Catalog, Manual, Price List', typeCount: 25, color: 'gray', active: true},
  { id: 27, name: 'Resume & Career', icon: '💼', description: 'Interactive Resume, Video Resume, Cover Letter, Skills, Certifications', typeCount: 17, color: 'emerald', active: true},
  { id: 28, name: 'AI & Automation', icon: '🤖', description: 'ChatGPT, Gemini, Claude, Perplexity, Copilot, Midjourney, Runway, Suno, ElevenLabs, Notion AI, AI Agents, Prompt Library, Automation Workflows', typeCount: 31, color: 'cyan', active: true},
  { id: 29, name: 'Marketing & Analytics', icon: '📈', description: 'Campaigns, Analytics, SEO, Dynamic QR, Lead Capture, UTM, Conversion, AI Marketing, Automation, A/B Testing, Tracking', typeCount: 86, color: 'amber', active: true},
  { id: 30, name: 'Website & Landing Pages', icon: '🖥️', description: 'Homepage, Coming Soon, Pricing, SaaS Dashboard, Blog, FAQ, Thank You Page', typeCount: 21, color: 'blue', active: true},
  { id: 31, name: 'Creator & Content Economy', icon: '🎬', description: 'YouTube, TikTok, Reels, Patreon, Ko-fi, Buy Me a Coffee, Merch, Fan Community', typeCount: 22, color: 'pink', active: true},
  { id: 32, name: 'Finance Tools & Calculators', icon: '💹', description: 'EMI Calculator, FD Calculator, RD Calculator, Savings, Loan, Budgeting', typeCount: 18, color: 'green', active: true},
  { id: 33, name: 'URL & Website', icon: '🌐', description: 'URL QR, Dynamic URL, Deep Link, Geo Redirect, UTM, Campaign, CTA, Retargeting, Conversion QR', typeCount: 20, color: 'sky', active: true},
  { id: 34, name: 'Cloud Kitchen & Delivery', icon: '☁️', description: 'Cloud Kitchen, Delivery Platforms, Operations, Marketing, Analytics, Smart Ordering, Delivery Workflow', typeCount: 30, color: 'sky', active: true},
  { id: 35, name: 'Google Services', icon: '🔍', description: 'Gmail, Drive, Docs, Sheets, Slides, Meet, Calendar, Maps, Forms, Classroom, Photos, Reviews, Business Profile, Play, YouTube, Gemini', typeCount: 21, color: 'blue', active: true},
  { id: 36, name: 'Microsoft Services', icon: '🪟', description: 'Outlook, Teams, OneDrive, Excel, Word, PowerPoint, Forms, Azure, Xbox', typeCount: 22, color: 'blue', active: true},
  { id: 37, name: 'Apple Services', icon: '🍎', description: 'Apple Maps, FaceTime, Apple Music, App Store, Apple Wallet, Apple Calendar', typeCount: 20, color: 'gray', active: true},
  { id: 38, name: 'Productivity App', icon: '⚡', description: 'Notion, Trello, Slack, Zoom, Calendly, ClickUp, Asana, Monday, Airtable, Canva, Figma, Todoist, Jira, Basecamp, Linear, Miro, Evernote, Obsidian, Roam Research, Bear Notes, Loom, Grammarly, 1Password, Things, Height', typeCount: 25, color: 'teal', active: true},
  { id: 39, name: 'Customize QR', icon: '🎨', description: 'Custom Colors, Gradients, Shapes, Logos, Frames, Effects, Templates, Styles, Patterns, Sticker, Print, Export Format', typeCount: 50, color: 'fuchsia', active: true},
];

export const POPULAR_TYPE_IDS = [1, 2, 3, 5, 16, 33, 49, 50, 83, 203];

// ─── HELPER ──────────────────────────────────────────────────────────────────

export function buildUrl(base: string, params: Record<string, string>): string {
  const filtered = Object.entries(params).filter(([, v]) => v && v.trim());
  if (filtered.length === 0) return base;
  // v55: Use RAW SPACES (no encoding, no +, no %20).
  // QR codes store binary data and can encode any character including spaces.
  // When scanned, the user sees clean text with proper spaces:
  //   https://wa.me/123?text=Hello how are you
  //
  // Modern apps (WhatsApp, Gmail, SMS, browsers) handle raw spaces in URLs:
  // - WhatsApp opens and shows "Hello how are you" (clean spaces)
  // - Gmail shows "Hello how are you" in subject/body (clean spaces)
  // - SMS apps show "Hello how are you" (clean spaces)
  // - Browsers auto-encode spaces when navigating (user doesn't see %20)
  //
  // Only encode characters that would BREAK the URL structure:
  // & (parameter separator), = (key-value separator), # (fragment)
  // Everything else (including spaces) stays as-is for clean readability.
  return base + '?' + filtered.map(([k, v]) =>
    k + '=' + v.replace(/&/g, '%26').replace(/=/g, '%3D').replace(/#/g, '%23')
  ).join('&');
}

export function escapeVCard(s: string): string {
  if (!s) return '';
  return s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/:/g, '\\:').replace(/\n/g, '\\n');
}

// ─── CATEGORY-ONLY HELPERS (do NOT need QR_TYPES) ───────────────────────────

export function isCategoryActive(categoryId: number): boolean {
  const cat = CATEGORIES.find(c => c.id === categoryId);
  return cat?.active ?? false;
}

