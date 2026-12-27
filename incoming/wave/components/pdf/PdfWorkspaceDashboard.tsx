import React from 'react';
import type { PdfToolDefinition } from '../../config/pdfToolsRegistry';
import {
  PdfToolShell,
  type StudioMetaItem,
} from './PdfStudioPrimitives';

export type DashboardMetaItem = StudioMetaItem;

interface PdfWorkspaceDashboardProps {
  tool: PdfToolDefinition;
  fileName: string;
  pageCount?: number;
  fileSizeBytes?: number;
  documentTitle?: string;
  extraMeta?: DashboardMetaItem[];
  onReplaceFile?: () => void;
  onClose?: () => void;
  primaryAction?: React.ReactNode;
  sidebarControls: React.ReactNode;
  toolbar?: React.ReactNode;
  thumbnailSidebar?: React.ReactNode;
  settingsTitle?: string;
  stageBgClassName?: string;
  flushStage?: boolean;
  /** Open automatically in full-screen no-page-scroll workspace once mounted (default true). */
  autoFullscreen?: boolean;
  children: React.ReactNode;
  statusBanner?: React.ReactNode;
}

/**
 * Unified A-to-Z PDF Studio Dashboard Shell
 * ---------------------------------------------------------------------------
 * Delegates to PdfToolShell for crisp high-contrast surface separation:
 * Outer App Shell -> Top Identity/Export Bar -> Optional Toolbar/Thumbs ->
 * Recessed Document Viewport Stage -> Right Settings & Export Inspector Panel.
 * Preserves 100% of props and handlers across all 49 PDF tools.
 */
export function PdfWorkspaceDashboard(props: PdfWorkspaceDashboardProps) {
  return <PdfToolShell {...props} />;
}
