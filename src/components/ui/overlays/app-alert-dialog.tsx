"use client"

// ─── AppAlertDialog — AlertDialog with scroll-lock integration ────────────────
// Wraps the base AlertDialog component with useScrollLockOn to lock the inner
// scroll container (not window/body) when the alert dialog is open.
//
// ALWAYS import from @/components/ui/overlays, never from @/components/ui/alert-dialog.

import * as React from "react"
import {
  AlertDialog,
  AlertDialogTrigger,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogFooter,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogAction,
  AlertDialogCancel,
} from "@/components/ui/alert-dialog"
import { useScrollLockOn } from "@/lib/scroll"

function AppAlertDialog({ open, ...rest }: React.ComponentProps<typeof AlertDialog>) {
  useScrollLockOn(!!open);
  return <AlertDialog open={open} {...rest} />
}

function AppAlertDialogTrigger(props: React.ComponentProps<typeof AlertDialogTrigger>) {
  return <AlertDialogTrigger {...props} />
}

function AppAlertDialogContent({
  children,
  ...props
}: React.ComponentProps<typeof AlertDialogContent>) {
  return <AlertDialogContent {...props}>{children}</AlertDialogContent>
}

function AppAlertDialogHeader(props: React.ComponentProps<typeof AlertDialogHeader>) {
  return <AlertDialogHeader {...props} />
}

function AppAlertDialogFooter(props: React.ComponentProps<typeof AlertDialogFooter>) {
  return <AlertDialogFooter {...props} />
}

function AppAlertDialogTitle(props: React.ComponentProps<typeof AlertDialogTitle>) {
  return <AlertDialogTitle {...props} />
}

function AppAlertDialogDescription(props: React.ComponentProps<typeof AlertDialogDescription>) {
  return <AlertDialogDescription {...props} />
}

function AppAlertDialogAction(props: React.ComponentProps<typeof AlertDialogAction>) {
  return <AlertDialogAction {...props} />
}

function AppAlertDialogCancel(props: React.ComponentProps<typeof AlertDialogCancel>) {
  return <AlertDialogCancel {...props} />
}

export {
  AppAlertDialog,
  AppAlertDialogTrigger,
  AppAlertDialogContent,
  AppAlertDialogHeader,
  AppAlertDialogFooter,
  AppAlertDialogTitle,
  AppAlertDialogDescription,
  AppAlertDialogAction,
  AppAlertDialogCancel,
}
