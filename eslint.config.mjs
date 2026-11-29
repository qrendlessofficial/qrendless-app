import nextCoreWebVitals from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";
// react-hooks rules are configured below — the plugin must be registered
// explicitly in this flat config (Next's presets no longer register it for us).
import reactHooks from "eslint-plugin-react-hooks";

const eslintConfig = [...nextCoreWebVitals, ...nextTypescript, {
  plugins: { "react-hooks": reactHooks },
  rules: {
    // ─── TypeScript rules (SAFETY NET — catches type errors at build time) ───
    "@typescript-eslint/no-explicit-any": "error",           // any = hole in type system
    "@typescript-eslint/no-unused-vars": ["warn", {         // dead code detection
      argsIgnorePattern: "^_",                              // _prefixed params are OK (intentional)
      varsIgnorePattern: "^_",                              // _prefixed vars are OK (destructuring leftovers)
      caughtErrorsIgnorePattern: "^_",                      // catch (_e) is OK
    }],
    "@typescript-eslint/no-non-null-assertion": "warn",     // ! operator can crash at runtime
    "@typescript-eslint/ban-ts-comment": "warn",            // @ts-ignore hides bugs
    "@typescript-eslint/prefer-as-const": "warn",           // auto-fixable, more accurate

    // ─── React rules (SAFETY NET — catches stale closure bugs) ───
    "react-hooks/exhaustive-deps": "warn",                  // #1 React bug source
    "react-hooks/purity": "off",
    "react/no-unescaped-entities": "off",                   // & in text is fine
    "react/display-name": "off",                            // memo() handles this
    "react/prop-types": "off",                              // TypeScript replaces propTypes
    "react-compiler/react-compiler": "off",                 // React Compiler not in use

    // ─── Next.js rules ───
    "@next/next/no-img-element": "off",                     // <img> is fine for dynamic src
    "@next/next/no-html-link-for-pages": "off",             // single-page app, no <Link> needed

    // ─── General JavaScript rules (CODE QUALITY) ───
    "prefer-const": "warn",                                 // let → const when never reassigned
    "no-unused-vars": "off",                                // Using @typescript-eslint version instead
    "no-console": "warn",                                   // Prevents production data leaks
    "no-debugger": "error",                                 // debugger MUST NOT ship to production
    "no-empty": ["warn", { "allowEmptyCatch": true }],     // Empty catch is OK, other empty blocks suspicious
    "no-irregular-whitespace": "error",                     // Hidden Unicode chars break diffs
    "no-case-declarations": "off",
    "no-fallthrough": "off",
    "no-mixed-spaces-and-tabs": "error",                    // Inconsistent indentation
    "no-redeclare": "off",
    "no-undef": "off",                                      // TypeScript handles this
    "no-unreachable": "error",                              // Dead code after return/throw
    "no-useless-escape": "warn",                            // Unnecessary escape characters

    // ─── Scroll Architecture Guardrails (PHASE C) ──────────────────────────────
    // These rules permanently prevent the scroll-lock bug class from re-entering.
    // See docs/scroll-overlay-standard.md for the full standard.

    // C.1: Block direct @radix-ui/react-* imports for overlay components.
    // App code MUST import from @/components/ui/* or @/components/ui/overlays/* instead.
    // The shadcn/ui wrappers set correct `modal` defaults per component type.
    "no-restricted-imports": ["error", {
      paths: [
        {
          name: "@radix-ui/react-dropdown-menu",
          message: "BLOCKED: Import from '@/components/ui/dropdown-menu' instead. Direct Radix DropdownMenu imports bypass scroll-safe modal=false default. See docs/scroll-overlay-standard.md",
        },
        {
          name: "@radix-ui/react-select",
          message: "BLOCKED: Import from '@/components/ui/select' instead. Direct Radix Select imports bypass scroll-safe modal=false default. See docs/scroll-overlay-standard.md",
        },
        {
          name: "@radix-ui/react-dialog",
          message: "BLOCKED: Import from '@/components/ui/dialog' or '@/components/ui/sheet' instead. Direct Radix Dialog imports bypass scroll-safe defaults. See docs/scroll-overlay-standard.md",
        },
        {
          name: "@radix-ui/react-alert-dialog",
          message: "BLOCKED: Import from '@/components/ui/alert-dialog' instead. Direct Radix AlertDialog imports bypass scroll-safe defaults. See docs/scroll-overlay-standard.md",
        },
        {
          name: "@radix-ui/react-popover",
          message: "BLOCKED: Import from '@/components/ui/popover' instead. Direct Radix Popover imports bypass scroll-safe modal=false default. See docs/scroll-overlay-standard.md",
        },
      ],
    }],
    // C.2: Block document.body.style.overflow / document.documentElement.style.overflow mutations
    // These mutations conflict with the app's scroll architecture (inner .overflow-y-auto div).
    // react-remove-scroll (used by Radix overlays) is the only thing that should touch body overflow,
    // and our shadcn/ui wrappers control its behavior via the `modal` prop.
    // Note: We only block overflow/position assignments (not userSelect/cursor which are safe).
    "no-restricted-syntax": ["error", {
      // document.body.style.overflow = '...'
      selector: "AssignmentExpression[left.object.object.object.name=document][left.object.object.property.name=body][left.object.property.name=style][left.property.name=/^(overflow|overflowX|overflowY|position)$/]",
      message: "BLOCKED: Do not assign overflow/position to document.body.style directly. Use useScrollLock() from '@/lib/scroll' instead. See docs/scroll-overlay-standard.md",
    }, {
      // document.documentElement.style.overflow = '...'
      selector: "AssignmentExpression[left.object.object.object.name=document][left.object.object.property.name=documentElement][left.object.property.name=style][left.property.name=/^(overflow|overflowX|overflowY|position)$/]",
      message: "BLOCKED: Do not assign overflow/position to document.documentElement.style directly. Use useScrollLock() from '@/lib/scroll' instead. See docs/scroll-overlay-standard.md",
    }],
  },
}, {
  // ─── Allow raw Radix imports ONLY inside shadcn/ui wrapper files ───
  // These files are the "escape hatch" — they set correct modal defaults.
  files: ["src/components/ui/dropdown-menu.tsx", "src/components/ui/select.tsx", "src/components/ui/dialog.tsx", "src/components/ui/sheet.tsx", "src/components/ui/alert-dialog.tsx", "src/components/ui/popover.tsx", "src/components/ui/overlays/*.tsx"],
  rules: {
    "no-restricted-imports": "off",
  },
}, {
  ignores: [
    "node_modules/**",
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "examples/**",
    "skills",

    "cloudflare/**",
    "fix-encode.mjs",
    "generate-prd.js",
    "persistence/**",
    "mini-services/**",
    "public/**",
    "scripts/ssr-audit.sh",
    "scripts/warmup-routes.sh",
    "scripts/tool-smoke-test.js",
    "scripts/interactive-verify.js",
  ]
}];

export default eslintConfig;
