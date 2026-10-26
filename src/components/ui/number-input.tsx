'use client';

import * as React from 'react';

import { Input } from '@/components/ui/input';

/**
 * NumberInput — thin wrapper around the shared <Input> for number fields
 * that adds a wheel guard.
 *
 * Why: with a focused `type="number"` input, scrolling the mouse wheel over
 * it spins the value and blocks page scroll (Chromium). Blurring the field
 * on wheel releases focus so the wheel scrolls the page instead — the value
 * itself is never changed by this handler. Any caller-supplied `onWheel`
 * still runs (compose-safe), and every other prop (value, onChange, min,
 * max, step, id, aria-*, className, ref, ...) is forwarded unchanged.
 * Call sites keep `type="number"` exactly as before.
 */
function NumberInput({ onWheel, ...rest }: React.ComponentProps<typeof Input>) {
  return (
    <Input
      {...rest}
      onWheel={(e) => {
        onWheel?.(e);
        (e.target as HTMLInputElement).blur();
      }}
    />
  );
}

export { NumberInput };
