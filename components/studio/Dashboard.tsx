"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { BookCover } from "@/components/ui/BookCover";
import { Icon } from "@/components/ui/Icon";
import { bookWordCount, timeAgo } from "@/lib/content";
import { useLibrary } from "@/lib/store";
import type { Book, ThemeId } from "@/lib/types";
import { Confirm, ThemePicker } from "./Pickers";

type Tab = "all" | "published" | "draft" | "private";

export function Dashboard() {
  const { data, media, ready, publishBook, deleteBook } = useLibrary();
  const [tab, setTab] = useState<Tab>("all");
  const [q, setQ] = useState("");
  const [creating, setCreating] = useState(false);
  const [toDelete, setToDelete] = useState<Book | null>(null);

  const books = data.books;
  const counts = {
    all: books.length,
    published: books.filter((b) => b.status === "published").length,
    draft: books.filter((b) => b.status === "draft").length,
    private: books.filter((b) => b.visibility === "private").length,
  };
  const words = useMemo(() => books.reduce((s, b) => s + bookWordCount(b), 0), [books]);
  const chapters = books.reduce((s, b) => s + b.chapters.length, 0);

  const list = books
    .filter((b) => tab === "all" || (tab === "private" ? b.visibility === "private" : b.status === tab))
    .filter((b) => !q.trim() || `${b.title} ${b.subtitle} ${b.tags.join(" ")}`.toLowerCase().includes(q.trim().toLowerCase()))
    .sort((a, b) => b.updatedAt - a.updatedAt);

  const shelfName = (id: string) => data.shelves.find((s) => s.id === id)?.name ?? "No shelf";
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  if (!ready) return null;

  return (
    <div className="dash">
      <header className="dash-head">
        <div>
          <p className="eyebrow">{greeting}</p>
          <h1>Your library</h1>
        </div>
        <button className="btn btn-primary" onClick={() => setCreating(true)}>
          <Icon name="plus" size={16} /> New book
        </button>
      </header>

      <button className="create-card" onClick={() => setCreating(true)}>
        <div className="create-art" aria-hidden>
          <span /><span /><span />
          <b><Icon name="plus" size={26} /></b>
        </div>
        <div>
          <h2>Create a new book</h2>
          <p>Start with a title. Add chapters, illustrations, a cover and a spine whenever you like. It stays a private draft until you publish it.</p>
        </div>
        <Icon name="right" size={22} />
      </button>

      <div className="stats">
        <Stat label="Published" value={counts.published} />
        <Stat label="Drafts" value={counts.draft} />
        <Stat label="Chapters" value={chapters} />
        <Stat label="Words written" value={words.toLocaleString()} />
        <Stat label="Artworks" value={media.length} />
      </div>

      <div className="dash-tools">
        <div className="tabs" role="tablist">
          {(["all", "published", "draft", "private"] as Tab[]).map((t) => (
            <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)}>
              {t === "all" ? "All books" : t === "draft" ? "Drafts" : t[0].toUpperCase() + t.slice(1)} <span>{counts[t]}</span>
            </button>
          ))}
        </div>
        <label className="mini-search">
          <Icon name="search" size={15} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find a book…" aria-label="Find a book" />
        </label>
      </div>

      {list.length === 0 ? (
        <div className="empty-state">
          <p>No books here yet.</p>
          <button className="btn" onClick={() => setCreating(true)}><Icon name="plus" size={15} /> Create a book</button>
        </div>
      ) : (
        <ul className="book-grid">
          {list.map((b) => (
            <li key={b.id} className="book-card">
              <Link href={`/studio/book?id=${b.id}`} className="book-card-cover" aria-label={`Edit ${b.title}`}>
                <BookCover book={b} showAuthor={false} />
              </Link>
              <div className="book-card-body">
                <div className="book-card-pills">
                  <span className={`pill pill-${b.status}`}>{b.status === "published" ? "Published" : "Draft"}</span>
                  {b.visibility !== "public" && <span className="pill pill-private">{b.visibility === "private" ? "Private" : "Unlisted"}</span>}
                  {b.series === "ongoing" && <span className="pill">Ongoing</span>}
                </div>
                <h3><Link href={`/studio/book?id=${b.id}`}>{b.title}</Link></h3>
                <p className="book-card-meta">
                  {shelfName(b.shelfId)} · {b.chapters.length} {b.chapters.length === 1 ? "chapter" : "chapters"} · edited {timeAgo(b.updatedAt)}
                </p>
                <div className="book-card-actions">
                  <Link href={`/studio/book?id=${b.id}`} className="btn btn-sm"><Icon name="edit" size={14} /> Edit</Link>
                  <a href={`/book/${b.slug}${b.status === "published" && b.visibility !== "private" ? "" : "?preview=1"}`} target="_blank" rel="noreferrer" className="btn btn-sm btn-ghost">
                    <Icon name="eye" size={14} /> {b.status === "published" ? "View" : "Preview"}
                  </a>
                  <button className="btn btn-sm btn-ghost" onClick={() => publishBook(b.id, b.status !== "published")}>
                    {b.status === "published" ? "Unpublish" : "Publish"}
                  </button>
                  <button className="btn btn-sm btn-ghost btn-icon btn-danger" onClick={() => setToDelete(b)} aria-label={`Delete ${b.title}`}>
                    <Icon name="trash" size={14} />
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      {creating && <NewBookModal onClose={() => setCreating(false)} />}
      {toDelete && (
        <Confirm
          title="Delete this book?"
          body={`“${toDelete.title}” and all of its chapters will be deleted from this browser. This can’t be undone.`}
          confirm="Delete book"
          onCancel={() => setToDelete(null)}
          onConfirm={() => {
            deleteBook(toDelete.id);
            setToDelete(null);
          }}
        />
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="stat">
      <strong>{value}</strong>
      <span>{label}</span>
    </div>
  );
}

function NewBookModal({ onClose }: { onClose: () => void }) {
  const { data, createBook } = useLibrary();
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [shelfId, setShelfId] = useState(data.shelves[0]?.id ?? "");
  const [theme, setTheme] = useState<ThemeId>("novel");

  const create = (e: React.FormEvent) => {
    e.preventDefault();
    const b = createBook({ title: title.trim() || "Untitled Book", subtitle: subtitle.trim(), shelfId, theme });
    router.push(`/studio/book?id=${b.id}`);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <form className="modal" onSubmit={create} onClick={(e) => e.stopPropagation()} aria-labelledby="nb-title">
        <div className="modal-head">
          <h2 id="nb-title">A new book</h2>
          <button type="button" className="btn btn-ghost btn-icon btn-sm" onClick={onClose} aria-label="Close"><Icon name="close" size={16} /></button>
        </div>
        <div className="modal-body form-grid">
          <label className="field">
            <span>Title</span>
            <input className="input input-lg" autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder="What is it called?" />
          </label>
          <label className="field">
            <span>Subtitle (optional)</span>
            <input className="input" value={subtitle} onChange={(e) => setSubtitle(e.target.value)} placeholder="A few words under the title" />
          </label>
          <label className="field">
            <span>Shelf</span>
            <select className="select" value={shelfId} onChange={(e) => setShelfId(e.target.value)}>
              {[...data.shelves].sort((a, b) => a.order - b.order).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </label>
          <div className="field">
            <span>Personality: how the book looks when opened</span>
            <ThemePicker value={theme} onChange={setTheme} />
          </div>
        </div>
        <div className="modal-foot">
          <button type="button" className="btn" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn-primary">Create book <Icon name="right" size={15} /></button>
        </div>
      </form>
    </div>
  );
}
