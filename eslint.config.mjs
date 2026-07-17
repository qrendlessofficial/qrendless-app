import nextCoreWebVitals from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";

const eslintConfig = [...nextCoreWebVitals, ...nextTypescript, {
  rules: {
    // ─── TypeScript rules (SAFETY NET — catches type errors at build time) ───
    "@typescript-eslint/no-explicit-any": "warn",           // any = hole in type system
    "@typescript-eslint/no-unused-vars": ["warn", {         // dead code detection
      argsIgnorePattern: "^_",                              // _prefixed params are OK (intentional)
      varsIgnorePattern: "^_",                              // _prefixed vars are OK (destructuring leftovers)
      caughtErrorsIgnorePattern: "^_",                      // catch (_e) is OK
    }],
    "@typescript-eslint/no-non-null-assertion": "warn",     // ! operator can crash at runtime
    "@typescript-eslint/ban-ts-comment": "warn",            // @ts-ignore hides bugs
    "@typescript-eslint/prefer-as-const": "warn",           // auto-fixable, more accurate
    "@typescript-eslint/no-unused-disable-directive": "off",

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
    "QRFORGE_PRO_BACKUP/**",
    "cloudflare/**",
    "fix-encode.mjs",
    "persistence/**",
    "mini-services/**",
    "public/**",
  ]
}];

export default eslintConfig;
