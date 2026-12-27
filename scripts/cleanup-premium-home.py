#!/usr/bin/env python3
"""One-shot dead-code cleanup for PremiumHomePage.tsx (Wave parity pass).

Removes orphaned blocks left behind after the old home sections were deleted:
TOOL_HREF, QUICK_CATEGORIES, WEBMCP_SEARCH_ATTRS + comment, TOOL_FINDER_INDEX,
popularTypeHref, orphan Category-Demo comment, POPULAR_TYPES, FEATURE_CARDS,
MARKETING_STATS, SAFETY_BADGES, unused store selectors, toolFinderQuery state,
handleCategoryClick, handlePopularTypeClick, handleToolFinderSubmit + comment,
SectionHeader function, and unused imports.
Nothing else is touched. Idempotent-ish: exits 1 if a marker is missing.
"""
import sys

PATH = "src/components/qr/PremiumHomePage.tsx"

with open(PATH, "r", encoding="utf-8") as f:
    lines = f.readlines()


def find_line(pred, start=0):
    for i in range(start, len(lines)):
        if pred(lines[i]):
            return i
    return -1


def cut(start_pred, end_pred, start_from=0, label=""):
    """Remove lines [start .. end] inclusive, where start matches start_pred
    and end is the first line after start matching end_pred."""
    s = find_line(start_pred, start_from)
    if s < 0:
        print(f"MISS start: {label}")
        return start_from, False
    e = -1
    for i in range(s + 1, len(lines)):
        if end_pred(lines[i]):
            e = i
            break
    if e < 0:
        print(f"MISS end: {label}")
        return s, False
    # swallow one following blank line to avoid blank buildup
    e2 = e + 1
    if e2 < len(lines) and lines[e2].strip() == "":
        e2 += 1
    del lines[s:e2]
    print(f"cut {label}: lines {s + 1}-{e + 1}")
    return s, True


ok = True

# A: TOOL_HREF const + decorative comment
_, r = cut(
    lambda l: "Tool href mapping for Googlebot crawlability" in l,
    lambda l: l.rstrip() == "};",
    label="TOOL_HREF",
)
ok &= r

# B: QUICK_CATEGORIES
_, r = cut(
    lambda l: l.startswith("const QUICK_CATEGORIES = ["),
    lambda l: l.rstrip() == "] as const;",
    label="QUICK_CATEGORIES",
)
ok &= r

# C: WebMCP comment + WEBMCP_SEARCH_ATTRS
_, r = cut(
    lambda l: "Tool Finder (WebMCP siteSearch" in l,
    lambda l: l.rstrip() == "};",
    label="WEBMCP_SEARCH_ATTRS",
)
ok &= r

# D: TOOL_FINDER_INDEX
_, r = cut(
    lambda l: l.startswith("const TOOL_FINDER_INDEX"),
    lambda l: l.rstrip() == "];",
    label="TOOL_FINDER_INDEX",
)
ok &= r

# E: popularTypeHref + its comment (final brace is at column 0)
_, r = cut(
    lambda l: "Deep link for a popular QR type card" in l,
    lambda l: l.startswith("}"),
    label="popularTypeHref",
)
ok &= r

# F: orphan Category-Demo comment + POPULAR_TYPES
_, r = cut(
    lambda l: "Category Demo Images" in l,
    lambda l: "getActivePopularTypes();" in l,
    label="POPULAR_TYPES+comment",
)
ok &= r

# G: FEATURE_CARDS (ends with the expiry entry's `] as const;`)
_, r = cut(
    lambda l: "Tool Cards — each maps to a real tool" in l,
    lambda l: l.rstrip() == "] as const;",
    label="FEATURE_CARDS",
)
ok &= r

# H: MARKETING_STATS
_, r = cut(
    lambda l: "Marketing Stats — non-clickable" in l,
    lambda l: l.rstrip() == "] as const;",
    label="MARKETING_STATS",
)
ok &= r

# I: SAFETY_BADGES
_, r = cut(
    lambda l: "Safety Badges — zero-harm guarantee strip" in l,
    lambda l: l.rstrip() == "] as const;",
    label="SAFETY_BADGES",
)
ok &= r

# J: unused store selectors (3 consecutive lines)
s = find_line(lambda l: "const setSelectedCategory = useQRStore" in l)
if s >= 0 and "const setSelectedType = useQRStore" in lines[s + 1] and "const setStep = useQRStore" in lines[s + 2]:
    del lines[s:s + 3]
    print("cut store selectors")
else:
    print("MISS store selectors")
    ok = False

# K: toolFinderQuery state + comment
_, r = cut(
    lambda l: "SAGE WebMCP tool finder" in l and "query state" in l,
    lambda l: "toolFinderQuery, setToolFinderQuery" in l,
    label="toolFinderQuery state",
)
ok &= r

# L: handleCategoryClick
_, r = cut(
    lambda l: "const handleCategoryClick = useCallback(" in l,
    lambda l: l.rstrip() == "  );" and True,
    label="handleCategoryClick",
)
ok &= r

# M: handlePopularTypeClick
_, r = cut(
    lambda l: "const handlePopularTypeClick = useCallback(" in l,
    lambda l: l.rstrip() == "  );",
    label="handlePopularTypeClick",
)
ok &= r

# N: handleToolFinderSubmit + comment
_, r = cut(
    lambda l: "SAGE WebMCP siteSearch — submit handler" in l,
    lambda l: "}, [toolFinderQuery]);" in l,
    label="handleToolFinderSubmit",
)
ok &= r

# O: SectionHeader function + its comment (brace-balanced cut)
s = find_line(lambda l: "Reusable Section Header" in l)
if s >= 0:
    # include preceding blank? cut comment through balanced braces of `function SectionHeader({`
    fs = find_line(lambda l: l.startswith("function SectionHeader({"), s)
    depth = 0
    e = -1
    for i in range(fs, len(lines)):
        depth += lines[i].count("{") - lines[i].count("}")
        if depth == 0 and i > fs:
            e = i
            break
    if e >= 0:
        e2 = e + 1
        if e2 < len(lines) and lines[e2].strip() == "":
            e2 += 1
        del lines[s:e2]
        print(f"cut SectionHeader: lines {s + 1}-{e + 1}")
    else:
        print("MISS SectionHeader end")
        ok = False
else:
    print("MISS SectionHeader start")
    ok = False

# ── imports ──────────────────────────────────────────────────────────────────
drop_imports = [
    "import { CATEGORIES, getActivePopularTypes, getTypeById } from '@/lib/qr-types';\n",
    "import { getCategorySlugById } from '@/lib/category-seo-config';\n",
    "import { Button } from '@/components/ui/button';\n",
    "import { Input } from '@/components/ui/input';\n",
    "import { Badge } from '@/components/ui/badge';\n",
]
for imp in drop_imports:
    if imp in lines:
        lines.remove(imp)
        print(f"cut import: {imp.strip()}")
    else:
        print(f"MISS import: {imp.strip()}")
        ok = False

# sprite-icons named imports to drop
drop_names = {"  Zap,\n", "  Shield,\n", "  Palette,\n", "  Layers,\n",
              "  ScanLine,\n", "  Code2,\n", "  Lock,\n", "  Star,\n",
              "  ShieldCheck,\n", "  Wrench,\n", "  Github,\n", "  EyeOff,\n"}
for name in drop_names:
    if name in lines:
        lines.remove(name)
    else:
        print(f"MISS icon: {name.strip()}")
        ok = False

with open(PATH, "w", encoding="utf-8") as f:
    f.writelines(lines)

print("OK" if ok else "PARTIAL — check MISS lines above")
sys.exit(0 if ok else 1)
