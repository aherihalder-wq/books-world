# The Library: Architecture Plan

*A personal digital book library: a public library for readers and a private studio for the author.*

This document is the plan to build from. It sets out **what we build, with which tools, how the data is shaped and in what order**. Your Figma designs will be the visual source of truth once Figma is connected. Nothing here locks in the look, only the structure underneath it.

Short "**In plain words**" notes explain the concepts that may be new to you.

---

## 0. The big picture in one diagram

```
                         ┌──────────────────────────────────────────┐
   Visitors ───────────▶ │  PUBLIC LIBRARY  (yourdomain.com)        │
                         │  /               bookshelf home          │
                         │  /shelf/[slug]   one shelf               │
                         │  /book/[slug]    open book → reader      │
                         │  /about          about the author        │
                         └───────────────┬──────────────────────────┘
                                         │ reads only PUBLISHED data
                                         ▼
   ┌──────────────────────────────────────────────────────────────────┐
   │  ONE NEXT.JS APP  (hosted on Vercel)                             │
   │   • server pages + API routes                                    │
   │   • /studio/* is protected: only you can enter                   │
   └───────┬──────────────┬───────────────┬──────────────┬────────────┘
           ▼              ▼               ▼              ▼
     ┌──────────┐   ┌───────────┐   ┌───────────┐   ┌──────────────┐
     │ Postgres │   │  Storage  │   │   Auth    │   │ Background   │
     │ database │   │ (images,  │   │ (your     │   │ jobs (audio  │
     │          │   │ audio,    │   │  login)   │   │ generation)  │
     └──────────┘   │ video)    │   └───────────┘   └──────┬───────┘
        ▲  Supabase └───────────┘   Supabase              │
        │                                                  ▼
   ┌────┴─────────────────────┐              ┌──────────────────────────┐
   │ PRIVATE STUDIO (/studio) │─────────────▶│ AI services              │
   │ create books, write,     │              │ • Speech-to-text         │
   │ media library, publish   │              │ • Grammar (Claude)       │
   └──────────────────────────┘              │ • Text-to-speech         │
                                             └──────────────────────────┘
```

**In plain words:** it's **one website with two doors**. The front door (the library) is open to everyone and can only see published books. The back door (the studio) is locked and only you have the key. Both doors lead into the same house: one app and one database.

---

## 1. Product architecture

### 1.1 The two experiences

| | Public Library | Private Studio |
|---|---|---|
| Who | Anyone | Only you (single author) |
| URL | `/`, `/shelf/*`, `/book/*`, `/about` | `/studio/*` |
| Can see | Published + public books only | Everything, including drafts |
| Main jobs | Browse shelves, search, read, listen, share | Create books, write, upload art, arrange, preview, publish |
| Rendering | Server-rendered, cached, fast, good for sharing/SEO | Client-heavy interactive app |

### 1.2 Core concepts (the "nouns")

- **Shelf**: a library section (Personal Stories, Travel Diaries…). You can create, rename and reorder shelves at any time.
- **Book**: has a cover, a spine, a visual personality (theme), status (draft/published) and visibility (public/private/unlisted).
- **Chapter**: belongs to a book and is ordered. Holds the actual content (text, images, video, free-layout spreads).
- **Front matter**: special pages that aren't numbered chapters: dedication, introduction, author's note.
- **Media asset**: an illustration, photo, GIF, SVG, video or audio file in your media library, reusable across books.
- **Audio track**: narration for a chapter, either AI-generated or recorded by you.

### 1.3 Key screens

**Public**
1. **Library home**: stacked shelves, one per section. Each shelf scrolls horizontally. Books stand as spines; hover pulls a book forward and shows a title + one-line description card. Search sits at the top. A small "About the author" corner and credits are in the footer.
2. **Shelf page**: one section shown larger, with filters (complete / ongoing).
3. **Book page**: a book-opening transition goes to the **cover**, then **title page**, **dedication/intro**, **table of contents** and **chapters**. The reader has page-like layouts, page numbers, progress, previous/next chapter, and a "Listen to this book" button.
4. **About**: you as designer, illustrator and storyteller, with links to Instagram, YouTube, LinkedIn and your portfolio.

**Studio**
1. **Dashboard**: your books (drafts / published), a large **"Create a new book"** button, recent edits.
2. **Book settings**: title, subtitle, category/shelf, description, cover, spine design, theme, visibility, author note.
3. **Chapter editor**: writing surface, media insert, mic button, grammar assistant, autosave indicator.
4. **Chapter organiser**: drag to reorder chapters and front matter.
5. **Media library**: folders, search, upload, preview, "insert into chapter".
6. **Preview**: see the book exactly as readers will, before publishing.
7. **Shelves manager**: add, rename and reorder shelves.

---

## 2. Recommended tech stack

These choices favour **one language (TypeScript) everywhere**, **few services to manage** and **good docs for learners**.

| Layer | Choice | Why |
|---|---|---|
| Framework | **Next.js (App Router) + React + TypeScript** | One project for both public site and studio. Server-rendering makes shared book links show proper previews. Huge community. |
| Styling | **Tailwind CSS + CSS variables (design tokens)** | Tokens (colours, fonts, spacing) map 1:1 to Figma variables later. Each book theme is just a different set of variables. |
| Animation | **Motion (Framer Motion)** + CSS 3D transforms | Smooth hover/tilt/pull-forward, shared-element "book opens" transition. Respects reduced-motion settings. |
| Database | **Postgres via Supabase** | Real relational database, built-in full-text search, row-level security (see §6). |
| Auth | **Supabase Auth** | Magic-link email login; public sign-ups switched off so only you exist. |
| File storage | **Supabase Storage** (+ image transformations) | Images, GIFs, SVGs, audio. Lives next to the database with the same security rules. |
| Video | **Mux** (or Cloudflare Stream) for uploaded video; YouTube/Vimeo embeds also supported | Video needs special streaming/compression. Don't store raw video yourself. |
| Rich-text editor | **Tiptap** (built on ProseMirror) | Fully customisable: we add our own blocks (illustration, spread, annotation, video). Stores content as structured JSON, not messy HTML. |
| Free-layout canvas | Custom "Spread" block (our own React component) inside Tiptap | Gives you illustrator-level control: place images/text anywhere on a page. |
| Drag & drop | **dnd-kit** | Reordering chapters, arranging items on spreads. |
| Background jobs | **Inngest** or **Trigger.dev** | Long tasks (generating audio for a whole chapter) run in the background without timing out. |
| Speech-to-text | Browser Web Speech API (phase 1) → hosted transcription API (phase 2) | See §7. |
| Grammar assistant | **Claude API** (`claude-opus-5-5`) | See §7. |
| Text-to-speech | A natural-voice TTS provider (e.g. ElevenLabs, OpenAI, Google), chosen by listening tests | See §8. |
| Hosting | **Vercel** | Push to GitHub, site updates automatically. Free custom-domain support. |
| Code home | **GitHub** | Version history and backups for your code. |

**In plain words:**
- *Next.js* is the engine for the whole website.
- *Supabase* is a hosted package of "database + login + file storage", so you don't run servers yourself.
- *Vercel* puts the website on the internet.
- *Tiptap* is a toolkit for building your own editor, like building a custom Google Docs.

**Alternatives considered:** Sanity/Contentful CMS (rigid for your free-layout needs and the studio wouldn't feel like yours); Firebase (weaker for relational data like shelves→books→chapters); a WYSIWYG page-builder (no control over the reading experience). The stack above keeps the studio fully custom.

### Suggested project structure

```
library/
├─ app/
│  ├─ (public)/
│  │  ├─ page.tsx                 ← bookshelf home
│  │  ├─ shelf/[slug]/page.tsx
│  │  ├─ book/[slug]/page.tsx     ← cover + front matter
│  │  ├─ book/[slug]/[chapter]/page.tsx
│  │  └─ about/page.tsx
│  ├─ studio/                      ← protected
│  │  ├─ page.tsx                 ← dashboard
│  │  ├─ books/[id]/…             ← settings, chapters, editor, preview
│  │  ├─ media/…
│  │  └─ shelves/…
│  ├─ api/                         ← server endpoints (grammar, transcribe, tts, media)
│  └─ media/[id]/route.ts          ← secure media gateway (see §5)
├─ components/
│  ├─ library/   (Shelf, BookSpine, BookHoverCard, SearchBar)
│  ├─ reader/    (BookCover, PageLayout, ChapterNav, ProgressBar, AudioPlayer)
│  ├─ editor/    (Editor, blocks/*, MicButton, GrammarPanel, MediaPicker)
│  └─ ui/        (buttons, inputs: the design-system primitives)
├─ lib/          (supabase clients, content renderer, search, audio helpers)
├─ themes/       (novel.css, picture-book.css, diary.css, magazine.css)
├─ supabase/migrations/   ← database schema as versioned SQL files
└─ styles/tokens.css      ← design tokens (from Figma later)
```

---

## 3. Database structure

Postgres tables (Supabase). `uuid` = unique ID; `jsonb` = structured JSON stored in a column.

```sql
-- Library sections
shelves (
  id uuid pk,
  name text,                 -- "Travel Diaries"
  slug text unique,          -- "travel-diaries"
  description text,
  sort_order int,
  shelf_style jsonb,         -- optional: wood tone, label style, decoration
  created_at, updated_at
)

-- Books
books (
  id uuid pk,
  shelf_id uuid fk → shelves,
  title text, subtitle text, slug text unique,
  description text,          -- short blurb for hover card + sharing
  author_note text,
  dedication jsonb,          -- rich content (same format as chapters)
  introduction jsonb,

  status text check (status in ('draft','published')),
  visibility text check (visibility in ('public','unlisted','private')),
  series_status text check (series_status in ('complete','ongoing')),
  published_at timestamptz,

  -- looks on the shelf
  cover_asset_id uuid fk → media_assets,
  spine jsonb,               -- { color, texture:'cloth'|'paper'|'leather',
                             --   titleStyle:'embossed'|'foil'|'printed',
                             --   height:0.85-1.0, thickness:auto|px, ornament }
  -- looks when opened
  theme text,                -- 'novel' | 'picture-book' | 'diary' | 'magazine' | custom
  theme_overrides jsonb,     -- { paperColor, bodyFont, accent, … }

  tags text[],
  search_vector tsvector,    -- auto-updated, for search
  sort_order int,            -- position on its shelf
  created_at, updated_at
)

-- Chapters
chapters (
  id uuid pk,
  book_id uuid fk → books on delete cascade,
  kind text check (kind in ('chapter','interlude','epilogue','appendix')),
  title text, slug text,
  position int,              -- order within book (drag-to-reorder updates this)
  content jsonb,             -- the Tiptap document (see §4)
  plain_text text,           -- derived from content, used for search + TTS
  word_count int,
  status text check (status in ('draft','published')),
  published_at timestamptz,
  updated_at
)

-- Autosave history (lets you undo/restore)
chapter_revisions (
  id uuid pk, chapter_id uuid fk, content jsonb, created_at
)  -- keep the last ~50 per chapter

-- Media library
media_folders (
  id uuid pk, name text, parent_id uuid fk → media_folders null, created_at
)
media_assets (
  id uuid pk,
  folder_id uuid fk → media_folders null,
  kind text check (kind in ('image','gif','svg','video','audio')),
  storage_path text,         -- where the file lives in Storage
  mux_playback_id text,      -- for videos
  filename text, mime_type text, bytes bigint,
  width int, height int, duration_seconds numeric,
  alt_text text, default_caption text,
  tags text[],
  dominant_color text,       -- for nice loading placeholders
  blurhash text,
  created_at
)

-- Which assets are used where (kept in sync on every save).
-- Lets the public site check that an image belongs to a published chapter.
chapter_media (
  chapter_id uuid fk, asset_id uuid fk, primary key (chapter_id, asset_id)
)

-- Audio
chapter_audio (
  id uuid pk,
  chapter_id uuid fk,
  source text check (source in ('tts','narration')),
  voice_id text,             -- for TTS
  storage_path text,
  duration_seconds numeric,
  text_hash text,            -- hash of the text it was made from: detects "audio out of date"
  timings jsonb,             -- [{blockId, start, end}] → highlight paragraph while listening
  status text check (status in ('pending','processing','ready','failed')),
  is_active boolean,         -- which version readers hear (narration beats TTS)
  created_at
)

-- Site-wide settings (about page, social links, credits)
site_settings (
  id int pk default 1,
  author_name text, author_bio jsonb, author_photo_asset_id uuid,
  links jsonb,               -- { instagram, youtube, linkedin, portfolio }
  credit_line text,          -- "Conceptualised, designed and built by …"
  default_voice_id text
)
```

**Search**: a Postgres full-text index on `books.search_vector` (title, subtitle, description, tags, shelf name), plus an optional chapter-text index. Postgres does this natively, so no extra search service is needed until the library is very large.

**In plain words:** each table is a spreadsheet tab. `fk` ("foreign key") is a link from one row to another, e.g. every chapter points to its book. Keeping the order as a `position` number is what lets you drag chapters around.

---

## 4. Book and chapter content structure

### 4.1 Content is structured JSON, not HTML

Each chapter's `content` is a **Tiptap document**: a tree of typed blocks. Example:

```json
{
  "type": "doc",
  "content": [
    { "type": "heading", "attrs": { "level": 2 }, "content": [{ "type": "text", "text": "The Morning Train" }] },
    { "type": "paragraph", "attrs": { "id": "p1", "dropCap": true },
      "content": [{ "type": "text", "text": "The station smelled of rain…" }] },

    { "type": "figure", "attrs": {
        "id": "f1", "assetId": "…uuid…",
        "layout": "float-right",          // inline | wide | full-bleed | float-left | float-right
        "width": 40,                      // % of text column
        "caption": "Platform 3, sketched on the way home",
        "frame": "none" } },              // none | polaroid | tape | border

    { "type": "spread", "attrs": {        // ← the free-layout canvas
        "id": "s1", "aspectRatio": "16:10", "background": "#F5EFE3",
        "items": [
          { "kind": "image", "assetId": "…", "x": 4,  "y": 6,  "w": 48, "h": 80, "rotate": -2, "z": 1 },
          { "kind": "text",  "doc": { … },   "x": 56, "y": 12, "w": 38, "h": 40, "z": 2 },
          { "kind": "image", "assetId": "…", "x": 60, "y": 58, "w": 30, "h": 34, "z": 3 }
        ],
        "mobileLayout": "stack" } },      // how it collapses on phones

    { "type": "video", "attrs": { "provider": "mux", "playbackId": "…", "caption": "…" } },
    { "type": "embed", "attrs": { "provider": "youtube", "url": "…" } },
    { "type": "pullQuote", "content": [ … ] },
    { "type": "pageBreak" },
    { "type": "paragraph", "content": [
        { "type": "text", "text": "the old lighthouse",
          "marks": [{ "type": "annotation", "attrs": { "note": "It was painted red in 1952." } }] } ] }
  ]
}
```

### 4.2 Custom blocks we'll build

| Block | Purpose |
|---|---|
| `paragraph`, `heading`, lists, `blockquote` | Normal writing (bold, italic, underline, alignment, colours from your palette) |
| `figure` | Illustration/photo/GIF/SVG with resize, layout and caption |
| `gallery` | Several images in a row or grid |
| **`spread`** | **Free-layout page**: place images and text boxes anywhere, rotate, layer. Positions saved as **percentages** so it scales on any screen. |
| `video` / `embed` | Uploaded video (Mux) or YouTube/Vimeo |
| `annotation` (mark) | Margin note or footnote shown on hover/tap |
| `pullQuote`, `dropCap`, `divider` (ornamental) | Literary details |
| `pageBreak` | Forces a new page in paged layouts |

**Why this matters:** because content is structured, the **same chapter can be drawn differently by each book theme**, the text can be pulled out cleanly for **search and narration**, and you never lose formatting.

### 4.3 Book personalities (themes)

Each book picks a `theme`. A theme is a **renderer config + CSS variable set**:

| Theme | Feel | Layout behaviour |
|---|---|---|
| `novel` | Traditional literary novel | Narrow column, justified serif, paged (two-page spread on desktop), small caps chapter openings |
| `picture-book` | Illustrated picture book | Big spreads dominate, short text on image, landscape pages |
| `diary` | Personal journal | Off-white lined/dotted paper, handwritten-style headings, taped photos, dates in margin |
| `magazine` | Editorial | Multi-column, large pull-quotes, full-bleed photos, scroll layout |

`theme_overrides` lets one book tweak paper colour, fonts or accent without a new theme. New themes can be added later as new files in `/themes`.

### 4.4 Paged vs. scrolling reading

- **Desktop/tablet**: paged view (one or two pages) using CSS multi-column layout, with page numbers, arrow-key/swipe turning and a gentle page transition.
- **Phone**: vertical scroll with "page" dividers by default (paging on small screens hurts readability), plus a toggle.
- **Reading progress**: saved in the reader's browser (`localStorage`), so returning readers resume where they left off. No account is needed.

---

## 5. Media storage architecture

```
You upload ─▶ Studio ─▶ /api/media/upload ─▶ Supabase Storage (PRIVATE bucket)
                                         ├─▶ media_assets row (size, dimensions, colour, blurhash)
                                         └─▶ videos → Mux (transcoded for streaming)

Reader views ─▶ <img src="/media/{assetId}?w=1200">
                    │
                    ▼  secure media gateway (our route)
            Is this asset used in a PUBLISHED, PUBLIC chapter/cover?
               ├─ yes → serve resized image, cached on the CDN for a long time
               └─ no  → 404 (unless you're logged in as the author)
```

- **One private bucket** for originals. Nothing is directly public. The gateway decides, which is what guarantees **drafts' images never leak**.
- **Image sizes**: originals are kept; the gateway asks Storage for resized versions (e.g. 400/800/1600/2400 px wide) and modern formats (WebP/AVIF), so pages load fast.
- **SVG**: sanitised on upload (removes scripts) for safety.
- **GIF**: served as is; very large GIFs can optionally be converted to looping video for performance.
- **Video**: uploaded straight to Mux; we store only the playback ID. YouTube/Vimeo links are also supported as embeds.
- **Audio** (narration, TTS output): same private bucket, served through the gateway with range support so seeking works.
- **Folders** are rows in `media_folders`, not real storage folders, so renaming or moving is instant.
- **Search media** by filename, tags, alt text and folder.

**In plain words:** your art sits in a locked cupboard. The website has a "librarian" (the gateway) who hands out a picture only if it belongs to a book that's on the public shelf.

---

## 6. Authentication and publishing system

### 6.1 Logging in (only you)

- Supabase Auth with a **magic link** (an email login link, no password to leak). You can add a passkey later.
- **Public sign-ups disabled.** Your user ID is stored as the single `owner`.
- `/studio/*` is guarded by **middleware**: anyone who isn't you is redirected to the login page.

### 6.2 Row-Level Security (RLS): the real lock

Even if someone found a bug in the website, the **database itself** refuses to give out drafts:

```sql
-- Anyone may read a book only if it's published and not private
create policy "public reads published books" on books for select
  using (status = 'published' and visibility in ('public','unlisted'));

-- Chapters: published chapter inside a published, non-private book
create policy "public reads published chapters" on chapters for select
  using (status = 'published' and exists (
    select 1 from books b where b.id = book_id
      and b.status = 'published' and b.visibility in ('public','unlisted')));

-- The owner can do everything
create policy "owner full access" on books for all using (auth.uid() = '<your-user-id>');
-- …same pattern for every table
```

### 6.3 Publishing lifecycle

```
 Draft ──(Preview)──▶ Draft ──(Publish)──▶ Published ──(Unpublish)──▶ Draft
                                  │
                                  ├─ sets published_at
                                  ├─ refreshes chapter_media links
                                  ├─ queues audio generation (if listening is on)
                                  └─ refreshes cached public pages
```

- **Visibility**: `public` (on the shelf), `unlisted` (readable via link only, not on shelves; good for sharing early), `private` (only you).
- **Ongoing series**: a book can be published while individual chapters stay drafts. Readers see only published chapters, and a "New chapter" ribbon appears on the spine when one is added.
- **Preview**: in the studio, renders draft content with the real reader components so you see exactly what readers will.
- **Sharing**: each book and chapter has a clean URL and an auto-generated social preview image (the cover on a paper background).

---

## 7. Speech-to-text and grammar assistant

### 7.1 Voice-to-writing (mic button)

**Phase A (free, quick to build):** the browser's built-in **Web Speech API**.
- Press mic, speak, and the words appear live at the cursor; press again to stop.
- Limitation: works well in Chrome/Edge, inconsistently in Safari/Firefox, and accuracy varies.

**Phase B (better quality, any browser):** record → upload → **hosted transcription API**.
- Browser records with `MediaRecorder` → sends audio to `/api/transcribe` → a transcription provider (e.g. OpenAI's transcription models, Deepgram or AssemblyAI) returns text → inserted at cursor.
- Better punctuation, handles accents and longer dictation. Costs a small amount per minute.

Either way: text is inserted **at the current cursor position** as normal editable text, and a subtle highlight shows what was just dictated so you can review it.

**Requirements:** microphone permission in the browser; HTTPS (Vercel provides this); for phase B, an API key kept **server-side only**.

### 7.2 Grammar assistant

Uses the **Claude API**, called only from your server (`/api/grammar`), never from the browser, so your API key stays secret.

- **Model:** `claude-opus-5-5` (best quality at keeping your voice). If cost ever matters at scale, `claude-haiku-5-5` is a much cheaper option for the simpler "Correct my English" mode; this is your call, and we can compare the two on your own writing.
- **Two modes**, each with its own instructions to the model:
  - **Correct my English**: fix grammar, spelling and punctuation only; keep sentence structure and word choice; don't "fancify".
  - **Improve my writing**: smooth flow and clarity; keep meaning, tone, personality, and any deliberate informal or poetic choices.
- **Show changes before applying:** we ask the API for **structured output** (a JSON list of suggested edits), not a rewritten blob:

```json
{ "edits": [
  { "blockId": "p1", "original": "we was walking", "suggestion": "we were walking",
    "reason": "subject–verb agreement" }
]}
```

- The studio shows these as a **diff panel** (strikethrough red → green), with **Accept / Reject / Accept all** per edit. Nothing changes until you accept.
- Works on a **selection**, the **current paragraph** or the **whole chapter**.
- Only the text is sent, not images. Grammar requests run only when you click, never automatically.

**Requirements:** Anthropic API key (server env variable), a per-request size limit, and basic rate limiting on the endpoint (only you can call it anyway, because it's behind studio auth).

---

## 8. Text-to-speech and audio architecture

### 8.1 Pre-generate, don't generate on the fly

Narration is generated **once, when you publish** (or click "Generate audio"), and saved as a file. Readers then stream a normal MP3: instant, cheap and consistent.

```
Publish chapter
   └─▶ background job:
         1. take chapter.plain_text, split by paragraph (keeps block IDs)
         2. send chunks to TTS provider with your chosen voice
         3. stitch into one MP3, record start/end time of each paragraph
         4. upload to Storage, save chapter_audio row (status: ready, timings)
   Edit chapter later → text_hash changes → studio shows "Audio out of date · Regenerate"
```

### 8.2 Choosing the voice

- Natural-sounding TTS has improved a lot. Candidates include **ElevenLabs**, **OpenAI TTS** and **Google Cloud TTS**. We'll pick by **listening tests on one of your real chapters**, not by spec sheets.
- Store `voice_id` per book, so a diary can have a different voice than a fairy tale.
- Some providers also offer **voice cloning from your own recordings**. That's possible later, but it's a personal decision (your voice, their servers), so it's opt-in only.

### 8.3 Your own narration

- In the studio, per chapter: **Upload narration** (MP3/M4A/WAV). It's normalised and set as the active track (`source = 'narration'`), so **your voice always wins over TTS**.
- Optional later: **auto-alignment** to sync your recording with paragraphs so text highlighting works too.

### 8.4 The listening experience

- **"Listen to this book"** button on the cover/title page; a **"Listen"** button on each chapter.
- A **persistent mini-player** at the bottom that stays playing while you turn pages or change chapters (it lives in the app layout, outside individual pages).
- Controls: play/pause, ±15 s, scrubber with progress, **speed 0.75× / 1× / 1.25× / 1.5× / 2×**, chapter list, and auto-advance to the next chapter.
- **Read along**: the current paragraph is softly highlighted and the page follows along (using `timings`); you can turn this off to read freely.
- **Lock-screen controls** on phones via the Media Session API (shows cover art and chapter title).
- Remembers listening position per chapter in the browser.

---

## 9. Development phases

Each phase ends with something **working and deployable**. Timing depends on your pace; the order is what matters.

| Phase | Goal | You'll have |
|---|---|---|
| **0. Foundations** | Project setup, Supabase, GitHub, Vercel deploy, design tokens. **Connect Figma** and extract tokens/components. | A live "hello" URL. Colours/fonts from Figma in code. |
| **1. The bookshelf (read-only)** | Database tables + seed data (3–4 sample books). Bookshelf home: shelves, spines, hover pull-forward, hover card, horizontal scroll, keyboard navigation. | The public library looks real, with sample books. |
| **2. The reader** | Book-opening transition, cover/title/dedication pages, chapter rendering from JSON, `novel` theme, paged + scroll modes, page numbers, progress, chapter nav. | You can open and read a book end-to-end. |
| **3. Studio core** | Login, studio dashboard, create book, book settings, chapters + reorder, Tiptap editor with basic blocks, autosave + revisions, preview, **publish/unpublish**, RLS. | You can write and publish a real book yourself. |
| **4. Media library** | Uploads (PNG/JPG/SVG/GIF), folders, search, picker, secure media gateway, `figure` + `gallery` blocks with resize/captions, video (Mux + embeds). | Illustrations and video inside chapters. |
| **5. Creative control** | **Spread** free-layout block, annotations, pull-quotes, drop caps; `picture-book`, `diary` and `magazine` themes; spine/cover designer. | Each book has its own personality. |
| **6. Listening** | TTS pipeline + background jobs, mini-player, speed, chapter-wise, read-along highlight, narration upload. | "Listen to this book" works. |
| **7. Writing assistants** | Mic dictation (Web Speech → hosted transcription), grammar panel with both modes and diff accept/reject. | Speak and polish your writing. |
| **8. Discovery & identity** | Search, shelves manager, About page, social links, credits, share previews, SEO, analytics (privacy-friendly), **custom domain**. | Ready to share with the world. |
| **9. Polish** | Animation tuning, accessibility audit, performance (image sizes, caching), mobile refinement, error states, backups. | Production quality. |

### Quality guardrails, applied throughout

- **Accessibility**: shelves navigable by keyboard; every book is a real link with a readable name; alt text prompts on upload; animations reduced when the device asks for less motion; good contrast on all palettes.
- **Performance**: books on shelves are lightweight HTML/CSS (no heavy 3D engine); images lazy-load with colour placeholders; pages cached at the edge.
- **Maintainability**: TypeScript everywhere; database changes as versioned migration files; components mirror Figma components (Code Connect later).
- **Backups**: Supabase daily backups + an "export book as JSON/ZIP" button in the studio, because this is a lifelong library.

---

## 10. Design notes to carry into Figma

These are directions, not final visuals. Your Figma file will override them.

- **Palette tokens**: `--ivory`, `--cream`, `--paper`, `--walnut`, `--espresso`, `--dusty-blue`, `--sage`. Mostly light surfaces (ivory/paper) with walnut/espresso for shelves and text; blue and sage used sparingly for focus states, links and tags.
- **Type roles**: *Display serif* (titles, spines; e.g. Cormorant, Fraunces or a licensed face you love), *Reading serif* (body; e.g. Source Serif, Literata, Newsreader), *UI sans* (controls; e.g. Inter, Söhne-style). Final choice is in Figma.
- **Spine anatomy** (worth a Figma component with variants): cloth/paper/leather texture × title style (embossed/foil/printed) × height × thickness × optional ornament/label × "ongoing" ribbon.
- **Shelf anatomy**: shelf plank, back panel, soft top light, contact shadow under books, optional small objects (bookend, plant, small frame) used sparingly.
- **Motion specs to define**: spine hover (lift and tilt, ~150–200 ms), pull-forward on select, cover open (~600–800 ms), page turn (~300 ms), and reduced-motion fallbacks.

---

## What I need from you next

1. **Connect Figma** (authorise the Figma integration) and share the file/frame links for: bookshelf home, a book spine component, the reader (one theme to start), and the studio editor.
2. **Accounts** (free tiers are fine to start): GitHub, Vercel, Supabase. You create these yourself; I'll guide setup step by step.
3. **Sample content**: 2–3 real stories with a few illustrations, so we build against your real work rather than placeholder text.
