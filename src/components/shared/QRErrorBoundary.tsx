'use client';

/**
 * QREndless — Shared QR Error Boundary
 * 
 * Single source of truth for error boundary in QR tool components.
 * Previously copy-pasted in QRForgeApp, QREndlessApp, CustomizeQRApp,
 * BulkQRForgeApp, BulkQREndlessApp with identical code (~50 lines each).
 */

import { Component, type ReactNode, type ErrorInfo } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { logger } from '@/lib/logger';

// ─── Types ──────────────────────────────────────────────────────────────────

export interface QRErrorBoundaryProps {
  children: ReactNode;
  /** Custom fallback UI — if provided, replaces the default error UI */
  fallback?: ReactNode;
  /** Label for the tool — appears in the error message (e.g., "QR Generator", "Bulk QR") */
  toolLabel?: string;
  /** Callback when user clicks "Start Over" — typically resets the tool's store */
  onReset?: () => void;
  /** Log prefix for debugging — e.g., '[QRForge ErrorBoundary]' */
  logPrefix?: string;
}

interface QRErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

// ─── Error Boundary Class ──────────────────────────────────────────────────

export class QRErrorBoundary extends Component<QRErrorBoundaryProps, QRErrorBoundaryState> {
  constructor(props: QRErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): QRErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    logger.error(this.props.logPrefix ?? '[QREndless ErrorBoundary]', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) return this.props.fallback;

      const toolLabel = this.props.toolLabel ?? 'QR tool';

      return (
        <div className="flex flex-col items-center justify-center py-20 text-center gap-4 px-4">
          <div className="h-16 w-16 rounded-full bg-red-100 dark:bg-red-950/30 flex items-center justify-center">
            <AlertTriangle className="h-8 w-8 text-red-500" />
          </div>
          <h2 className="text-lg font-bold text-foreground">Something went wrong</h2>
          <p className="text-sm text-muted-foreground max-w-md">
            The {toolLabel} encountered an error. Your data may not be lost — try refreshing or going back.
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                this.setState({ hasError: false, error: null });
                this.props.onReset?.();
              }}
            >
              <RotateCcw className="h-4 w-4 mr-1" />
              Start Over
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => window.location.reload()}
            >
              Refresh Page
            </Button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
