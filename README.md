# 🔍 Drawing Detective

**Uncover hidden origins in engineering drawings — instantly, privately, in your browser.**

[![Live Demo](https://img.shields.io/badge/🌐_Live_Demo-Drawing_Detective-F59E0B?style=for-the-badge)](https://bigbeave.github.io/DrawingDetective/)

---

## What It Does

Drop any PDF engineering drawing and Drawing Detective will automatically extract and analyze:

- **🏭 Original Manufacturer / OEM** — identify who actually made the drawing
- **👤 People** — designers, checkers, approvers buried in title blocks and metadata
- **📍 Addresses & Locations** — street addresses, city/state/zip patterns
- **📞 Contact Info** — emails, phone numbers, websites
- **🖥️ CAD Software** — SolidWorks, AutoCAD, CATIA, Inventor, Creo, NX, and more
- **💻 Machine Names** — computer/user names from PDF author fields
- **🔒 Proprietary Notices** — legal text revealing the true drawing owner
- **📋 Part & Job Numbers** — P/N, DWG#, job numbers, revisions, materials

## Key Features

- **Drag & drop** one or multiple PDFs at once
- **Confidence scoring** — automatically rates how much source data was found
- **Highlighted raw text** — key findings are color-coded in the extracted text
- **Export reports** — download a full text report of all findings
- **100% client-side** — **no files are uploaded anywhere**. Everything runs in your browser.

## Use Cases

- 🔎 **Source identification** — find who actually manufactured a part from its drawing
- 🏭 **Go direct** — bypass middlemen by identifying the original OEM
- 📊 **Due diligence** — verify drawing origins during procurement
- 🔐 **IP analysis** — check if proprietary notices or watermarks are present

## How to Use

1. Visit the [live app](https://bigbeave.github.io/DrawingDetective/)
2. Drag & drop a PDF engineering drawing (or click to browse)
3. Review the analysis results across organized cards
4. Export a report if needed

## Tech Stack

- **HTML5 / CSS3 / Vanilla JavaScript** — no frameworks, no build step
- **[PDF.js](https://mozilla.github.io/pdf.js/)** (Mozilla) — client-side PDF parsing
- **GitHub Pages** — free static hosting

## Privacy

Drawing Detective processes everything locally in your browser. No PDF data is ever transmitted to any server. The only network requests are loading the page itself and the PDF.js library from a CDN.

## Running Locally

Simply open `index.html` in any modern browser, or use a local server:

```bash
# Python
python -m http.server 8080

# Node.js
npx serve .
```

## Desktop Executable

A standalone Windows `.exe` is also available (built with PyInstaller). It starts a local HTTP server and opens your default browser. See `DrawingDetective.py` and `DrawingDetective.spec` for build details.

---

**Made with ☕ and curiosity.**
