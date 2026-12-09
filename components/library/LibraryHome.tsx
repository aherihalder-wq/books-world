"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { PublishButton } from "@/components/studio/Publish";
import { Icon } from "@/components/ui/Icon";
import { artUri } from "@/lib/art";
import { isPublic, publishedChapters, resolveSrc } from "@/lib/content";
import { fileToAsset } from "@/lib/media";
import { useLibrary } from "@/lib/store";
import { Bookcase } from "./Bookcase";
import { SiteFooter, SiteHeader, SOCIALS } from "./SiteChrome";

export function LibraryHome() {
  const { data, media, ready, readOnly } = useLibrary();
  const [query, setQuery] = useState("");
  const [shelfFilter, setShelfFilter] = useState<string>("all");

  const shelves = useMemo(() => [...data.shelves].sort((a, b) => a.order - b.order), [data.shelves]);
  const books = useMemo(() => data.books.filter(isPublic), [data.books]);
  const shelfName = (id: string) => shelves.find((s) => s.id === id)?.name ?? "";

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return null;
    return books.filter((b) =>
      [b.title, b.subtitle, b.description, shelfName(b.shelfId), ...b.tags].join(" ").toLowerCase().includes(q)
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, books, shelves]);

  const totalChapters = books.reduce((s, b) => s + publishedChapters(b).length, 0);
  const s = data.settings;
  // One continuous case: books in shelf order, filtered by the chosen category and search.
  const ordered = useMemo(
    () => [
      ...shelves.flatMap((sh) => books.filter((b) => b.shelfId === sh.id)),
      ...books.filter((b) => !shelves.some((sh) => sh.id === b.shelfId)),
    ],
    [shelves, books]
  );
  const shown = (results ?? ordered).filter((b) => shelfFilter === "all" || b.shelfId === shelfFilter);

  // Wait for the library to load, so visitors never see the wrong books flash by
  if (!ready) {
    return (
      <div className="library">
        <SiteHeader />
        <div className="library-loading" aria-busy="true" />
      </div>
    );
  }

  return (
    <div className="library">
      <SiteHeader />

      <section className="hero">
        <p className="eyebrow">A personal library · {books.length} books · {totalChapters} chapters</p>
        <h1>
          Every book on these shelves was <em>written</em> and <em>illustrated</em> by me.
        </h1>
        <p className="hero-sub">
          Pull one down and open it. Some are finished, some are still being written. Stay as long as you like.
        </p>

        <div className="search">
          <Icon name="search" size={18} />
          <input
            type="search"
            placeholder="Search by title, category or keyword…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search the library"
          />
          {query && (
            <button className="btn btn-ghost btn-sm btn-icon" onClick={() => setQuery("")} aria-label="Clear search">
              <Icon name="close" size={14} />
            </button>
          )}
        </div>

        <div className="chips" role="group" aria-label="Filter by shelf">
          <button className="chip" aria-pressed={shelfFilter === "all"} onClick={() => setShelfFilter("all")}>
            All books
          </button>
          {shelves.map((sh) => (
            <button key={sh.id} className="chip" aria-pressed={shelfFilter === sh.id} onClick={() => setShelfFilter(sh.id)}>
              {sh.name}
            </button>
          ))}
        </div>
      </section>

      <div className="room" id="shelves">
        {results ? (
          <p className="case-note">
            {results.length
              ? <>Found {results.length} {results.length === 1 ? "book" : "books"} for “{query.trim()}”</>
              : <>No books match “{query.trim()}”. Try a different word.</>}
            <button className="btn btn-sm btn-ghost" onClick={() => setQuery("")}>Show all books</button>
          </p>
        ) : null}
        {shown.length ? (
          <Bookcase books={shown} />
        ) : !results ? (
          <p className="case-note">No books on this shelf yet.</p>
        ) : null}
      </div>

      <section className="about" id="about">
        <div className="about-art">
          <div
            className="about-portrait"
            role={data.settings.photo ? "img" : undefined}
            aria-label={data.settings.photo ? `Photo of ${data.settings.authorName}` : undefined}
            style={{ backgroundImage: `url("${(data.settings.photo && resolveSrc(data.settings.photo, media)) || artUri("window", "dusk")}")` }}
          />
          <span className="about-tape" />
        </div>
        <div className="about-text">
          <p className="eyebrow">About the author</p>
          <h2>Hello, I’m {s.authorName}.</h2>
          <div className="roles">
            {s.roles.map((r) => (
              <span key={r} className="pill">{r}</span>
            ))}
          </div>
          <p className="about-bio">{s.bio}</p>
          {!readOnly && <OwnerProfileTools />}
          <div className="about-links">
            {SOCIALS.map((x) =>
              s.links[x.key] ? (
                <a key={x.key} className="btn btn-sm" href={s.links[x.key]} target="_blank" rel="noreferrer">
                  <Icon name={x.key === "portfolio" ? "globe" : x.key} size={15} /> {x.label}
                </a>
              ) : null
            )}
          </div>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}

/** Only shown to you (studio unlocked on this device), never to visitors. */
function OwnerProfileTools() {
  const { data, addMedia, updateSettings } = useLibrary();
  const s = data.settings;
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");

  return (
    <div className="owner-tools">
      <p className="owner-tools-head"><Icon name="lock" size={12} /> Only you can see this</p>
      <label className="field">
        <span>Your name</span>
        <input className="input" value={s.authorName} onChange={(e) => updateSettings({ authorName: e.target.value })} />
      </label>
      <div className="owner-tools-row">
        <button className="btn btn-sm" type="button" disabled={busy} onClick={() => input.current?.click()}>
          <Icon name="upload" size={14} /> {busy ? "Adding…" : s.photo ? "Change photo" : "Upload photo"}
        </button>
        {s.photo && (
          <button className="btn btn-sm btn-ghost" type="button" onClick={() => updateSettings({ photo: undefined })}>
            <Icon name="trash" size={14} /> Remove photo
          </button>
        )}
        <PublishButton />
      </div>
      <p className="owner-tools-note">{note || "Changes show here right away. Press Publish to website so everyone sees them."}</p>
      <input
        ref={input}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        hidden
        onChange={async (e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (!file) return;
          setBusy(true);
          try {
            const asset = addMedia({ ...(await fileToAsset(file, "Profile")), alt: `Photo of ${s.authorName}` });
            updateSettings({ photo: `media:${asset.id}` });
            setNote("Photo added. Press Publish to website so everyone sees it.");
          } catch (err) {
            setNote(err instanceof Error ? err.message : "That picture could not be added.");
          } finally {
            setBusy(false);
          }
        }}
      />
    </div>
  );
}

export function NotFoundBook() {
  return (
    <div className="reader-missing">
      <h1>This book isn’t on the shelves.</h1>
      <p>It may still be a draft, or the link may be wrong.</p>
      <Link className="btn" href="/">Back to the library</Link>
    </div>
  );
}
