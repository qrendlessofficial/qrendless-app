"use client"

// ─── AppDropdownMenu — Enforces modal={false} ────────────────────────────────
// Radix DropdownMenu defaults to modal=true, which activates react-remove-scroll
// and freezes the inner scroll container (not window/body). This wrapper forces
// modal=false so the inner scroll container remains scrollable while the dropdown
// is open.
//
// ALWAYS import from @/components/ui/overlays, never from @/components/ui/dropdown-menu.

import * as React from "react"
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuLabel,
  DropdownMenuGroup,
  DropdownMenuCheckboxItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubTrigger,
  DropdownMenuSubContent,
  DropdownMenuPortal,
} from "@/components/ui/dropdown-menu"

// Enforce modal={false} — the DropdownMenu base already defaults to false,
// but this wrapper makes the intent explicit and provides a single import path
// for ESLint restricted-imports enforcement.
function AppDropdownMenu({
  modal = false,
  ...props
}: React.ComponentProps<typeof DropdownMenu>) {
  return <DropdownMenu modal={modal} {...props} />
}

// Re-export all sub-components unchanged — they don't need wrapping
const AppDropdownMenuTrigger = DropdownMenuTrigger
const AppDropdownMenuContent = DropdownMenuContent
const AppDropdownMenuItem = DropdownMenuItem
const AppDropdownMenuSeparator = DropdownMenuSeparator
const AppDropdownMenuLabel = DropdownMenuLabel
const AppDropdownMenuGroup = DropdownMenuGroup
const AppDropdownMenuCheckboxItem = DropdownMenuCheckboxItem
const AppDropdownMenuRadioGroup = DropdownMenuRadioGroup
const AppDropdownMenuRadioItem = DropdownMenuRadioItem
const AppDropdownMenuShortcut = DropdownMenuShortcut
const AppDropdownMenuSub = DropdownMenuSub
const AppDropdownMenuSubTrigger = DropdownMenuSubTrigger
const AppDropdownMenuSubContent = DropdownMenuSubContent
const AppDropdownMenuPortal = DropdownMenuPortal

export {
  AppDropdownMenu,
  AppDropdownMenuTrigger,
  AppDropdownMenuContent,
  AppDropdownMenuItem,
  AppDropdownMenuSeparator,
  AppDropdownMenuLabel,
  AppDropdownMenuGroup,
  AppDropdownMenuCheckboxItem,
  AppDropdownMenuRadioGroup,
  AppDropdownMenuRadioItem,
  AppDropdownMenuShortcut,
  AppDropdownMenuSub,
  AppDropdownMenuSubTrigger,
  AppDropdownMenuSubContent,
  AppDropdownMenuPortal,
}
