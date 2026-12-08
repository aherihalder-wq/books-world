"use client";

import { artUri } from "@/lib/art";
import { resolveSrc } from "@/lib/content";
import { useLibrary } from "@/lib/store";
import type { Book } from "@/lib/types";

export function useCoverImage(book: Book): string {
  const { media } = useLibrary();
  if (book.cover.kind === "image" && book.cover.src) return resolveSrc(book.cover.src, media) || artUri(book.cover.art, book.cover.palette);
  return artUri(book.cover.art, book.cover.palette);
}

/** A book's front cover. Scales with its container: give it a width and it keeps a 2:3 shape. */
export function BookCover({ book, className = "", showAuthor = true }: { book: Book; className?: string; showAuthor?: boolean }) {
  const { data } = useLibrary();
  const img = useCoverImage(book);
  const style = {
    "--cover-bg": book.cover.background,
    "--cover-ink": book.cover.ink,
    "--cover-spine": book.spine.color,
    "--cover-spine-ink": book.spine.textColor,
  } as React.CSSProperties;

  return (
    <div className={`cover cover--${book.cover.layout} ${className}`} style={style}>
      <div className="cover-inner">
        {book.cover.layout === "band" && (
          <div className="cover-band">
            <div className="cover-title">{book.title}</div>
            {book.subtitle && <div className="cover-sub">{book.subtitle}</div>}
          </div>
        )}
        <div className="cover-art" style={{ backgroundImage: `url("${img}")` }} role="img" aria-label="" />
        {book.cover.layout !== "band" && (
          <div className="cover-label">
            <div className="cover-title">{book.title}</div>
            {book.subtitle && <div className="cover-sub">{book.subtitle}</div>}
          </div>
        )}
        {showAuthor && <div className="cover-author">{data.settings.authorName}</div>}
      </div>
      <div className="cover-hinge" aria-hidden />
    </div>
  );
}
