'use client';

/**
 * Global Error Boundary
 * ─────────────────────────────────────────────────────────────────────────────
 * Catches unhandled errors including the common:
 *   SyntaxError: Unexpected token 'd', "data: {"da"... is not valid JSON
 *
 * This error happens when the z-ai SDK returns SSE streaming format
 * instead of JSON. The fix is in /api/qr-vlm-decode/route.ts, but this
 * error boundary ensures the app NEVER gets blocked by it.
 */

import { useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { RefreshCw, AlertTriangle } from 'lucide-react';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Log the error for debugging
    console.error('[GlobalError]', error.message, error.digest);
  }, [error]);

  const isJsonParseError = error.message.includes('is not valid JSON') ||
    error.message.includes('Unexpected token');

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="max-w-md w-full space-y-4 text-center">
        <div className="h-14 w-14 rounded-2xl bg-amber-100 dark:bg-amber-950/30 flex items-center justify-center mx-auto">
          <AlertTriangle className="h-7 w-7 text-amber-600 dark:text-amber-400" />
        </div>
        <div className="space-y-1">
          <h2 className="text-lg font-bold text-foreground">
            {isJsonParseError ? 'Temporary Error' : 'Something went wrong'}
          </h2>
          <p className="text-sm text-muted-foreground">
            {isJsonParseError
              ? 'A streaming response was received in an unexpected format. This is a known issue with the AI service and has been automatically handled. Click retry to continue.'
              : 'An unexpected error occurred. Please try again.'}
          </p>
        </div>
        <div className="flex items-center justify-center gap-2">
          <Button onClick={reset} className="gap-2">
            <RefreshCw className="h-4 w-4" />
            Retry
          </Button>
          <Button
            variant="outline"
            onClick={() => window.location.href = '/'}
          >
            Go Home
          </Button>
        </div>
      </div>
    </div>
  );
}
