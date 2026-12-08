"use client";

import { forwardRef, useCallback, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState } from "react";

export interface PagedHandle {
  /** Which spread (screen) an element is on. */
  spreadOf(el: Element): number;
}

/**
 * Lays content out as real pages using CSS columns: each column is one page.
 * Two pages side by side on wide screens (a "spread"), one page on narrower ones.
 */
export const PagedView = forwardRef<PagedHandle, {
  spread: number;
  /** Which chapter (or front matter) is showing; used to pick the page-turn direction. */
  section: number;
  twoUp: boolean;
  onSpreads: (count: number) => void;
  header: { left: string; right: string };
  contentKey: string;
  children: React.ReactNode;
}>(function PagedView({ spread, section, twoUp, onSpreads, header, contentKey, children }, ref) {
  const viewport = useRef<HTMLDivElement>(null);
  const flow = useRef<HTMLDivElement>(null);
  const [dims, setDims] = useState({ w: 0, h: 0, pageW: 0, gap: 0, pages: 1 });
  const perScreen = twoUp ? 2 : 1;

  // Page-lift: whenever you move to another spread or chapter, a paper leaf lifts and turns over.
  const prevAt = useRef({ section, spread, t: 0 });
  const [turn, setTurn] = useState<{ dir: "next" | "prev"; id: number } | null>(null);
  useLayoutEffect(() => {
    const before = prevAt.current;
    if (section === before.section && spread === before.spread) return;
    const now = Date.now();
    prevAt.current = { section, spread, t: section !== before.section ? now : before.t };
    // Page counts settle just after a chapter loads; don't animate that correction.
    if (section === before.section && now - before.t < 400) return;
    const dir = section !== before.section ? (section > before.section ? "next" : "prev") : spread > before.spread ? "next" : "prev";
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setTurn({ dir, id: now });
  }, [section, spread]);

  const measure = useCallback(() => {
    const vp = viewport.current;
    const fl = flow.current;
    if (!vp || !fl) return;
    // Exact (fractional) width, and a page width rounded *down*: if two pages plus the gap
    // were even a fraction of a pixel wider than the space, the browser would fit only one.
    const rect = vp.getBoundingClientRect();
    const w = rect.width;
    const h = vp.clientHeight;
    const gap = twoUp ? 112 : 64;
    const pageW = Math.floor(twoUp ? (w - gap) / 2 : w) - 1;
    fl.style.columnWidth = `${pageW}px`;
    fl.style.columnGap = `${gap}px`;
    const pages = Math.max(1, Math.round((fl.scrollWidth + gap) / (pageW + gap)));
    setDims((d) => (d.w === w && d.h === h && d.pages === pages && d.pageW === pageW ? d : { w, h, pageW, gap, pages }));
  }, [twoUp]);

  useLayoutEffect(() => {
    measure();
  }, [measure, contentKey]);

  useEffect(() => {
    const vp = viewport.current;
    const fl = flow.current;
    if (!vp || !fl) return;
    const ro = new ResizeObserver(() => measure());
    ro.observe(vp);
    const onLoad = () => measure();
    fl.addEventListener("load", onLoad, true);
    document.fonts?.ready.then(measure);
    const t = setTimeout(measure, 400);
    return () => {
      ro.disconnect();
      fl.removeEventListener("load", onLoad, true);
      clearTimeout(t);
    };
  }, [measure, contentKey]);

  const spreads = Math.max(1, Math.ceil(dims.pages / perScreen));
  useEffect(() => {
    onSpreads(spreads);
  }, [spreads, onSpreads]);

  useImperativeHandle(ref, () => ({
    spreadOf(el: Element) {
      const fl = flow.current;
      if (!fl) return 0;
      const flRect = fl.getBoundingClientRect();
      const r = el.getBoundingClientRect();
      const x = r.left - flRect.left; // position inside the (translated) flow
      const page = Math.floor((x + 2) / (dims.pageW + dims.gap));
      return Math.floor(page / perScreen);
    },
  }), [dims, perScreen]);

  const offset = spread * (dims.w + dims.gap);
  const first = spread * perScreen;

  return (
    <div className={`paged ${twoUp ? "is-two-up" : "is-single"} ${turn ? "is-turning" : ""}`}>
      <div className="page-head">
        <span>{header.left}</span>
        {twoUp && <span>{header.right}</span>}
      </div>
      <div className="paged-viewport" ref={viewport} style={{ "--page-h": `${dims.h}px` } as React.CSSProperties}>
        <div className="paged-flow" ref={flow} style={{ transform: `translateX(${-offset}px)` }}>
          {children}
        </div>
      </div>
      {turn && (
        <div
          key={turn.id}
          className={`leaf-turn leaf-turn--${turn.dir}`}
          aria-hidden
          onAnimationEnd={() => setTurn(null)}
        >
          <span className="leaf-turn-shade" />
        </div>
      )}
      <div className="page-foot">
        {first < dims.pages && <span>{first + 1}</span>}
        {twoUp && first + 1 < dims.pages && <span>{first + 2}</span>}
      </div>
    </div>
  );
});
