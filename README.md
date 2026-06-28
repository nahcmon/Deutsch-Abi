# Drei Lektüren — Deutsch-Abitur

A small, fast, mobile-first static website that presents three exam summaries:

- **Corpus Delicti** — Juli Zeh
- **Woyzeck** — Georg Büchner
- **Der Trafikant** — Robert Seethaler

The three Markdown files are the single source of truth. The site reads them
in the browser, renders them, and builds a per-book table of contents. Each book
has its own accent colour (teal / oxblood / tobacco), so it's always clear which
text you're in.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | Page shell (header, book tabs, reader) |
| `styles.css` | Warm/paper theme, mobile-first, per-book accents |
| `app.js` | Loads a `.md` file, renders it, builds the TOC, handles navigation |
| `vendor/marked.min.js` | Markdown→HTML renderer (MIT, vendored — no CDN needed) |
| `*_Zusammenfassung.md` / `der-trafikant-zusammenfassung.md` | The summaries |

## Edit the content

Just edit the three `.md` files and redeploy. Keep the section headings (`##`)
consistent across all three so the table of contents stays uniform. No build
step — what you write is what ships.

## Run locally

Open it through a tiny web server (opening `index.html` directly with `file://`
won't work, because the browser blocks loading the `.md` files):

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

## Deploy to Vercel

This is a zero-config static site — pick whichever is easiest:

**A) Drag & drop (fastest):** go to https://vercel.com/new → "Deploy" →
drag this whole folder in. Done.

**B) From GitHub:** push this folder to a GitHub repo, then on Vercel click
"New Project" → import the repo → Deploy. No framework preset, no build command,
output directory = project root (the defaults work).

**C) Vercel CLI:**

```bash
npm i -g vercel
vercel        # preview deploy
vercel --prod # production deploy
```

After editing a `.md` file, redeploy (push to GitHub for B, or `vercel --prod`
for C) and the site updates.
