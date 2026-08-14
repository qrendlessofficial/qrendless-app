// ─── App Overlay Primitives — Barrel Exports ──────────────────────────────────
// This is the ONLY sanctioned import path for Radix overlay components.
// Raw imports from @/components/ui/dropdown-menu, etc. are blocked by ESLint.
//
// These wrappers enforce:
//   • modal={false} for DropdownMenu, Select, Popover (prevents react-remove-scroll
//     from freezing the inner scroll container)
//   • useScrollLock integration for Dialog, Sheet, AlertDialog (locks the real
//     scroll container, not window/body)
//   • Reference-counted locking so nested overlays don't accidentally unlock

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
} from './app-dropdown-menu';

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
} from './app-select';

export {
  AppDialog,
  AppDialogTrigger,
  AppDialogContent,
  AppDialogHeader,
  AppDialogFooter,
  AppDialogTitle,
  AppDialogDescription,
  AppDialogClose,
} from './app-dialog';

export {
  AppSheet,
  AppSheetTrigger,
  AppSheetContent,
  AppSheetHeader,
  AppSheetFooter,
  AppSheetTitle,
  AppSheetDescription,
  AppSheetClose,
} from './app-sheet';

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
} from './app-alert-dialog';

export {
  AppPopover,
  AppPopoverTrigger,
  AppPopoverContent,
  AppPopoverAnchor,
} from './app-popover';
