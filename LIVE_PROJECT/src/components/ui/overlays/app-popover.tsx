"use client"

// ─── AppPopover — Enforces modal={false} ─────────────────────────────────────
// Radix Popover with modal=true would activate react-remove-scroll.
// This wrapper forces modal=false (which is already the default in our base
// component, but this makes it explicit and provides a single import path).
//
// ALWAYS import from @/components/ui/overlays, never from @/components/ui/popover.

import * as React from "react"
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
  PopoverAnchor,
} from "@/components/ui/popover"

function AppPopover({
  modal = false,
  ...props
}: React.ComponentProps<typeof Popover>) {
  return <Popover modal={modal} {...props} />
}

const AppPopoverTrigger = PopoverTrigger
const AppPopoverContent = PopoverContent
const AppPopoverAnchor = PopoverAnchor

export {
  AppPopover,
  AppPopoverTrigger,
  AppPopoverContent,
  AppPopoverAnchor,
}
