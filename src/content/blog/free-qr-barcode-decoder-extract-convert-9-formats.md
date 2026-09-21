---
title: "Free QR & Barcode Decoder: Unlimited Extract Data & Convert to Raw, JSON, SVG, HTML, Base64, CSS, MD, Python, JS"
date: 2025-03-05
description: "Decode QR codes and barcodes free — extract data and convert into 9 formats: Raw, JSON, SVG, HTML, Base64, CSS, MD, Python, JS. Deep parsing (vCards to Python dicts). No sign-up. Built for developers."
---

# Free QR & Barcode Decoder: Unlimited Extract Data & Convert to Raw, JSON, SVG, HTML, Base64, CSS, MD, Python, JS

## What Is a QR Code Decoder and Why Developers Need One

A **QR code decoder** reads a QR code image and extracts the data inside it. Unlike a scanner (which uses your camera), a **decoder** works on uploaded image files — PNG, JPG, WebP, BMP, or any image format.

Most QR decoders just show you the raw text. They tell you "the QR code contains: https://example.com" and that is it.

**QREndlessPro does not just decode — it extracts data and converts it into 9 exact formats** that developers, designers, and data analysts actually need:

1. **Raw** — The original decoded text string
2. **JSON** — Structured JSON object with parsed fields
3. **SVG** — Vector SVG rendering of the QR code
4. **HTML** — Ready-to-use HTML snippet for embedding
5. **Base64** — Base64-encoded data URL for CSS and APIs
6. **CSS** — CSS code with the QR code as a background-image
7. **Markdown (MD)** — Markdown-formatted representation
8. **Python** — Python code (dictionaries, variables, class definitions)
9. **JavaScript (JS)** — JS code (objects, arrays, function calls)

**This is the only free QR decoder that outputs 9 developer-ready formats.** No other tool — free or paid — converts decoded data into Python dictionaries, JavaScript objects, and CSS backgrounds.

## 9 Output Formats — Every Format a Developer Needs

### 1. Raw Format

The simplest output — just the decoded text string, exactly as encoded in the QR code.

**Example**: If you decode a URL QR code, you get:
```
https://example.com/product/123
```

**Use this when**: You need the exact content for copy-paste, API input, or manual verification.

### 2. JSON Format

Structured JSON object with parsed fields. The decoder intelligently parses different QR content types:

**Example**: Decode a vCard QR code and get:
```json
{
  "type": "vcard",
  "version": "3.0",
  "firstName": "John",
  "lastName": "Smith",
  "email": "john@example.com",
  "phone": "+1-555-1234",
  "organization": "Acme Corp",
  "title": "Developer",
  "url": "https://example.com"
}
```

**Use this when**: You need structured data for API responses, database imports, or data processing pipelines.

### 3. SVG Format

Vector SVG rendering of the decoded QR code. The SVG matches the original QR code's exact module layout, colors, and dimensions.

**Use this when**: You want to re-render the decoded QR code in a web page, design tool, or print material. SVG scales to any size without quality loss.

### 4. HTML Format

Ready-to-use HTML snippet for embedding the QR code in any web page:

```html
<img src="data:image/png;base64,..."
     alt="QR Code: https://example.com"
     width="256" height="256" />
```

**Use this when**: You need to embed a decoded QR code in a website, email template, or documentation page.

### 5. Base64 Format

Base64-encoded PNG data URL of the QR code:

```
data:image/png;base64,iVBORw0KGgoAAAANSUhEUg...
```

**Use this when**: You need the QR code as a data URL for CSS backgrounds, API payloads, or inline embedding without separate image files.

### 6. CSS Format

CSS code with the QR code as a background-image property:

```css
.qr-code {
  width: 256px;
  height: 256px;
  background-image: url("data:image/png;base64,iVBOR...");
  background-size: contain;
  background-repeat: no-repeat;
}
```

**Use this when**: You need to style a web element with the decoded QR code as its visual background. Copy-paste directly into your stylesheet.

### 7. Markdown (MD) Format

Markdown-formatted representation of the decoded content:

```markdown
## QR Code Decoded

**Type**: Website URL
**Content**: https://example.com/product/123

![QR Code](data:image/png;base64,...)
```

**Use this when**: You need to document decoded QR codes in GitHub READMEs, blog posts, or technical documentation using Markdown formatting.

### 8. Python Format

Python code with the decoded content converted into native Python data structures:

**Example**: Decode a vCard QR code and get:
```python
contact = {
    "type": "vcard",
    "version": "3.0",
    "first_name": "John",
    "last_name": "Smith",
    "email": "john@example.com",
    "phone": "+1-555-1234",
    "organization": "Acme Corp",
    "title": "Developer",
    "url": "https://example.com"
}
```

**Example**: Decode a WiFi QR code and get:
```python
wifi_config = {
    "type": "wifi",
    "ssid": "MyNetwork",
    "password": "mypassword123",
    "encryption": "WPA",
    "hidden": False
}
```

**Use this when**: You need decoded QR data as Python variables for scripts, data processing, or integration with Python applications. This is the **deepest parsing available in any free QR decoder** — vCard fields are parsed into named dictionary keys, not just raw text.

### 9. JavaScript (JS) Format

JavaScript code with decoded content converted into native JS objects:

**Example**: Decode a vCard QR code and get:
```javascript
const contact = {
  type: "vcard",
  version: "3.0",
  firstName: "John",
  lastName: "Smith",
  email: "john@example.com",
  phone: "+1-555-1234",
  organization: "Acme Corp",
  title: "Developer",
  url: "https://example.com"
};
```

**Use this when**: You need decoded QR data for JavaScript applications, React components, Node.js scripts, or API integration. Copy-paste directly into your codebase.

## Deep Parsing — Not Just Raw Text Extraction

Most QR decoders dump the raw text and leave you to parse it yourself. If you decode a vCard QR code, you get a wall of `BEGIN:VCARD\nVERSION:3.0\nN:Smith;John\n...END:VCARD` text that you have to manually parse.

**QREndlessPro does deep parsing** for common QR content types:

| Content Type | What Gets Parsed | Output Fields |
|-------------|-----------------|---------------|
| **vCard** | Name, email, phone, org, title, URL, address | 10+ named fields in JSON/Python/JS |
| **WiFi** | SSID, password, encryption type, hidden flag | 4 structured fields |
| **URL** | Protocol, domain, path, query params | Decomposed URL parts |
| **Email (mailto:)** | Email address, subject, body, CC | 4 structured fields |
| **Phone (tel:)** | Phone number, extension | 2 structured fields |
| **SMS** | Phone number, message body | 2 structured fields |
| **Geo coordinates** | Latitude, longitude, altitude | 3 numeric fields |
| **Calendar event** | Title, start date, end date, location, description | 5+ structured fields |
| **UPI payment** | Payee VPA, amount, transaction note, merchant name | 4 payment fields |

**Deep parsing means you get ready-to-use structured data, not raw text you have to parse yourself.** This saves developers hours of work per project.

## Verify Scan — Confirm Your QR Code Works

After decoding, QREndlessPro offers a **"Verify Scan" feature** that re-encodes the decoded content into a new QR code and checks whether the re-encoded data matches the original decoded data byte-for-byte.

This is important for:

- **Testing QR code production quality** — Verify that printed QR codes decode correctly and contain the exact data you intended
- **Checking encoding accuracy** — Confirm that your QR code generator created the right content
- **Debugging QR code pipelines** — Ensure data is not corrupted during generation, storage, or transmission
- **Quality control for printing** — Verify mass-produced QR codes (packaging, tickets, labels) before distribution

**No other free QR decoder includes a verify/round-trip check.** This feature alone makes QREndlessPro essential for any developer working with QR codes.

## How to Decode a QR Code — Step by Step

1. **Open the Decoder** — Click "Decoder" in the QREndlessPro navigation
2. **Upload your image** — Drag and drop a PNG, JPG, WebP, or BMP file, or click to browse. You can also paste a QR code image directly from clipboard (Ctrl+V).
3. **See decoded content** — The raw decoded text appears instantly
4. **Choose your output format** — Click any of the 9 format tabs (Raw, JSON, SVG, HTML, Base64, CSS, MD, Python, JS) to see the content in that format
5. **Copy the result** — One click to copy the formatted output to clipboard
6. **Download the result** — Save the formatted output as a file

**Total time: under 1 second** for most QR codes. Larger QR codes (version 20+) take 1-2 seconds.

## Supported Barcode Formats for Decoding

The decoder supports the same 14+ barcode formats as the scanner:

| Format | Type | Common Use |
|--------|------|-----------|
| **QR Code** | 2D | URLs, vCards, WiFi, payments, text |
| **Data Matrix** | 2D | Medical labels, electronics parts |
| **PDF417** | 2D | Driver licenses, boarding passes |
| **Aztec** | 2D | Transport tickets, event passes |
| **EAN-13** | 1D | Retail product barcodes |
| **EAN-8** | 1D | Small product barcodes |
| **UPC-A** | 1D | US retail barcodes |
| **UPC-E** | 1D | Compressed US product barcodes |
| **Code 128** | 1D | Shipping labels, inventory |
| **Code 39** | 1D | Industrial, automotive |
| **Codabar** | 1D | Libraries, blood banks |
| **ITF** | 1D | Shipping containers |
| **ISBN** | 1D | Book identification |

## Detect QR Content Type Automatically

QREndlessPro **automatically detects the content type** of any decoded QR code:

- **URL** — Detects http/https links
- **Email** — Detects mailto: addresses
- **Phone** — Detects tel: numbers
- **SMS** — Detects sms: messages
- **WiFi** — Detects WIFI: network configurations
- **vCard** — Detects BEGIN:VCARD contact data
- **Calendar** — Detects BEGIN:VCALENDAR events
- **Geo** — Detects geo: latitude/longitude coordinates
- **UPI** — Detects upi:// payment addresses
- **Plain text** — Everything else

Once the type is detected, the **deep parser** extracts the relevant fields for that type, producing structured JSON, Python, and JavaScript output.

## 100% Browser-Based — No Data Upload

When you decode a QR code containing sensitive data (payment addresses, WiFi passwords, personal contacts), you do not want that data sent to a server.

**QREndlessPro runs entirely in your browser.** The image is processed locally using a WASM decoding engine. The decoded data stays on your device. No image upload, no server processing, no data storage.

This makes QREndlessPro safe for decoding:

- **UPI payment QR codes** — Contains bank account VPA addresses
- **Bitcoin/crypto QR codes** — Contains wallet addresses and amounts
- **WiFi QR codes** — Contains network passwords
- **vCard QR codes** — Contains personal contact details
- **Medical QR codes** — Contains health information and prescriptions

## Works on Any Device — No App Needed

- **iPhone/iPad (iOS)** — Works in Safari and Chrome. Upload images from camera roll or paste from clipboard.
- **Android** — Works in Chrome, Firefox, Samsung Internet. Upload from gallery or take photo directly.
- **Desktop (Mac/Windows/Linux)** — Full experience with drag-and-drop upload, clipboard paste, and all 9 format tabs.

No app download. No account. Just open the browser and start decoding.

## Batch Decode — Multiple Images at Once

Upload **up to 100 images** and decode all QR codes and barcodes in every image simultaneously. Results are shown in a table with format type, decoded content, and source image reference.

**Export batch results as CSV or JSON** for easy integration with databases, spreadsheets, or data processing tools.

## Why QREndlessPro Is the Best Free QR & Barcode Decoder

| Feature | QREndlessPro | ZBar | ConvertAPI | Generic Decoder |
|---------|-------------|------|-----------|----------------|
| Output formats | **9 (Raw, JSON, SVG, HTML, Base64, CSS, MD, Python, JS)** | 1 (Raw) | 1 (JSON) | 1 (Raw) |
| Deep parsing | **Yes (vCard, WiFi, URL, etc.)** | No | Limited | No |
| Python output | **Yes (named dicts)** | No | No | No |
| JavaScript output | **Yes (JS objects)** | No | No | No |
| CSS output | **Yes (background-image)** | No | No | No |
| Verify Scan | **Yes (round-trip check)** | No | No | No |
| Barcode formats | **14+** | 5-10 | QR only | QR only |
| Batch decode | **100 images** | No | No | No |
| Sign-up required | **No** | No | Yes | Varies |
| Browser-based | **100%** | CLI only | API only | Varies |
| Price | **Free** | Free | Paid | Varies |

**QREndlessPro is the only free decoder that converts QR data into 9 developer formats with deep parsing, verification, and batch processing — all in the browser.**

## Who Uses This Free QR Decoder

- **Developers** — Decode QR codes and convert data into Python dictionaries, JavaScript objects, or JSON for application integration
- **QA engineers** — Verify QR code production quality with round-trip decode-encode-check
- **Data analysts** — Batch decode 100 QR code images and export structured data as CSV/JSON for analysis
- **Security researchers** — Decode QR codes from suspicious sources safely in the browser without server upload
- **Product managers** — Verify that marketing QR codes contain the correct URLs and tracking parameters
- **Print shops** — Verify customer-submitted QR codes decode correctly before printing
- **Reverse engineers** — Extract data from QR codes in apps, websites, and physical products
- **Students** — Learn how QR codes encode data by decoding and examining the content structure

## Frequently Asked Questions

### Can this decoder convert QR data into Python code?
**Yes.** The Python format output creates native Python dictionaries with named fields. vCard QR codes become `contact = {...}` dicts. WiFi QR codes become `wifi_config = {...}` dicts. URL QR codes become parsed URL components.

### Can it convert into JavaScript objects?
**Yes.** The JS format creates native JavaScript objects with camelCase keys. Copy-paste directly into React components, Node.js scripts, or browser-side code.

### What does "deep parsing" mean?
**Deep parsing means the decoder recognizes the content type (vCard, WiFi, URL, etc.) and extracts individual fields** instead of just returning the raw text. For a vCard, you get `firstName`, `lastName`, `email` as separate fields — not a single `BEGIN:VCARD\n...` string.

### What is the "Verify Scan" feature?
**Verify Scan re-encodes the decoded data into a new QR code and checks that it matches the original byte-for-byte.** This confirms the QR code was correctly generated and the decode was accurate. Essential for production quality control.

### How many images can I decode at once?
**Up to 100 images per batch.** All images are processed simultaneously in a WASM Worker Pool. Results are shown in a table and can be exported as CSV or JSON.

### Is my decoded data private?
**Yes.** 100% browser-based processing. Images are decoded locally using WASM. No server upload, no data storage, no tracking.

### Does it work on iPhone?
**Yes.** Open in Safari or Chrome on iOS. Upload images from your camera roll. Decode and convert into any of 9 formats. No app needed.

### Can I decode barcodes (not just QR codes)?
**Yes.** 14+ barcode formats including EAN-13, UPC-A, Code 128, Data Matrix, PDF417, and more. All decoded content can be converted into 9 output formats.

---

**Ready to decode QR codes and convert data into 9 formats?** Use our [Free QR & Barcode Decoder at QREndless](/qr-generator) — Raw, JSON, SVG, HTML, Base64, CSS, MD, Python, JS output, deep parsing, no sign-up.
