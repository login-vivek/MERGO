# MERGO — PDF Merger

A fast, private, browser-based PDF merger. No server. No upload. No BS.

![Mergo Screenshot](https://raw.githubusercontent.com/your-username/mergo/main/assets/screenshot.png)

## Features

- **100% Local Processing** — Files never leave your device. Everything runs in the browser via [pdf-lib](https://github.com/Hopding/pdf-lib).
- **Select Specific Pages** — Expand any PDF to choose exactly which pages go into the merge. Select All / Deselect All included.
- **Drag to Reorder** — Rearrange files before merging by dragging.
- **Unlimited Files** — No artificial cap on how many PDFs you can merge.
- **Custom Output Name** — Name your merged file before downloading.
- **Zero Dependencies to Install** — Pure HTML, CSS, and JavaScript. Open in any browser.

## Getting Started

### Option 1 — Just open the file
```bash
# Clone the repo
git clone https://github.com/your-username/mergo.git
cd mergo

# Open directly in browser
open index.html          # macOS
start index.html         # Windows
xdg-open index.html      # Linux
```

### Option 2 — VS Code Live Server (recommended for development)
1. Open the project folder in VS Code
2. Install the **Live Server** extension (Ritwick Dey)
3. Right-click `index.html` → **Open with Live Server**
4. Browser opens at `http://127.0.0.1:5500`

> **Note:** The app works perfectly as a static file without any server. Live Server just gives you hot-reload during development.

## Project Structure

```
mergo/
├── index.html        ← Main page (all sections + modal)
├── css/
│   └── style.css     ← All styles (Monster Energy dark theme)
├── js/
│   └── app.js        ← All logic (file handling, page selection, merge)
├── assets/           ← Place screenshots or icons here
└── README.md
```

## How to Deploy on GitHub Pages

1. Push the repo to GitHub
2. Go to **Settings → Pages**
3. Set Source to `main` branch, `/ (root)`
4. Your site will be live at `https://your-username.github.io/mergo`

## Tech Stack

| Layer | Technology |
|-------|-----------|
| PDF Processing | [pdf-lib](https://github.com/Hopding/pdf-lib) v1.17.1 via CDN |
| Fonts | Bebas Neue, Share Tech Mono, Barlow (Google Fonts) |
| Language | Vanilla HTML / CSS / JavaScript |
| Build | None — zero build step required |

## Privacy

All PDF processing happens in your browser using pdf-lib. No files are uploaded to any server. The only network requests made are:
- Loading `pdf-lib` from cdnjs.cloudflare.com (CDN)
- Loading fonts from Google Fonts

To use fully offline: download `pdf-lib.min.js` locally and update the script tag in `index.html`.

## License

MIT — do whatever you want with it.
