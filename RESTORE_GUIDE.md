# QRForge PRO — Project Restore Guide

## Quick Restore (From Git Bundle)

The file `my-project-git-bundle.bundle` (located at `/home/z/`) contains the **complete git history** of this project. To restore:

```bash
# 1. Clone from the bundle
git clone /home/z/my-project-git-bundle.bundle my-project
cd my-project

# 2. Install dependencies
bun install

# 3. Setup database
bun run db:push

# 4. Start dev server
bun run dev
```

## Quick Restore (From Source Archive)

The file `my-project-slim-backup.tar.gz` (located at `/home/z/`) contains the **source code only** (no git history). To restore:

```bash
# 1. Extract
tar xzf my-project-slim-backup.tar.gz
cd my-project

# 2. Initialize git (optional)
git init && git add -A && git commit -m "Initial restore"

# 3. Install dependencies
bun install

# 4. Setup database
bun run db:push

# 5. Start dev server
bun run dev
```

## Full Restore (From Scratch — No Backup Files)

If no backup files are available, the project can be recreated from scratch:

### Step 1: Create Next.js Project
```bash
bunx create-next-app@latest my-project --typescript --tailwind --eslint --app --src-dir
cd my-project
```

### Step 2: Install All Dependencies
```bash
bun add framer-motion zustand sonner lucide-react qrcode jsqr jszip jspdf sharp \
  @prisma/client prisma next-auth next-themes lz-string uuid file-saver \
  class-variance-authority clsx tailwind-merge cmdk date-fns \
  react-hook-form @hookform/resolvers zod recharts react-markdown \
  react-syntax-highlighter react-resizable-panels vaul input-otp \
  embla-carousel-react react-day-picker @radix-ui/react-accordion \
  @radix-ui/react-alert-dialog @radix-ui/react-aspect-ratio \
  @radix-ui/react-avatar @radix-ui/react-checkbox \
  @radix-ui/react-collapsible @radix-ui/react-context-menu \
  @radix-ui/react-dialog @radix-ui/react-dropdown-menu \
  @radix-ui/react-hover-card @radix-ui/react-label \
  @radix-ui/react-menubar @radix-ui/react-navigation-menu \
  @radix-ui/react-popover @radix-ui/react-progress \
  @radix-ui/react-radio-group @radix-ui/react-scroll-area \
  @radix-ui/react-select @radix-ui/react-separator \
  @radix-ui/react-slider @radix-ui/react-slot @radix-ui/react-switch \
  @radix-ui/react-tabs @radix-ui/react-toast @radix-ui/react-toggle \
  @radix-ui/react-toggle-group @radix-ui/react-tooltip \
  @tanstack/react-query @tanstack/react-table @tanstack/react-virtual \
  @dnd-kit/core @dnd-kit/sortable @dnd-kit/utilities \
  z-ai-web-dev-sdk idb-keyval @zxing/library @mdxeditor/editor
```

### Step 3: Source Code Files
The project has **127 source files** in `src/`. The file `FILE_MANIFEST.txt` contains SHA-256 hashes of every source file for integrity verification.

### Key Architecture Files
- `src/app/page.tsx` — Main app entry (renders CustomizeQRApp)
- `src/lib/customize-store.ts` — Zustand state management (central store)
- `src/components/qr/CustomizeQRApp.tsx` — Main app with 3-step flow
- `src/components/qr/CustomizeDownloadPanel.tsx` — 14-tab customization panel
- `src/components/qr/CustomizeDownloadPopup.tsx` — Download page with customize/download modes
- `src/components/qr/CustomizeQRPreview.tsx` — QR preview (showcase/compact/full modes)
- `src/components/qr/CustomizeDynamicForm.tsx` — Dynamic form for QR data entry
- `src/lib/qr-custom-renderer.ts` — Custom QR code rendering engine
- `src/lib/qr-types.ts` — 40+ QR type definitions
- `src/lib/qr-validation.ts` — QR content validation
- `src/lib/qr-frame-templates.ts` — 21 SVG frame templates
- `src/lib/qr-visual-utils.ts` — Visual size/print utilities
- `prisma/schema.prisma` — Database schema

## Backup Files Location

| File | Size | Contents |
|------|------|----------|
| `/home/z/my-project-git-bundle.bundle` | ~78MB | Full git history (all commits) |
| `/home/z/my-project-slim-backup.tar.gz` | ~27MB | Source code only (no node_modules/.next) |
| `/home/z/my-project-source.zip` | ~71MB | Source code from git archive |
| `/home/z/my-project-backup.tar.gz` | ~123MB | Everything including design templates |

## App Flow (3 Steps)

1. **Choose Type** → Select from 40+ QR types
2. **Enter Data** → Fill dynamic form for selected type
3. **Download** → Customize + Download page (defaults to Customize tab)

## Important Notes

- Always use `bun` (not npm/yarn) for package management
- Dev server runs on port 3000
- Database is SQLite at `db/custom.db`
- The `z-ai-web-dev-sdk` is used ONLY in backend API routes, never in client components
- All shadcn/ui components are in `src/components/ui/`
