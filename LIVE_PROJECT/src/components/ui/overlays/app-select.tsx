"use client"

// ─── AppSelect — Enforces modal={false} ──────────────────────────────────────
// Radix Select defaults to modal=true, which activates react-remove-scroll
// and freezes the inner scroll container. This wrapper forces modal=false.
//
// ALWAYS import from @/components/ui/overlays, never from @/components/ui/select.

import * as React from "react"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectScrollDownButton,
  SelectScrollUpButton,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

function AppSelect({
  modal = false,
  ...props
}: React.ComponentProps<typeof Select>) {
  return <Select modal={modal} {...props} />
}

const AppSelectContent = SelectContent
const AppSelectGroup = SelectGroup
const AppSelectItem = SelectItem
const AppSelectLabel = SelectLabel
const AppSelectScrollDownButton = SelectScrollDownButton
const AppSelectScrollUpButton = SelectScrollUpButton
const AppSelectSeparator = SelectSeparator
const AppSelectTrigger = SelectTrigger
const AppSelectValue = SelectValue

export {
  AppSelect,
  AppSelectContent,
  AppSelectGroup,
  AppSelectItem,
  AppSelectLabel,
  AppSelectScrollDownButton,
  AppSelectScrollUpButton,
  AppSelectSeparator,
  AppSelectTrigger,
  AppSelectValue,
}
