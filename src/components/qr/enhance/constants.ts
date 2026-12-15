/**
 * QREndless — Enhance Tool Constants
 * All static configs extracted from the monolithic component.
 * Shared across all enhance sub-components.
 */

import {
  FileImage,
  Image as ImageIcon,
  Globe,
  Eye,
  FileCode,
  FileText,
  PenTool,
  ZoomIn,
  ArrowUpRight,
  Wrench,
  Sparkles,
} from '@/components/shared/sprite-icons';
import type { ErrorCorrection, EnhancementLevel, EnhancementType } from '@/lib/converter-store';

// ─── Size Presets (same as QR Generator) ──────────────────────────────────────

export const SIZE_PRESETS = [
  { value: 256, label: 'S', desc: 'Small' },
  { value: 512, label: 'M', desc: 'Medium ★' },
  { value: 1024, label: 'L', desc: 'Large' },
  { value: 1536, label: 'XL', desc: 'Extra Large' },
  { value: 2048, label: '2K', desc: 'Full HD' },
  { value: 3840, label: '4K', desc: 'Ultra HD' },
];

export const PRINT_PRESETS = [
  { id: 'gpay', name: 'GPay', mm: 20, emoji: '💳' },
  { id: 'business-card', name: 'Card', mm: 25, emoji: '🚪' },
  { id: 'badge', name: 'Badge', mm: 35, emoji: '🏅' },
  { id: 'sticker', name: 'Sticker', mm: 51, emoji: '🏷️' },
  { id: 'phone-screen', name: 'Phone', mm: 70, emoji: '📱' },
  { id: 'a6-postcard', name: 'Post', mm: 105, emoji: '💬' },
  { id: 'a5-flyer', name: 'Flyer', mm: 148, emoji: '📄' },
  { id: 'tshirt', name: 'Tee', mm: 152, emoji: '👕' },
  { id: 'door-sign', name: 'Door', mm: 200, emoji: '🚪' },
  { id: 'a4-poster', name: 'A4', mm: 210, emoji: '🖼️' },
];

// ─── Format Icons & Colors ───────────────────────────────────────────────────

export const FORMATS = [
  { key: 'png' as const, label: 'PNG', icon: FileImage, desc: 'Raster', color: 'text-blue-500' },
  { key: 'jpg' as const, label: 'JPG', icon: ImageIcon, desc: 'Social', color: 'text-amber-600' },
  { key: 'webp' as const, label: 'WebP', icon: Globe, desc: 'Modern', color: 'text-emerald-500' },
  { key: 'png-transparent' as const, label: 'Trans.', icon: Eye, desc: 'No BG', color: 'text-primary' },
  { key: 'svg' as const, label: 'SVG', icon: FileCode, desc: 'Vector', color: 'text-orange-500' },
  { key: 'pdf' as const, label: 'PDF', icon: FileText, desc: 'Print', color: 'text-red-500' },
  { key: 'eps' as const, label: 'EPS', icon: PenTool, desc: 'Pro', color: 'text-pink-500' },
];

// ─── ECC Levels ──────────────────────────────────────────────────────────────

export const ECC_LEVELS: { value: ErrorCorrection; label: string; percent: string; desc: string }[] = [
  { value: 'L', label: 'L', percent: '~7%', desc: 'Low' },
  { value: 'M', label: 'M', percent: '~15%', desc: 'Med ★' },
  { value: 'Q', label: 'Q', percent: '~25%', desc: 'Quartile' },
  { value: 'H', label: 'H', percent: '~30%', desc: 'High' },
];

// ─── Enhancement Levels ──────────────────────────────────────────────────────

export const ENHANCEMENT_LEVELS: { value: EnhancementLevel; label: string; desc: string }[] = [
  { value: 'low', label: 'Low', desc: '1x' },
  { value: 'medium', label: 'Medium', desc: '2x' },
  { value: 'high', label: 'High', desc: '4x' },
  { value: 'ultra', label: 'Ultra', desc: '8x' },
];

// ─── Enhancement Types ───────────────────────────────────────────────────────

export const ENHANCEMENT_TYPES: { value: EnhancementType; label: string; icon: typeof Sparkles; desc: string }[] = [
  { value: 'sharpen', label: 'Sharpen', icon: ZoomIn, desc: 'Max res' },
  { value: 'upscale', label: 'Upscale', icon: ArrowUpRight, desc: 'Size+' },
  { value: 'repair', label: 'Repair', icon: Wrench, desc: 'High ECC' },
  { value: 'all', label: 'All', icon: Sparkles, desc: 'Full' },
];

// ─── Helpers ─────────────────────────────────────────────────────────────────

export function pxToMmNum(px: number): number {
  return Math.round((px / 300) * 25.4);
}
