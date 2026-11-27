"""Build /audit/INVENTORY.csv from /home/z/audit-work/routes.txt + route-pattern classification.
Categories follow the site's own structure. Archetypes per spec:
A file-in/file-out, B text-in/text-out, C generators, D camera/scanner,
E visual editors, F calculators/converters, G wizards, H content/category pages.
"""
import csv
from collections import Counter

routes = [r.strip() for r in open("/home/z/audit-work/routes.txt") if r.strip()]
routes = [""] + [r for r in routes if r != "/"]  # "" = home


def classify(route: str):
    r = route.strip("/")
    if r == "":
        return "Content/Utility", "Home / multi-tool hub", "H"
    if r in {"qr-scanner"}:
        return "QR Codes", r, "D"
    if r in {"qr-generator", "bulk-qr", "qr-customize", "qr-expiry-checker"}:
        return "QR Codes", r, "C"
    if r in {"qr-enhancer", "qr-decoder"}:
        return "QR Codes", r, "A"
    if r.startswith("barcode") or r in {"bulk-barcode", "gs1-digital-link", "gs1-prefix-lookup", "check-digit-calculator", "document-scanner"}:
        if r in {"barcode-scanner", "barcode-billing-scanner", "document-scanner"}:
            return "Barcode", r, "D"
        if r in {"barcode-generator", "barcode-embed", "barcode-labels", "bulk-barcode"}:
            return "Barcode", r, "C"
        if r in {"barcode-enhancer"}:
            return "Barcode", r, "A"
        if r in {"barcode-lookup", "gs1-prefix-lookup", "gs1-digital-link"}:
            return "Barcode", r, "B"
        if r in {"barcode-validator", "barcode-verifier", "check-digit-calculator"}:
            return "Barcode", r, "F"
        return "Barcode", r, "C"
    if r in {"label-cover-designer", "book-cover-designer"}:
        return "Design", r, "E"
    if r in {"image-cropper", "image-collage", "image-combiner"}:
        return "Image Tools", r, "E"
    if r.startswith("image") or r in {"bulk-image-resizer"}:
        return "Image Tools", r, "A"
    if r in {"html-to-pdf", "text-to-pdf"}:
        return "PDF Tools", r, "B"
    if r.startswith("pdf") or r in {"blank-pdf", "jpg-to-pdf", "image-to-pdf"}:
        return "PDF Tools", r, "A"
    calc_like = {
        "unit-converter", "currency-converter", "temperature-converter",
        "percentage-change-calculator", "tip-calculator", "mortgage-calculator-uk",
        "day-counter", "roman-numeral-converter", "shoe-size-conversion",
    }
    gen_c_extra = {"random-number-generator", "dice-roller"}
    if r in gen_c_extra:
        return "Generators & Text", r, "C"
    if r.endswith("-calculator") or r in calc_like:
        return "Calculators", r, "F"
    gen_c = {
        "password-generator", "passphrase-generator", "uuid-generator",
        "color-palette-generator", "css-gradient-generator", "box-shadow-generator",
        "dummy-data-generator", "sscc-generator", "zpl-generator",
        "lorem-ipsum-generator", "robots-txt-generator", "meta-tag-generator",
    }
    gen_b = {
        "hash-generator", "base64-encoder-decoder", "url-encoder-decoder",
        "slug-generator", "text-case-converter",
    }
    if r in gen_c:
        return "Generators & Text", r, "C"
    if r in gen_b:
        return "Generators & Text", r, "B"
    return "Content/Utility", r, "H"


rows = []
for i, route in enumerate(routes, 1):
    cat, tool, arch = classify(route)
    url = route if route else "/"
    rows.append({
        "ID": f"T{i:03d}", "category": cat, "tool": tool, "URL": url,
        "archetype": arch, "status": "NOT_TESTED", "last_verified": "",
    })

with open("/home/z/my-project/audit/INVENTORY.csv", "w", newline="") as f:
    w = csv.DictWriter(f, fieldnames=list(rows[0].keys()))
    w.writeheader()
    w.writerows(rows)

print(f"TOTAL {len(rows)} entries")
print("CATEGORIES:", dict(Counter(r["category"] for r in rows)))
print("ARCHETYPES:", dict(Counter(r["archetype"] for r in rows)))
print("Content/Utility:", [r["URL"] for r in rows if r["category"] == "Content/Utility"])
