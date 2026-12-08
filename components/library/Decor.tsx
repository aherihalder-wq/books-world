/** Small objects that make the shelves feel lived-in. Used sparingly. */
import { artUri } from "@/lib/art";

export function Plant() {
  return (
    <svg className="decor decor-plant" viewBox="0 0 90 150" aria-hidden>
      <path d="M45 92 C40 60 20 52 8 40 C30 42 44 58 47 86" fill="#7f9170" />
      <path d="M46 92 C48 56 66 38 84 30 C72 52 56 66 49 90" fill="#6a7d5c" />
      <path d="M45 94 C44 64 40 36 46 10 C54 36 50 66 48 94" fill="#8a9a7b" />
      <path d="M44 94 C30 76 14 78 4 72 C20 66 36 74 46 90" fill="#5f7052" />
      <path d="M18 92 H72 L66 146 H24Z" fill="#c98f7f" />
      <path d="M14 88 H76 V98 H14Z" fill="#b77b6b" />
      <path d="M24 104 H66" stroke="#f3e3dc" strokeWidth="1.5" opacity=".5" />
    </svg>
  );
}

export function Bookend() {
  return (
    <svg className="decor decor-bookend" viewBox="0 0 40 120" aria-hidden>
      <path d="M4 120 V36 C4 16 20 4 36 4 V120Z" fill="#b89156" />
      <path d="M4 120 V36 C4 16 20 4 36 4 V12 C24 12 12 22 12 38 V120Z" fill="#d4b47e" opacity=".6" />
      <rect x="0" y="112" width="40" height="8" fill="#8f6c3a" />
    </svg>
  );
}

export function Frame() {
  return (
    <div className="decor decor-frame" aria-hidden>
      <div style={{ backgroundImage: `url("${artUri("birds", "sea")}")` }} />
    </div>
  );
}

export function LyingStack() {
  const books = [
    { w: 112, c: "#7d93a8" },
    { w: 104, c: "#e3d5b8" },
    { w: 118, c: "#6b4a33" },
  ];
  return (
    <div className="decor decor-stack" aria-hidden>
      <svg viewBox="0 0 40 40" className="decor-mug">
        <path d="M6 10 H30 V34 C30 37 28 39 25 39 H11 C8 39 6 37 6 34Z" fill="#fbf7ef" />
        <path d="M30 16 C38 16 38 30 30 30" stroke="#fbf7ef" strokeWidth="3" fill="none" />
        <path d="M10 22 H26" stroke="#c98f7f" strokeWidth="2" />
      </svg>
      {books.map((b, i) => (
        <span key={i} style={{ width: b.w, background: b.c }} />
      ))}
    </div>
  );
}

export function Candle() {
  return (
    <svg className="decor decor-candle" viewBox="0 0 30 110" aria-hidden>
      <ellipse cx="15" cy="10" rx="4" ry="8" fill="#f5d98a" />
      <ellipse cx="15" cy="12" rx="2" ry="4" fill="#fff6d8" />
      <rect x="14" y="18" width="2" height="8" fill="#3b2f2f" />
      <rect x="7" y="26" width="16" height="72" rx="2" fill="#fbf7ef" />
      <rect x="2" y="96" width="26" height="14" rx="3" fill="#b89156" />
    </svg>
  );
}
