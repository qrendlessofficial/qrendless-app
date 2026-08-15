"use client"

// ─── AppDialog — Dialog with scroll-lock integration ─────────────────────────
// Wraps the base Dialog component with useScrollLockOn to lock the inner scroll
// container (not window/body) when the dialog is open. This prevents background
// bleed-through scrolling while the dialog is visible.
//
// ALWAYS import from @/components/ui/overlays, never from @/components/ui/dialog.

import * as React from "react"
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogFooter,
  DialogTitle,
  DialogDescription,
  DialogClose,
} from "@/components/ui/dialog"
import { useScrollLockOn } from "@/lib/scroll"

function AppDialog({ open, ...rest }: React.ComponentProps<typeof Dialog>) {
  // Lock the inner scroll container while the dialog is open
  useScrollLockOn(!!open);
  return <Dialog open={open} {...rest} />
}

function AppDialogTrigger(props: React.ComponentProps<typeof DialogTrigger>) {
  return <DialogTrigger {...props} />
}

function AppDialogContent({
  children,
  ...props
}: React.ComponentProps<typeof DialogContent>) {
  return <DialogContent {...props}>{children}</DialogContent>
}

function AppDialogHeader(props: React.ComponentProps<typeof DialogHeader>) {
  return <DialogHeader {...props} />
}

function AppDialogFooter(props: React.ComponentProps<typeof DialogFooter>) {
  return <DialogFooter {...props} />
}

function AppDialogTitle(props: React.ComponentProps<typeof DialogTitle>) {
  return <DialogTitle {...props} />
}

function AppDialogDescription(props: React.ComponentProps<typeof DialogDescription>) {
  return <DialogDescription {...props} />
}

function AppDialogClose(props: React.ComponentProps<typeof DialogClose>) {
  return <DialogClose {...props} />
}

export {
  AppDialog,
  AppDialogTrigger,
  AppDialogContent,
  AppDialogHeader,
  AppDialogFooter,
  AppDialogTitle,
  AppDialogDescription,
  AppDialogClose,
}
