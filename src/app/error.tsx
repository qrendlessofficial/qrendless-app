'use client';

/**
 * App Error Boundary
 * ─────────────────────────────────────────────────────────────────────────────
 * Catches errors within the app layout (not global errors).
 * Handles the common JSON parse error gracefully.
 */

import { useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { RefreshCw, AlertTriangle } from '@/components/shared/sprite-icons';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('[AppError]', error.message, error.digest);
  }, [error]);

  const isJsonParseError = error.message.includes('is not valid JSON') ||
    error.message.includes('Unexpected token');

  return (
    <div className="min-h-[60vh] flex items-center justify-center p-4">
      <div className="max-w-md w-full space-y-4 text-center">
        <div className="h-12 w-12 rounded-xl bg-amber-100 dark:bg-amber-950/30 flex items-center justify-center mx-auto">
          <AlertTriangle className="h-6 w-6 text-amber-600 dark:text-amber-400" />
        </div>
        <div className="space-y-1">
          <h2 className="text-base font-bold text-foreground">
            {isJsonParseError ? 'Temporary Error' : 'Something went wrong'}
          </h2>
          <p className="text-xs text-muted-foreground">
            {isJsonParseError
              ? 'A streaming response was received in an unexpected format. Click retry to continue.'
              : 'An unexpected error occurred. Please try again.'}
          </p>
        </div>
        <div className="flex items-center justify-center gap-2">
          <Button onClick={reset} size="sm" className="gap-2">
            <RefreshCw className="h-3.5 w-3.5" />
            Retry
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => window.location.href = '/'}
          >
            Go Home
          </Button>
        </div>
      </div>
    </div>
  );
}
