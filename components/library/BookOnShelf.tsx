"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { BookCover } from "@/components/ui/BookCover";
import { bookWordCount, publishedChapters, readingMinutes } from "@/lib/content";
import { useLibrary } from "@/lib/store";
import type { Book } from "@/lib/types";

function Ornament({ kind }: { kind: Book["spine"]["ornament"] }) {
  if (kind === "none") return null;
  const d =
    kind === "star" ? "M5 0l1.5 3.5L10 5 6.5 6.5 5 10 3.5 6.5 0 5l3.5-1.5z"
    : kind === "leaf" ? "M5 0C9 3 9 7 5 10 1 7 1 3 5 0z"
    : "M5 3a2 2 0 1 1 0 4 2 2 0 0 1 0-4z";
  return (
    <svg className="spine-ornament" viewBox="0 0 10 10" aria-hidden>
      <path d={d} fill="currentColor" />
    </svg>
  );
}

export function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).map((w) => w[0]).join("").slice(0, 3).toUpperCase();
}

export function BookSpine({ book, author }: { book: Book; author: string }) {
  const s = book.spine;
  return (
    <div
      className={`spine spine--${s.texture} spine--${s.titleStyle}`}
      style={{ "--h": s.height, "--w": `${s.width}px`, "--spine-color": s.color, "--spine-ink": s.textColor } as React.CSSProperties}
    >
      {Array.from({ length: Math.min(s.bands, 2) }, (_, i) => <span key={i} className="spine-band" />)}
      <Ornament kind={s.ornament} />
      <span className="spine-title">{book.title}</span>
      {Array.from({ length: Math.max(0, s.bands - 2) }, (_, i) => <span key={i} className="spine-band" />)}
      <span className="spine-initials">{initials(author)}</span>
    </div>
  );
}

/**
 * One book standing on the bookcase.
 * Hover: the book lifts (spines slide up, covers hinge open so the pages peek out)
 * and a little name tag shows the title. Click: it's pulled forward, then opens.
 */
export function BookOnShelf({ book }: { book: Book }) {
  const router = useRouter();
  const { data } = useLibrary();
  const [pulling, setPulling] = useState(false);
  const href = `/book/${book.slug}`;
  const chapters = publishedChapters(book).length;
  const mins = readingMinutes(bookWordCount(book));
  const label = `${book.title}${book.subtitle ? `: ${book.subtitle}` : ""}. ${book.description}`;

  const open = (e: React.MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    setPulling(true);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setTimeout(() => router.push(href), reduce ? 0 : 420);
  };

  const face = book.display === "face";

  return (
    <Link
      href={href}
      className={`shelf-book shelf-book--${book.display} ${pulling ? "is-pulling" : ""}`}
      aria-label={label}
      onClick={open}
      style={face ? ({ "--h": book.spine.height } as React.CSSProperties) : undefined}
    >
      {book.series === "ongoing" && <span className="spine-ribbon" aria-hidden />}
      {face ? (
        <span className="face-book">
          <span className="face-pages" aria-hidden />
          <span className="face-leaf" aria-hidden />
          <BookCover book={book} className="shelf-face" />
        </span>
      ) : (
        <>
          <span className="spine-top" aria-hidden />
          <BookSpine book={book} author={data.settings.authorName} />
        </>
      )}
      <span className="book-tag" aria-hidden>
        <strong>{book.title}</strong>
        {book.subtitle && <em>{book.subtitle}</em>}
        <small>
          {chapters} {chapters === 1 ? "chapter" : "chapters"} · {mins} min
          {book.series === "ongoing" ? " · ongoing" : ""}
        </small>
      </span>
    </Link>
  );
}
