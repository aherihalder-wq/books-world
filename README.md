# Books World

A personal digital library: a public bookshelf where readers browse, open, read and listen to your books, and a private studio where you write and publish them.

The full plan (database, storage, sign-in, AI features, phases) is in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Run it in VS Code

1. Open this folder in VS Code (**File → Open Folder… → books world**).
2. Open the terminal (**Terminal → New Terminal**) and run:

   ```
   npm install
   npm run dev
   ```

3. Open **http://localhost:3000** in your browser.

| Page | Address |
|---|---|
| Public library (bookshelf) | http://localhost:3000 |
| A book | http://localhost:3000/book/sample-book-1 |
| Creator studio | http://localhost:3000/studio |
| Media library | http://localhost:3000/studio/media |
| Shelves & profile | http://localhost:3000/studio/settings |

> **Why `scripts/next.mjs`?** On this computer, a Windows security setting (Application Control) blocks Next.js's
> native compiler file. The script tells Next.js to use its WebAssembly compiler instead, which works the same way,
> just a little slower to start. You don't need to do anything; `npm run dev` already uses it.

## Your private studio

The public library has no edit buttons. To write, go to **http://localhost:3000/studio** and enter your studio password.

- The password lives in the file `.env.local` (line `STUDIO_PASSWORD=`). Change it to anything you like, then stop and restart `npm run dev`.
- `.env.local` is never shared or committed. `.env.example` shows the format.
- **Lock studio** (bottom of the studio sidebar) signs you out.

## Free pages

In any chapter, switch **Flowing text → Free pages** to design each page yourself: add text boxes and pictures, drag them anywhere with the round handle, resize from the corner, tilt, layer, and frame pictures. Double-click an empty spot to write there, or drop pictures straight onto a page.

## Where things are

```
app/                    pages (each folder = a URL)
  page.tsx              the bookshelf homepage
  book/[slug]/          the reading experience
  studio/               the creator studio (dashboard, book editor, media, settings)
components/
  library/              bookshelf, spines, decorations, header/footer
  reader/               book opening, pages, themes, audio player
  studio/               dashboard, book workspace, media library, pickers
  editor/               the writing editor, image/video blocks, voice typing
  ui/                   cover, icons
lib/
  types.ts              what a Book, Chapter, Shelf and MediaAsset look like
  store.tsx             saving & loading data (browser storage for now)
  seed.ts               the placeholder "Sample Book" entries
  art.ts                built-in placeholder illustrations
  content.ts            helpers for chapter content
styles/                 design tokens and styles per area
docs/ARCHITECTURE.md    the full product & technical plan
```

## Good to know

- **Your work is saved in this browser** (localStorage) for now. It is not online yet, and clearing the browser's
  data deletes it. Cloud saving, real sign-in for the studio and a public URL come in Phase 3 (Supabase + Vercel).
- **The studio is not password-protected yet.** That is fine while it only runs on your computer. It must get a real
  login before the site goes online.
- **Sample books** are placeholders. Remove them in **Studio → Shelves & profile → Remove sample books**.
- **Listening** uses your browser's built-in voices. Microsoft Edge's "Natural" voices sound best.
  Natural AI narration and uploading your own recorded narration are planned (architecture doc §8).
- **Voice typing** (Dictate button) works in Chrome and Edge. Say "new paragraph", "comma" or "full stop".
- **Images** (PNG, JPG, SVG, GIF) are resized and stored in the browser. Large GIFs (over 2.5 MB) must wait for cloud storage.
- **Videos**: paste a YouTube, Vimeo or .mp4 link. Direct video uploads come with cloud storage.
- **Not built yet:** the grammar assistant, real sign-in, cloud storage and AI narration (see the phases in the architecture doc).
