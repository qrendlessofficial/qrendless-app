// ─── Sanctioned Overlay Components — Barrel Exports ──────────────────────────
// This is the recommended import path for all overlay primitives.
// These components have correct `modal` defaults for this app's scroll architecture:
//   - DropdownMenu → modal=false (nav menus, theme toggle — should NOT lock scroll)
//   - Select → modal=false (form fields — should NOT lock scroll)
//   - Dialog → modal=true (actual modals — SHOULD lock scroll + trap focus)
//   - AlertDialog → modal=true (confirmation modals — SHOULD lock scroll)
//   - Sheet → modal=true (drawers — SHOULD lock scroll)
//   - Popover → modal=false (tooltips/popovers — should NOT lock scroll)
//
// IMPORTANT: Do NOT import directly from @radix-ui/react-* in app code.
// ESLint will block those imports. Use these wrappers or @/components/ui/* instead.

export {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuCheckboxItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuLabel,
  DropdownMenuPortal,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

export {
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
} from '@/components/ui/select';

export {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';

export {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogOverlay,
  AlertDialogPortal,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';

export {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';

export {
  Popover,
  PopoverAnchor,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
