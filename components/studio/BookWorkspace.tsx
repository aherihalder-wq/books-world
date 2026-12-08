"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ChapterEditor, type SaveState } from "@/components/editor/ChapterEditor";
import { FreePagesEditor } from "@/components/editor/FreePages";
import { BookSpine } from "@/components/library/BookOnShelf";
import { BookCover } from "@/components/ui/BookCover";
import { Icon } from "@/components/ui/Icon";
import { ART_KINDS, ART_LABELS, artUri, PALETTES } from "@/lib/art";
import { chapterLabel, timeAgo, wordCount } from "@/lib/content";
import { flowToPages, hasVideo, pagesToFlow } from "@/lib/freePages";
import { useLibrary } from "@/lib/store";
import type { Book, Cover, PaletteId, Spine } from "@/lib/types";
import { MediaPickerModal } from "./MediaBrowser";
import { Confirm, ThemePicker, VisibilityPicker } from "./Pickers";

type Panel = { kind: "details" } | { kind: "cover" } | { kind: "front" } | { kind: "chapter"; id: string };

/** Reads the book id from the address (?id=…) and opens its workspace. */
export function BookWorkspacePage() {
  const [id, setId] = useState<string | null>(null);
  useEffect(() => {
    setId(new URLSearchParams(window.location.search).get("id") ?? "");
  }, []);
  if (id === null) return null;
  return <BookWorkspace key={id} id={id} />;
}

export function BookWorkspace({ id }: { id: string }) {
  const { data, ready, publishBook, addChapter, deleteChapter, moveChapter, updateChapter, updateBook } = useLibrary();
  const router = useRouter();
  const book = data.books.find((b) => b.id === id);
  const [panel, setPanel] = useState<Panel>(() => ({ kind: "details" }));
  const [save, setSave] = useState<SaveState>("saved");
  const [dragFrom, setDragFrom] = useState<number | null>(null);
  const [toDelete, setToDelete] = useState<string | null>(null);
  const [initialised, setInitialised] = useState(false);

  if (!ready) return null;
  if (!book) {
    return (
      <div className="reader-missing">
        <h1>Book not found</h1>
        <Link className="btn" href="/studio">Back to the studio</Link>
      </div>
    );
  }
  // Open the chapter asked for in the link (?chapter=2), or the first chapter for books that already have writing
  if (!initialised) {
    setInitialised(true);
    const q = new URLSearchParams(window.location.search);
    const n = Number(q.get("chapter"));
    if (q.get("panel") === "details") setPanel({ kind: "details" });
    else if (n >= 1 && book.chapters[n - 1]) setPanel({ kind: "chapter", id: book.chapters[n - 1].id });
    else if (book.chapters.length && book.title !== "Untitled Book") setPanel({ kind: "chapter", id: book.chapters[0].id });
  }

  const switchLayout = (to: "flow" | "free") => {
    if (!chapter || (chapter.layout ?? "flow") === to) return;
    if (to === "free") {
      if (hasVideo(chapter.content) && !window.confirm("Videos can only be shown in flowing chapters. Switch anyway? The video will be left out.")) return;
      updateChapter(book.id, chapter.id, { layout: "free", pages: chapter.pages?.length ? chapter.pages : flowToPages(chapter) });
    } else {
      if (!window.confirm("Switch back to flowing text? Your text and pictures are kept, but their exact positions are not.")) return;
      updateChapter(book.id, chapter.id, { layout: "flow", content: pagesToFlow(chapter.pages ?? []), pages: undefined });
    }
  };

  const chapter = panel.kind === "chapter" ? book.chapters.find((c) => c.id === panel.id) : undefined;
  const published = book.status === "published";
  const previewHref = `/book/${book.slug}${published && book.visibility !== "private" ? "" : "?preview=1"}`;

  return (
    <div className="ws">
      <header className="ws-bar">
        <Link href="/studio" className="btn btn-ghost btn-sm"><Icon name="left" size={15} /> Studio</Link>
        <div className="ws-title">
          <div className="ws-mini-cover"><BookCover book={book} showAuthor={false} /></div>
          <label className="ws-name" title="Click to rename your book">
            <input
              value={book.title}
              onChange={(e) => updateBook(book.id, { title: e.target.value })}
              placeholder="Book name"
              aria-label="Book name"
              size={Math.max(8, book.title.length + 1)}
            />
            <Icon name="edit" size={14} />
          </label>
          <span className={`pill pill-${book.status}`}>{published ? "Published" : "Draft"}</span>
        </div>
        <span className="ws-save" aria-live="polite">
          {save === "saving" ? "Saving…" : <><Icon name="check" size={14} /> Saved {timeAgo(book.updatedAt)}</>}
        </span>
        <a href={previewHref} target="_blank" rel="noreferrer" className="btn btn-sm"><Icon name="eye" size={15} /> Preview</a>
        <button className={`btn btn-sm ${published ? "" : "btn-primary"}`} onClick={() => publishBook(book.id, !published)}>
          {published ? "Unpublish" : <><Icon name="globe" size={15} /> Publish to shelf</>}
        </button>
      </header>

      <aside className="ws-side">
        <nav className="ws-nav">
          <button className={panel.kind === "details" ? "is-active" : ""} onClick={() => setPanel({ kind: "details" })}>
            <Icon name="edit" size={16} /> Book details
          </button>
          <button className={panel.kind === "cover" ? "is-active" : ""} onClick={() => setPanel({ kind: "cover" })}>
            <Icon name="book" size={16} /> Cover &amp; spine
          </button>
          <button className={panel.kind === "front" ? "is-active" : ""} onClick={() => setPanel({ kind: "front" })}>
            <Icon name="sparkle" size={16} /> Dedication &amp; intro
          </button>
        </nav>

        <div className="ws-chapters-head">
          <span className="label">Chapters</span>
          <span className="hint">Drag to reorder</span>
        </div>
        <ol className="ws-chapters">
          {book.chapters.map((c, i) => (
            <li
              key={c.id}
              draggable
              onDragStart={() => setDragFrom(i)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                if (dragFrom !== null && dragFrom !== i) moveChapter(book.id, dragFrom, i);
                setDragFrom(null);
              }}
              className={`${chapter?.id === c.id ? "is-active" : ""} ${dragFrom === i ? "is-dragging" : ""}`}
            >
              <span className="ws-grip" aria-hidden><Icon name="grip" size={14} /></span>
              <button className="ws-ch" onClick={() => setPanel({ kind: "chapter", id: c.id })}>
                <span className="ws-ch-num">{i + 1}</span>
                <span className="ws-ch-title">{c.title || "Untitled"}</span>
                {c.status === "draft" && <span className="ws-dot" title="Draft chapter" />}
              </button>
              <span className="ws-ch-move">
                <button onClick={() => moveChapter(book.id, i, i - 1)} disabled={i === 0} aria-label={`Move ${c.title} up`}><Icon name="up" size={12} /></button>
                <button onClick={() => moveChapter(book.id, i, i + 1)} disabled={i === book.chapters.length - 1} aria-label={`Move ${c.title} down`}><Icon name="down" size={12} /></button>
              </span>
            </li>
          ))}
        </ol>
        <button
          className="btn btn-sm ws-add"
          onClick={() => {
            const c = addChapter(book.id, `Chapter ${book.chapters.length + 1}`);
            setPanel({ kind: "chapter", id: c.id });
          }}
        >
          <Icon name="plus" size={15} /> Add chapter
        </button>
      </aside>

      <main className="ws-main">
        {panel.kind === "details" && <DetailsPanel book={book} />}
        {panel.kind === "cover" && <CoverPanel book={book} />}
        {panel.kind === "front" && <FrontPanel book={book} />}
        {chapter && (
          <div className="ws-chapter">
            <div className="ws-chapter-head">
              <span className="chapter-num">{chapterLabel(book.chapters.indexOf(chapter))}</span>
              <input
                className="ws-chapter-title"
                value={chapter.title}
                onChange={(e) => updateChapter(book.id, chapter.id, { title: e.target.value })}
                placeholder="Chapter title"
                aria-label="Chapter title"
              />
              <div className="ws-chapter-tools">
                <div className="seg" role="group" aria-label="Page layout">
                  <button aria-pressed={(chapter.layout ?? "flow") === "flow"} onClick={() => switchLayout("flow")} title="Text flows from page to page, like a novel">
                    Flowing text
                  </button>
                  <button aria-pressed={chapter.layout === "free"} onClick={() => switchLayout("free")} title="Place text and pictures anywhere on each page">
                    Free pages
                  </button>
                </div>
                <div className="seg" role="group" aria-label="Chapter status">
                  <button aria-pressed={chapter.status === "draft"} onClick={() => updateChapter(book.id, chapter.id, { status: "draft" })}>Draft</button>
                  <button aria-pressed={chapter.status === "published"} onClick={() => updateChapter(book.id, chapter.id, { status: "published" })}>Published</button>
                </div>
                <a className="btn btn-sm btn-ghost" target="_blank" rel="noreferrer" href={`/book/${book.slug}?preview=1&chapter=${book.chapters.indexOf(chapter) + 1}`}>
                  <Icon name="eye" size={14} /> Preview chapter
                </a>
                <button className="btn btn-sm btn-ghost btn-icon btn-danger" onClick={() => setToDelete(chapter.id)} aria-label="Delete chapter">
                  <Icon name="trash" size={14} />
                </button>
              </div>
            </div>
            {chapter.layout === "free" ? (
              <FreePagesEditor key={`${chapter.id}-free`} book={book} chapter={chapter} onSaveState={setSave} />
            ) : (
              <ChapterEditor key={`${chapter.id}-flow`} book={book} chapter={chapter} onSaveState={setSave} />
            )}
          </div>
        )}
      </main>

      {toDelete && (
        <Confirm
          title="Delete this chapter?"
          body={`“${book.chapters.find((c) => c.id === toDelete)?.title}” (${wordCount(book.chapters.find((c) => c.id === toDelete)!.content)} words) will be deleted. This can’t be undone.`}
          confirm="Delete chapter"
          onCancel={() => setToDelete(null)}
          onConfirm={() => {
            deleteChapter(book.id, toDelete);
            setToDelete(null);
            setPanel({ kind: "details" });
            router.refresh();
          }}
        />
      )}
    </div>
  );
}

/* ---------- Book details ---------- */

function DetailsPanel({ book }: { book: Book }) {
  const { data, updateBook, addShelf } = useLibrary();
  const set = (patch: Partial<Book>) => updateBook(book.id, patch);
  const [newShelf, setNewShelf] = useState<string | null>(null);

  return (
    <div className="ws-panel">
      <h1 className="ws-h1">Book details</h1>
      <div className="form-grid">
        <label className="field">
          <span>Title</span>
          <input className="input input-xl" value={book.title} onChange={(e) => set({ title: e.target.value })} />
        </label>
        <label className="field">
          <span>Subtitle</span>
          <input className="input" value={book.subtitle} onChange={(e) => set({ subtitle: e.target.value })} placeholder="Optional" />
        </label>
        <label className="field">
          <span>Short description: shown when readers hover over the book</span>
          <textarea className="textarea" rows={3} value={book.description} onChange={(e) => set({ description: e.target.value })} />
        </label>
        <div className="form-grid two">
          <div className="field">
            <span>Shelf (category)</span>
            {newShelf === null ? (
              <div className="row">
                <select className="select" value={book.shelfId} onChange={(e) => (e.target.value === "__new" ? setNewShelf("") : set({ shelfId: e.target.value }))}>
                  {[...data.shelves].sort((a, b) => a.order - b.order).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                  <option value="__new">+ New shelf…</option>
                </select>
              </div>
            ) : (
              <form
                className="row"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (newShelf.trim()) set({ shelfId: addShelf(newShelf.trim()).id });
                  setNewShelf(null);
                }}
              >
                <input className="input" autoFocus value={newShelf} onChange={(e) => setNewShelf(e.target.value)} placeholder="Shelf name" />
                <button className="btn btn-sm" type="submit">Add</button>
              </form>
            )}
          </div>
          <label className="field">
            <span>Keywords (comma separated, for search)</span>
            <input className="input" value={book.tags.join(", ")} onChange={(e) => set({ tags: e.target.value.split(",").map((t) => t.trim()).filter(Boolean) })} />
          </label>
        </div>
        <div className="field">
          <span>Personality: how it looks when opened</span>
          <ThemePicker value={book.theme} onChange={(theme) => set({ theme })} />
        </div>
        <div className="field">
          <span>Who can see it (once published)</span>
          <VisibilityPicker value={book.visibility} onChange={(visibility) => set({ visibility })} />
        </div>
        <div className="form-grid two">
          <div className="field">
            <span>Series</span>
            <div className="seg seg-lg" role="group">
              <button aria-pressed={book.series === "complete"} onClick={() => set({ series: "complete" })}>Complete</button>
              <button aria-pressed={book.series === "ongoing"} onClick={() => set({ series: "ongoing" })}>Ongoing (more chapters coming)</button>
            </div>
          </div>
          <div className="field">
            <span>On the shelf, show its…</span>
            <div className="seg seg-lg" role="group">
              <button aria-pressed={book.display === "spine"} onClick={() => set({ display: "spine" })}>Spine</button>
              <button aria-pressed={book.display === "face"} onClick={() => set({ display: "face" })}>Cover (face-out)</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------- Cover & spine designer ---------- */

const SPINE_COLORS = ["#6B4A33", "#4A3222", "#8C3B2E", "#A25F55", "#D9A391", "#B4763F", "#D9A441", "#E3D5B8", "#8A9A7B", "#6E7F5E", "#7D93A8", "#3E5A6E", "#2F4858", "#2C3446", "#5E4458", "#1E242A"];

function CoverPanel({ book }: { book: Book }) {
  const { data, updateBook, media } = useLibrary();
  const [picking, setPicking] = useState(false);
  const setCover = (patch: Partial<Cover>) => updateBook(book.id, { cover: { ...book.cover, ...patch } });
  const setSpine = (patch: Partial<Spine>) => updateBook(book.id, { spine: { ...book.spine, ...patch } });
  void media;

  return (
    <div className="ws-panel ws-panel--wide">
      <h1 className="ws-h1">Cover &amp; spine</h1>
      <div className="designer">
        <div className="designer-preview">
          <div className="designer-cover"><BookCover book={book} /></div>
          <div className="designer-shelf" style={{ "--shelf-h": "250px" } as React.CSSProperties}>
            <BookSpine book={book} author={data.settings.authorName} />
          </div>
        </div>

        <div className="designer-controls">
          <h2 className="panel-sub">Cover</h2>
          <div className="seg seg-lg" role="group" aria-label="Cover artwork">
            <button aria-pressed={book.cover.kind === "art"} onClick={() => setCover({ kind: "art" })}>Built-in illustration</button>
            <button aria-pressed={book.cover.kind === "image"} onClick={() => (book.cover.src ? setCover({ kind: "image" }) : setPicking(true))}>My own artwork</button>
          </div>

          {book.cover.kind === "image" ? (
            <div className="row">
              <button className="btn" onClick={() => setPicking(true)}><Icon name="image" size={15} /> Choose from media library</button>
            </div>
          ) : (
            <>
              <div className="art-grid">
                {ART_KINDS.map((k) => (
                  <button key={k} className="art-choice" aria-pressed={book.cover.art === k} onClick={() => setCover({ art: k })} title={ART_LABELS[k]}>
                    <img src={artUri(k, book.cover.palette)} alt={ART_LABELS[k]} />
                  </button>
                ))}
              </div>
              <div className="swatches" role="group" aria-label="Palette">
                {(Object.keys(PALETTES) as PaletteId[]).map((p) => (
                  <button key={p} className="palette" aria-pressed={book.cover.palette === p} onClick={() => setCover({ palette: p })} title={p}>
                    {PALETTES[p].map((c) => <span key={c} style={{ background: c }} />)}
                  </button>
                ))}
              </div>
            </>
          )}

          <div className="form-grid three">
            <label className="field">
              <span>Layout</span>
              <select className="select" value={book.cover.layout} onChange={(e) => setCover({ layout: e.target.value as Cover["layout"] })}>
                <option value="classic">Framed picture</option>
                <option value="full">Full-bleed picture</option>
                <option value="band">Colour band</option>
              </select>
            </label>
            <label className="field">
              <span>Background</span>
              <input type="color" className="color" value={book.cover.background} onChange={(e) => setCover({ background: e.target.value })} />
            </label>
            <label className="field">
              <span>Title colour</span>
              <input type="color" className="color" value={book.cover.ink} onChange={(e) => setCover({ ink: e.target.value })} />
            </label>
          </div>

          <h2 className="panel-sub">Spine</h2>
          <div className="swatches" role="group" aria-label="Spine colour">
            {SPINE_COLORS.map((c) => (
              <button key={c} className="swatch" style={{ background: c }} aria-pressed={book.spine.color.toLowerCase() === c.toLowerCase()} onClick={() => setSpine({ color: c })} aria-label={`Spine colour ${c}`} />
            ))}
            <input type="color" className="color" value={book.spine.color} onChange={(e) => setSpine({ color: e.target.value })} aria-label="Custom spine colour" />
          </div>
          <div className="form-grid three">
            <label className="field">
              <span>Material</span>
              <select className="select" value={book.spine.texture} onChange={(e) => setSpine({ texture: e.target.value as Spine["texture"] })}>
                <option value="cloth">Cloth</option>
                <option value="linen">Linen</option>
                <option value="leather">Leather</option>
                <option value="paper">Paper</option>
              </select>
            </label>
            <label className="field">
              <span>Title finish</span>
              <select className="select" value={book.spine.titleStyle} onChange={(e) => setSpine({ titleStyle: e.target.value as Spine["titleStyle"] })}>
                <option value="foil">Foil</option>
                <option value="emboss">Embossed</option>
                <option value="print">Printed</option>
              </select>
            </label>
            <label className="field">
              <span>Title colour</span>
              <input type="color" className="color" value={book.spine.textColor} onChange={(e) => setSpine({ textColor: e.target.value })} />
            </label>
            <label className="field">
              <span>Height · {Math.round(book.spine.height * 100)}%</span>
              <input type="range" min={0.72} max={1} step={0.01} value={book.spine.height} onChange={(e) => setSpine({ height: Number(e.target.value) })} />
            </label>
            <label className="field">
              <span>Thickness · {book.spine.width}px</span>
              <input type="range" min={24} max={64} step={1} value={book.spine.width} onChange={(e) => setSpine({ width: Number(e.target.value) })} />
            </label>
            <label className="field">
              <span>Bands · {book.spine.bands}</span>
              <input type="range" min={0} max={4} step={1} value={book.spine.bands} onChange={(e) => setSpine({ bands: Number(e.target.value) })} />
            </label>
            <label className="field">
              <span>Ornament</span>
              <select className="select" value={book.spine.ornament} onChange={(e) => setSpine({ ornament: e.target.value as Spine["ornament"] })}>
                <option value="none">None</option>
                <option value="dot">Dot</option>
                <option value="star">Star</option>
                <option value="leaf">Leaf</option>
              </select>
            </label>
          </div>
        </div>
      </div>
      {picking && (
        <MediaPickerModal
          title="Choose cover artwork"
          onClose={() => setPicking(false)}
          onPick={(a) => {
            setCover({ kind: "image", src: `media:${a.id}` });
            setPicking(false);
          }}
        />
      )}
    </div>
  );
}

/* ---------- Front matter ---------- */

function FrontPanel({ book }: { book: Book }) {
  const { updateBook } = useLibrary();
  const set = (patch: Partial<Book>) => updateBook(book.id, patch);
  return (
    <div className="ws-panel">
      <h1 className="ws-h1">Dedication &amp; introduction</h1>
      <p className="hint">These appear on the opening pages, before chapter one. Leave any of them empty to skip that page.</p>
      <div className="form-grid">
        <label className="field">
          <span>Dedication</span>
          <textarea className="textarea serif" rows={2} value={book.dedication} onChange={(e) => set({ dedication: e.target.value })} placeholder="For…" />
        </label>
        <label className="field">
          <span>Introduction</span>
          <textarea className="textarea serif" rows={5} value={book.introduction} onChange={(e) => set({ introduction: e.target.value })} />
        </label>
        <label className="field">
          <span>A note from the author</span>
          <textarea className="textarea serif" rows={4} value={book.authorNote} onChange={(e) => set({ authorNote: e.target.value })} />
        </label>
      </div>
    </div>
  );
}
