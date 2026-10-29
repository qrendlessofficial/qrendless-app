'use client';

import { useCallback } from 'react';
import { Share2 } from '@/components/shared/sprite-icons';
import { Button } from '@/components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { toast } from 'sonner';
import { shareQR, copyToClipboard, type QROptions } from '@/lib/qr-generator';

export interface ShareButtonProps {
  /** The QR-encoded content to share (URL, WiFi string, vCard, etc.). */
  data: string;
  /** QR error correction level. */
  errorCorrectionLevel?: QROptions['errorCorrectionLevel'];
  /** Foreground (dark module) color. */
  foregroundColor?: string;
  /** Background (light module) color. */
  backgroundColor?: string;
  /** Title shown on the native share sheet. */
  title?: string;
  /** Disable the button (e.g. when no QR has been generated yet). */
  disabled?: boolean;
  /** Extra classes applied to the Button element. */
  className?: string;
}

/**
 * System Web Share button for QR codes.
 *
 * Uses the Web Share API (with the QR rendered as a PNG file attachment) via
 * `shareQR`. If the API is unavailable or the user cancels, falls back to
 * copying the QR image to the clipboard via `copyToClipboard`.
 *
 * Designed to sit in the Quick Actions row at a consistent position — right
 * after the Copy button and before the WhatsApp button — across every
 * QR-generating tool's download page.
 */
export function ShareButton({
  data,
  errorCorrectionLevel = 'M',
  foregroundColor = '#000000',
  backgroundColor = '#FFFFFF',
  title = 'QR Code',
  disabled = false,
  className,
}: ShareButtonProps) {
  const handleShare = useCallback(async () => {
    if (!data) return;

    const options: QROptions & { title?: string } = {
      errorCorrectionLevel,
      color: { dark: foregroundColor, light: backgroundColor },
      title,
    };

    const shared = await shareQR(data, options);
    if (shared) {
      toast.success('Shared!', {
        description: 'QR code sent via system share',
      });
      return;
    }

    // Fallback: copy QR image to the clipboard
    const copied = await copyToClipboard(data, options);
    if (copied) {
      toast.success('QR copied to clipboard!', {
        description: 'Paste it in any app to share',
      });
    } else {
      toast.info('Share not available', {
        description: 'Try copying the QR code instead',
      });
    }
  }, [data, errorCorrectionLevel, foregroundColor, backgroundColor, title]);

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          onClick={handleShare}
          disabled={disabled}
          className={className}
        >
          <Share2 className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
          <span className="hidden sm:inline">Share</span>
        </Button>
      </TooltipTrigger>
      <TooltipContent>
        <p className="text-xs">Share via system</p>
      </TooltipContent>
    </Tooltip>
  );
}
