"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { NotFoundBook } from "@/components/library/LibraryHome";
import { BookCover } from "@/components/ui/BookCover";
import { Icon } from "@/components/ui/Icon";
import { bookWordCount, chapterLabel, isReadable, publishedChapters, readableBlocks, readingMinutes } from "@/lib/content";
import { useLibrary } from "@/lib/store";
import type { Book, Chapter, MediaAsset } from "@/lib/types";
import { AudioPlayer } from "./AudioPlayer";
import { ContentRenderer } from "./ContentRenderer";
import { FreePagesView } from "./FreePagesView";
import { PagedView, type PagedHandle } from "./PagedView";
import { useNarration } from "./useNarration";

type Stage = "closed" | "opening" | "open";
/** section -1 = the front matter (title page, dedication, contents) */
interface Pos {
  section: number;
  page: number;
}

const progressKey = (id: string) => `books-world:progress:${id}`;

export function BookReader({ slug }: { slug: string }) {
  const { data, ready } = useLibrary();
  const [preview, setPreview] = useState(false);
  useEffect(() => setPreview(new URLSearchParams(window.location.search).has("preview")), []);
  const book = data.books.find((b) => b.slug === slug);

  if (!ready) return <div className="reader-loading" />;
  if (!book || (!isReadable(book) && !preview)) return <NotFoundBook />;
  return <ReaderInner key={book.id} book={book} preview={preview} />;
}

function ReaderInner({ book, preview }: { book: Book; preview: boolean }) {
  const { data, media } = useLibrary();
  const chapters = useMemo(() => publishedChapters(book, preview), [book, preview]);
  const author = data.settings.authorName;

  const [stage, setStage] = useState<Stage>("closed");
  const [pos, setPos] = useState<Pos>({ section: -1, page: 0 });
  const [spreads, setSpreads] = useState(1);
  const [layout, setLayout] = useState({ narrow: false, twoUp: true });
  const [mode, setMode] = useState<"paged" | "scroll">(book.theme === "magazine" ? "scroll" : "paged");
  const [toc, setToc] = useState(false);
  const [playerOpen, setPlayerOpen] = useState(false);
  const [follow, setFollow] = useState(true);
  const [scrollFrac, setScrollFrac] = useState(0);
  const [saved, setSaved] = useState<Pos | null>(null);
  const paged = useRef<PagedHandle>(null);
  const scrollBox = useRef<HTMLDivElement>(null);
  const autoplay = useRef(false);

  const effectiveMode = layout.narrow ? "scroll" : mode;

  // Screen size → one or two pages
  useEffect(() => {
    const update = () => setLayout({ narrow: window.innerWidth < 760, twoUp: window.innerWidth >= 1080 });
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  // Saved reading position
  useEffect(() => {
    try {
      const raw = localStorage.getItem(progressKey(book.id));
      if (raw) {
        const p = JSON.parse(raw) as Pos;
        if (p.section < chapters.length) setSaved(p);
      }
    } catch {}
    const ch = new URLSearchParams(window.location.search).get("chapter");
    if (ch) {
      setPos({ section: Math.min(Number(ch) - 1, chapters.length - 1), page: 0 });
      setStage("open");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [book.id]);

  useEffect(() => {
    if (stage === "open") localStorage.setItem(progressKey(book.id), JSON.stringify({ ...pos, page: Number.isFinite(pos.page) ? pos.page : 0 }));
  }, [pos, stage, book.id]);

  // Clamp "last page" requests once the page count is known
  const onSpreads = useCallback((n: number) => {
    setSpreads(n);
    setPos((p) => (p.page > n - 1 ? { ...p, page: n - 1 } : p));
  }, []);

  const chapter: Chapter | undefined = pos.section >= 0 ? chapters[pos.section] : undefined;

  /* ---------- Narration ---------- */
  const blocks = useMemo(() => (chapter ? [chapter.title, ...readableBlocks(chapter.content)] : []), [chapter]);
  const narration = useNarration(blocks, () => {
    if (pos.section < chapters.length - 1) {
      autoplay.current = true;
      setPos({ section: pos.section + 1, page: 0 });
    }
  });

  useEffect(() => {
    if (autoplay.current && blocks.length) {
      autoplay.current = false;
      narration.play(0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [blocks]);

  // Highlight the paragraph being read, and keep it in view
  useEffect(() => {
    document.querySelectorAll(".is-speaking").forEach((el) => el.classList.remove("is-speaking"));
    if (!playerOpen || narration.block < 0) return;
    const el = document.querySelector(`.reader-content [data-block="${narration.block}"]`);
    if (!el) return;
    el.classList.add("is-speaking");
    if (!follow || !narration.playing) return;
    if (effectiveMode === "paged" && paged.current) {
      const s = paged.current.spreadOf(el);
      setPos((p) => (p.page === s ? p : { ...p, page: s }));
    } else {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [narration.block, narration.playing, playerOpen, follow, effectiveMode]);

  /* ---------- Navigation ---------- */
  const goTo = useCallback((section: number, page = 0) => {
    setPos({ section, page });
    scrollBox.current?.scrollTo({ top: 0 });
  }, []);

  const next = useCallback(() => {
    if (effectiveMode === "paged" && pos.page < spreads - 1) setPos({ ...pos, page: pos.page + 1 });
    else if (pos.section < chapters.length - 1) goTo(pos.section + 1);
  }, [effectiveMode, pos, spreads, chapters.length, goTo]);

  const prev = useCallback(() => {
    if (effectiveMode === "paged" && pos.page > 0) setPos({ ...pos, page: pos.page - 1 });
    else if (pos.section > -1) goTo(pos.section - 1, effectiveMode === "paged" ? Number.POSITIVE_INFINITY : 0);
  }, [effectiveMode, pos, goTo]);

  useEffect(() => {
    if (stage !== "open") return;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest("input, select, textarea")) return;
      if (e.key === "ArrowRight") next();
      if (e.key === "ArrowLeft") prev();
      if (e.key === "Escape") setToc(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [stage, next, prev]);

  const openBook = (target: Pos = { section: -1, page: 0 }, listen = false) => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setStage("opening");
    setTimeout(() => {
      setPos(target);
      setStage("open");
      if (listen) startListening(target.section);
    }, reduce ? 0 : 950);
  };

  const startListening = (section = pos.section) => {
    setPlayerOpen(true);
    if (!chapters.length) return;
    if (section < 0) {
      autoplay.current = true;
      goTo(0);
    } else {
      narration.play();
    }
  };

  /* ---------- Progress ---------- */
  const sectionFrac = effectiveMode === "paged" ? (Math.min(pos.page, spreads - 1) + 1) / spreads : scrollFrac;
  const overall = Math.min(1, (pos.section + 1 + sectionFrac) / (chapters.length + 1));
  const isLastSection = pos.section === chapters.length - 1;
  const atEnd = isLastSection && (effectiveMode === "scroll" ? scrollFrac > 0.98 : pos.page >= spreads - 1);

  /* ---------- Views ---------- */
  if (stage !== "open") {
    return (
      <ClosedBook
        book={book}
        author={author}
        chapters={chapters}
        opening={stage === "opening"}
        saved={saved}
        onOpen={(p) => openBook(p)}
        onListen={() => openBook({ section: 0, page: 0 }, true)}
        preview={preview}
      />
    );
  }

  const section = (
    <article className="reader-content" key={pos.section}>
      {pos.section === -1 ? (
        <FrontMatter book={book} author={author} chapters={chapters} onChapter={(i) => goTo(i)} />
      ) : chapter ? (
        <ChapterBody chapter={chapter} index={pos.section} media={media} book={book} isLast={isLastSection} />
      ) : null}
    </article>
  );

  return (
    <div className={`reader theme-${book.theme} mode-${effectiveMode}`}>
      <header className="reader-bar">
        <Link href="/" className="btn btn-ghost btn-sm" aria-label="Back to the library">
          <Icon name="left" size={16} /> Library
        </Link>
        <div className="reader-title">
          <strong>{book.title}</strong>
          <span>{pos.section === -1 ? "Opening pages" : `${chapterLabel(pos.section)} · ${chapter?.title}`}</span>
        </div>
        <div className="reader-actions">
          {!layout.narrow && (
            <div className="seg" role="group" aria-label="Reading layout">
              <button aria-pressed={mode === "paged"} onClick={() => setMode("paged")}>Pages</button>
              <button aria-pressed={mode === "scroll"} onClick={() => setMode("scroll")}>Scroll</button>
            </div>
          )}
          <button className="btn btn-sm" onClick={() => (playerOpen ? setPlayerOpen(false) : startListening())} aria-pressed={playerOpen}>
            <Icon name="headphones" size={16} /> <span className="hide-sm">Listen</span>
          </button>
          <button className="btn btn-sm" onClick={() => setToc(true)} aria-label="Contents">
            <Icon name="list" size={16} /> <span className="hide-sm">Contents</span>
          </button>
        </div>
      </header>
      {preview && (
        <div className="preview-banner">
          Preview: drafts are visible only to you.{" "}
          {process.env.NEXT_PUBLIC_STATIC_SITE !== "1" && <Link href={`/studio/books/${book.id}${pos.section >= 0 ? `?chapter=${pos.section + 1}` : "?panel=details"}`}>Back to editing</Link>}
        </div>
      )}

      <main className="reader-stage">
        {effectiveMode === "paged" ? (
          <div className="book-spread">
            <button className="page-turn prev" onClick={prev} disabled={pos.section === -1 && pos.page === 0} aria-label="Previous page">
              <Icon name="left" size={22} />
            </button>
            <PagedView
              ref={paged}
              spread={Math.min(pos.page, spreads - 1)}
              section={pos.section}
              twoUp={layout.twoUp}
              onSpreads={onSpreads}
              contentKey={`${pos.section}-${book.updatedAt}-${layout.twoUp}`}
              header={{ left: book.title, right: chapter?.title ?? author }}
            >
              {section}
            </PagedView>
            <button className="page-turn next" onClick={next} disabled={atEnd} aria-label="Next page">
              <Icon name="right" size={22} />
            </button>
          </div>
        ) : (
          <div
            className="scroll-box"
            ref={scrollBox}
            onScroll={(e) => {
              const el = e.currentTarget;
              setScrollFrac(el.scrollHeight <= el.clientHeight ? 1 : el.scrollTop / (el.scrollHeight - el.clientHeight));
            }}
          >
            <div className="scroll-paper">
              {section}
              <div className="scroll-nav">
                {pos.section > -1 && (
                  <button className="btn" onClick={() => goTo(pos.section - 1)}>
                    <Icon name="left" size={16} /> {pos.section === 0 ? "Opening pages" : chapterLabel(pos.section - 1)}
                  </button>
                )}
                {pos.section < chapters.length - 1 && (
                  <button className="btn btn-primary" onClick={() => goTo(pos.section + 1)}>
                    {chapterLabel(pos.section + 1)}: {chapters[pos.section + 1].title} <Icon name="right" size={16} />
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </main>

      <footer className="reader-foot">
        <button className="btn btn-ghost btn-sm" onClick={() => goTo(pos.section - 1)} disabled={pos.section === -1}>
          <Icon name="left" size={14} /> <span className="hide-sm">Previous chapter</span>
        </button>
        <div className="reader-progress">
          <div className="progress-track" aria-hidden>
            <div className="progress-fill" style={{ width: `${overall * 100}%` }} />
            {chapters.map((c, i) => (
              <span key={c.id} className="progress-tick" style={{ left: `${((i + 1) / (chapters.length + 1)) * 100}%` }} />
            ))}
          </div>
          <span className="progress-label">
            {Math.round(overall * 100)}% read
            {effectiveMode === "paged" && ` · ${pos.section === -1 ? "opening pages" : chapterLabel(pos.section).toLowerCase()}, spread ${Math.min(pos.page, spreads - 1) + 1} of ${spreads}`}
          </span>
        </div>
        <button className="btn btn-ghost btn-sm" onClick={() => goTo(pos.section + 1)} disabled={isLastSection}>
          <span className="hide-sm">Next chapter</span> <Icon name="right" size={14} />
        </button>
      </footer>

      {toc && (
        <div className="drawer-backdrop" onClick={() => setToc(false)}>
          <aside className="drawer" onClick={(e) => e.stopPropagation()} aria-label="Contents">
            <div className="drawer-head">
              <BookCover book={book} className="drawer-cover" showAuthor={false} />
              <div>
                <h2>{book.title}</h2>
                <p>{author}</p>
              </div>
              <button className="btn btn-ghost btn-icon btn-sm" onClick={() => setToc(false)} aria-label="Close contents">
                <Icon name="close" size={16} />
              </button>
            </div>
            <ol className="toc">
              <li>
                <button aria-current={pos.section === -1} onClick={() => { goTo(-1); setToc(false); }}>
                  <span className="toc-num">—</span> Opening pages
                </button>
              </li>
              {chapters.map((c, i) => (
                <li key={c.id}>
                  <button aria-current={pos.section === i} onClick={() => { goTo(i); setToc(false); }}>
                    <span className="toc-num">{i + 1}</span>
                    <span>
                      {c.title}
                      {c.status === "draft" && <span className="pill pill-draft">Draft</span>}
                    </span>
                    <span className="toc-min">{readingMinutes(readableBlocks(c.content).join(" ").split(/\s+/).length)} min</span>
                  </button>
                </li>
              ))}
            </ol>
            {book.series === "ongoing" && <p className="toc-note">This book is still being written. New chapters appear here as they are published.</p>}
          </aside>
        </div>
      )}

      {playerOpen && (
        <AudioPlayer
          book={book}
          chapters={chapters}
          section={pos.section}
          narration={narration}
          follow={follow}
          onFollow={setFollow}
          onChapter={(i) => {
            autoplay.current = narration.playing;
            narration.pause();
            goTo(i);
          }}
          onClose={() => {
            narration.pause();
            setPlayerOpen(false);
          }}
        />
      )}
    </div>
  );
}

/* ---------- The closed book: cover, then the opening animation ---------- */

function ClosedBook({
  book, author, chapters, opening, saved, onOpen, onListen, preview,
}: {
  book: Book; author: string; chapters: Chapter[]; opening: boolean; saved: Pos | null;
  onOpen: (p?: Pos) => void; onListen: () => void; preview: boolean;
}) {
  const { data } = useLibrary();
  const shelf = data.shelves.find((s) => s.id === book.shelfId);
  const mins = readingMinutes(bookWordCount(book));
  return (
    <div className={`closed-scene ${opening ? "is-opening" : ""}`}>
      <Link href="/" className="btn btn-ghost btn-sm closed-back">
        <Icon name="left" size={16} /> Back to the library
      </Link>
      <div className="closed-book" aria-hidden={opening}>
        <div className="book3d">
          <div className="book3d-pages">
            <div className="book3d-titlepage">
              <span>{book.title}</span>
            </div>
          </div>
          <button className="book3d-cover" onClick={() => onOpen()} aria-label={`Open ${book.title}`}>
            <BookCover book={book} />
          </button>
        </div>
      </div>
      <div className="closed-info">
        {preview && <span className="pill pill-draft">Preview</span>}
        <p className="eyebrow">{shelf?.name}</p>
        <h1>{book.title}</h1>
        {book.subtitle && <p className="closed-sub">{book.subtitle}</p>}
        <p className="closed-author">by {author}</p>
        <p className="closed-desc">{book.description}</p>
        <p className="closed-meta">
          {chapters.length} {chapters.length === 1 ? "chapter" : "chapters"} · about {mins} min
          {book.series === "ongoing" && <span className="pill pill-draft">Ongoing series</span>}
        </p>
        <div className="closed-actions">
          <button className="btn btn-primary" onClick={() => onOpen()}>
            <Icon name="book" size={16} /> Open the book
          </button>
          {saved && saved.section >= 0 && (
            <button className="btn" onClick={() => onOpen(saved)}>
              Continue · {chapterLabel(saved.section)}
            </button>
          )}
          <button className="btn" onClick={onListen} disabled={!chapters.length}>
            <Icon name="headphones" size={16} /> Listen to this book
          </button>
        </div>
      </div>
    </div>
  );
}

/* ---------- Front matter ---------- */

function FrontMatter({ book, author, chapters, onChapter }: { book: Book; author: string; chapters: Chapter[]; onChapter: (i: number) => void }) {
  return (
    <>
      <section className="fm-page fm-title">
        <div className="ornament">✦</div>
        <h1>{book.title}</h1>
        {book.subtitle && <p className="fm-sub">{book.subtitle}</p>}
        <p className="fm-author">{author}</p>
        <p className="fm-imprint">Books World · a personal library</p>
      </section>
      {book.dedication && (
        <section className="fm-page fm-dedication">
          <p>{book.dedication}</p>
        </section>
      )}
      {(book.introduction || book.authorNote) && (
        <section className="fm-page fm-intro">
          {book.introduction && (
            <>
              <h2>Before you begin</h2>
              <p>{book.introduction}</p>
            </>
          )}
          {book.authorNote && (
            <>
              <h3>A note from the author</h3>
              <p className="fm-note">{book.authorNote}</p>
            </>
          )}
        </section>
      )}
      <section className="fm-page fm-contents">
        <h2>Contents</h2>
        <ol>
          {chapters.map((c, i) => (
            <li key={c.id}>
              <button onClick={() => onChapter(i)}>
                <span className="fm-num">{i + 1}</span>
                <span className="fm-ch">{c.title}</span>
              </button>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}

/* ---------- A chapter ---------- */

function ChapterBody({ chapter, index, media, book, isLast }: { chapter: Chapter; index: number; media: MediaAsset[]; book: Book; isLast: boolean }) {
  if (chapter.layout === "free") {
    // Free pages are full designed pages, so the title is announced but not printed above them.
    return (
      <>
        <h1 className="sr-only" data-block={0}>{chapterLabel(index)}: {chapter.title}</h1>
        <FreePagesView pages={chapter.pages ?? []} media={media} blockOffset={1} />
      </>
    );
  }
  return (
    <>
      <header className="chapter-head">
        <p className="chapter-num">{chapterLabel(index)}</p>
        <h1 data-block={0}>{chapter.title}</h1>
        <div className="ornament">❧</div>
      </header>
      <div className="chapter-text">
        <ContentRenderer content={chapter.content} media={media} blockOffset={1} />
      </div>
      {isLast && (
        <div className="chapter-end">
          <div className="ornament">✦ ✦ ✦</div>
          <p>{book.series === "ongoing" ? "To be continued…" : "The End"}</p>
        </div>
      )}
    </>
  );
}
