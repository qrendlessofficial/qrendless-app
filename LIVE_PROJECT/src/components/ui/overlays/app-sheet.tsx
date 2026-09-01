"use client"

// ─── AppSheet — Sheet with scroll-lock integration ───────────────────────────
// Wraps the base Sheet component with useScrollLockOn to lock the inner scroll
// container (not window/body) when the sheet is open.
//
// ALWAYS import from @/components/ui/overlays, never from @/components/ui/sheet.

import * as React from "react"
import {
  Sheet,
  SheetTrigger,
  SheetContent,
  SheetHeader,
  SheetFooter,
  SheetTitle,
  SheetDescription,
  SheetClose,
} from "@/components/ui/sheet"
import { useScrollLockOn } from "@/lib/scroll"

function AppSheet({ open, ...rest }: React.ComponentProps<typeof Sheet>) {
  useScrollLockOn(!!open);
  return <Sheet open={open} {...rest} />
}

function AppSheetTrigger(props: React.ComponentProps<typeof SheetTrigger>) {
  return <SheetTrigger {...props} />
}

function AppSheetContent({
  children,
  ...props
}: React.ComponentProps<typeof SheetContent>) {
  return <SheetContent {...props}>{children}</SheetContent>
}

function AppSheetHeader(props: React.ComponentProps<typeof SheetHeader>) {
  return <SheetHeader {...props} />
}

function AppSheetFooter(props: React.ComponentProps<typeof SheetFooter>) {
  return <SheetFooter {...props} />
}

function AppSheetTitle(props: React.ComponentProps<typeof SheetTitle>) {
  return <SheetTitle {...props} />
}

function AppSheetDescription(props: React.ComponentProps<typeof SheetDescription>) {
  return <SheetDescription {...props} />
}

function AppSheetClose(props: React.ComponentProps<typeof SheetClose>) {
  return <SheetClose {...props} />
}

export {
  AppSheet,
  AppSheetTrigger,
  AppSheetContent,
  AppSheetHeader,
  AppSheetFooter,
  AppSheetTitle,
  AppSheetDescription,
  AppSheetClose,
}
