"use client";

import type { Book } from "@/lib/types";
import { BookOnShelf } from "./BookOnShelf";
import { Bookend, Candle, Frame, LyingStack, Plant } from "./Decor";

/** Little objects sprinkled between the books so the case feels lived-in. */
const DECOR = [Bookend, Frame, LyingStack, Candle, Bookend];
const EVERY = 7;

/**
 * One continuous 3D bookcase. No compartments: every book flows along the
 * shelves, wrapping onto the next plank down when a shelf is full.
 */
export function Bookcase({ books }: { books: Book[] }) {
  const items: React.ReactNode[] = [];
  books.forEach((b, i) => {
    if (i > 0 && i % EVERY === 0) {
      const D = DECOR[(i / EVERY - 1) % DECOR.length];
      items.push(
        <div key={`decor-${i}`} className="case-slot case-slot--decor">
          <D />
        </div>
      );
    }
    items.push(
      <div key={b.id} className="case-slot">
        <BookOnShelf book={b} />
      </div>
    );
  });
  if (books.length >= 3) {
    items.unshift(
      <div key="decor-start" className="case-slot case-slot--decor">
        <Plant />
      </div>
    );
  }

  return (
    <div className="bookcase">
      <div className="case-wall case-wall--left" aria-hidden />
      <div className="case-wall case-wall--right" aria-hidden />
      <div className="case-inner">{items}</div>
      <div className="case-base" aria-hidden />
    </div>
  );
}
