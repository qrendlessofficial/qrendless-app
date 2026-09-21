'use client';

/**
 * QRProtectApp — QR Code Password Protect
 * ─────────────────────────────────────────────────────────────────────────────
 * Placeholder component for the QR Code Password Protect tool.
 * This tool allows users to encrypt QR codes with AES encryption so
 * only users with the correct password can decode the content.
 */

import { Shield } from 'lucide-react';

export default function QRProtectApp() {
  return (
    <div className="flex flex-col items-center justify-center h-full p-8 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 mb-4">
        <Shield className="h-8 w-8 text-primary" />
      </div>
      <h2 className="text-2xl font-bold mb-2">Password Protect QR</h2>
      <p className="text-muted-foreground max-w-md">
        Encrypt your QR codes with AES encryption. Only users with the
        correct password can decode the content. Coming soon!
      </p>
    </div>
  );
}
