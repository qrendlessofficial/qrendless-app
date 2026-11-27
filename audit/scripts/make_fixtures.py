"""Phase 0 fixtures: PDFs, images (incl. EXIF-rotated, transparent), edge cases.
All in /audit/fixtures/. Read-only test data — never deployed.
"""
import io
import json
import os

from PIL import Image
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas

FIX = "/home/z/my-project/audit/fixtures"
os.makedirs(FIX, exist_ok=True)


def make_pdf(path, pages):
    buf = io.BytesIO()
    c = canvas.Canvas(buf, pagesize=A4)
    for i in range(pages):
        c.setFont("Helvetica", 14)
        c.drawString(72, 780, f"QREndless mobile-audit fixture — page {i+1} of {pages}")
        c.setFont("Helvetica", 10)
        for row in range(28):
            c.drawString(72, 740 - row * 16, f"Lorem fixture row {row} page {i+1} — the quick brown fox jumps over the lazy dog 0123456789")
        c.showPage()
    c.save()
    data = buf.getvalue()
    with open(path, "wb") as f:
        f.write(data)
    return len(data)


n1 = make_pdf(f"{FIX}/pdf-1page.pdf", 1)
n20 = make_pdf(f"{FIX}/pdf-20pages.pdf", 20)
print(f"pdf-1page {n1}B, pdf-20pages {n20}B")

base = make_pdf(f"{FIX}/.tmp-base.pdf", 2)
with open(f"{FIX}/.tmp-base.pdf", "rb") as f:
    bdata = f.read()
pad = b"%" + b"0" * (30 * 1024 * 1024 - 2) + b"\n"
with open(f"{FIX}/pdf-large-30mb.pdf", "wb") as f:
    f.write(bdata + b"\n%% padding for size\n" + pad)
os.remove(f"{FIX}/.tmp-base.pdf")
print("pdf-large-30mb", os.path.getsize(f"{FIX}/pdf-large-30mb.pdf"))

img = Image.new("RGB", (640, 480), (240, 120, 40))
for x in range(0, 640, 40):
    for y in range(0, 480, 40):
        img.paste((255, 255, 255), (x, y, x + 20, y + 20))
img.save(f"{FIX}/jpg-small.jpg", quality=85)

photo = Image.new("RGB", (4000, 3000), (30, 90, 140))
photo.save(
    f"{FIX}/jpg-12mp-exif-rot90.jpg",
    quality=80,
    exif=b"Exif\x00\x00II*\x00\x08\x00\x00\x00\x01\x00\x12\x01\x03\x00\x01\x00\x00\x00\x06\x00\x00\x00\x00\x00\x00\x00",
)

png = Image.new("RGBA", (500, 500), (0, 128, 0, 0))
png.paste((20, 160, 90, 255), (100, 100, 400, 400))
png.save(f"{FIX}/png-transparent.png")
img.save(f"{FIX}/img-small.webp", format="WEBP", quality=80)
photo.save(f"{FIX}/png-large-12mp.png")

with open(f"{FIX}/wrong-type-fake.jpg", "wb") as f:
    f.write(b"this is definitely not a real jpg image\x00\x01\x02")
open(f"{FIX}/empty.bin", "wb").close()
with open(f"{FIX}/long-text.txt", "w") as f:
    f.write(("QREndless fixture long text line. " * 40 + "\n") * 500)

values = {
    "valid": {
        "url": "https://qrendless.pro/qr-generator/",
        "upc_a": "036000291452",
        "ean13": "5901234123457",
        "code128": "ABC-123456",
        "ean8": "96385074",
        "code39": "QRENDLESS-2026",
        "isbn13": "9780306406157",
        "wifi": "WIFI:T:WPA;S:FixtureNet;P:fixturepass123;;",
        "vcard": "BEGIN:VCARD\nVERSION:3.0\nN:Fixture;Test\nTEL:+15551234567\nEND:VCARD",
        "upi": "upi://pay?pa=fixture@upi&pn=Test%20Fixture&am=100.00&cu=INR",
        "geo": "geo:37.7749,-122.4194",
    },
    "invalid": {
        "upc_a_bad_len": "03600029145",
        "ean13_bad_check": "5901234123458",
        "empty_string": "",
        "url_no_tld": "https://qrendless",
        "not_a_barcode": "hello world how are you",
    },
}
with open(f"{FIX}/barcode-url-values.json", "w") as f:
    json.dump(values, f, indent=2)

print("fixtures:")
for fn in sorted(os.listdir(FIX)):
    print(f"  {fn}  {os.path.getsize(os.path.join(FIX, fn))}B")
