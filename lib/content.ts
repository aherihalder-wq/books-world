import type { JSONContent } from "@tiptap/react";
import { artUri } from "./art";
import type { ArtKind, Book, Chapter, MediaAsset, PaletteId } from "./types";

/* ---------- Small helpers for writing content in code (used by the sample books) ---------- */

type Inline = string | JSONContent;
const inline = (parts: Inline[]): JSONContent[] =>
  parts.map((x) => (typeof x === "string" ? { type: "text", text: x } : x));

export const doc = (...content: JSONContent[]): JSONContent => ({ type: "doc", content });
export const p = (...parts: Inline[]): JSONContent => ({ type: "paragraph", content: inline(parts) });
export const h = (text: string, level = 2): JSONContent => ({ type: "heading", attrs: { level }, content: [{ type: "text", text }] });
export const em = (text: string): JSONContent => ({ type: "text", text, marks: [{ type: "italic" }] });
export const strong = (text: string): JSONContent => ({ type: "text", text, marks: [{ type: "bold" }] });
export const quote = (...parts: Inline[]): JSONContent => ({ type: "blockquote", content: [p(...parts)] });
export const hr = (): JSONContent => ({ type: "horizontalRule" });
export const fig = (
  src: string,
  caption = "",
  opts: { width?: number; align?: FigureAlign; frame?: FigureFrame; alt?: string } = {}
): JSONContent => ({
  type: "figure",
  attrs: { src, caption, alt: opts.alt ?? caption, width: opts.width ?? 70, align: opts.align ?? "center", frame: opts.frame ?? "none" },
});
export const video = (src: string, caption = ""): JSONContent => ({ type: "video", attrs: { src, caption, width: 100 } });

export type FigureAlign = "left" | "center" | "right" | "wide" | "full";
export type FigureFrame = "none" | "tape" | "polaroid" | "border";

/* ---------- Image sources ---------- */

/** Turns a stored image reference into something an <img> can show. */
export function resolveSrc(src: string | null | undefined, media: MediaAsset[]): string {
  if (!src) return "";
  if (src.startsWith("art:")) {
    const [, kind, palette] = src.split(":");
    return artUri(kind as ArtKind, palette as PaletteId);
  }
  // Pictures published to the website live next to it, in /media/
  if (src.startsWith("file:")) return `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/${src.slice(5)}`;
  if (src.startsWith("media:")) {
    const asset = media.find((m) => m.id === src.slice(6));
    if (!asset) return "";
    return resolveSrc(asset.src, media);
  }
  return src;
}

/* ---------- Video links ---------- */

export function videoEmbed(src: string): { kind: "youtube" | "vimeo" | "file"; url: string } {
  const yt = src.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{6,})/);
  if (yt) return { kind: "youtube", url: `https://www.youtube-nocookie.com/embed/${yt[1]}` };
  const vm = src.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (vm) return { kind: "vimeo", url: `https://player.vimeo.com/video/${vm[1]}` };
  return { kind: "file", url: src };
}

/* ---------- Text extraction (search, word counts, listening) ---------- */

export function nodeText(node: JSONContent): string {
  if (node.type === "text") return node.text ?? "";
  if (node.type === "hardBreak") return " ";
  return (node.content ?? []).map(nodeText).join("");
}

/** The readable blocks of a chapter, in order: what the narrator reads aloud. */
export function readableBlocks(content: JSONContent): string[] {
  const out: string[] = [];
  const walk = (n: JSONContent) => {
    if (n.type === "paragraph" || n.type === "heading") {
      const t = nodeText(n).trim();
      if (t) out.push(t);
      return;
    }
    if (n.type === "figure") {
      const c = (n.attrs?.caption as string)?.trim();
      if (c) out.push(c);
      return;
    }
    (n.content ?? []).forEach(walk);
  };
  walk(content);
  return out;
}

export function wordCount(content: JSONContent): number {
  return readableBlocks(content).join(" ").split(/\s+/).filter(Boolean).length;
}

export function bookWordCount(book: Book): number {
  return book.chapters.reduce((s, c) => s + wordCount(c.content), 0);
}

export function readingMinutes(words: number): number {
  return Math.max(1, Math.round(words / 220));
}

export const publishedChapters = (book: Book, includeDrafts = false): Chapter[] =>
  includeDrafts ? book.chapters : book.chapters.filter((c) => c.status === "published");

export const isPublic = (book: Book) => book.status === "published" && book.visibility === "public";
export const isReadable = (book: Book) => book.status === "published" && book.visibility !== "private";

/* ---------- Misc ---------- */

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

export function slugify(s: string): string {
  return (
    s.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") ||
    "untitled"
  );
}

const ORDINALS = ["One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve"];
export const chapterLabel = (i: number) => `Chapter ${ORDINALS[i] ?? i + 1}`;

export function timeAgo(ts: number): string {
  const s = Math.round((Date.now() - ts) / 1000);
  if (s < 10) return "just now";
  if (s < 60) return `${s}s ago`;
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.round(h / 24);
  return d < 30 ? `${d} days ago` : new Date(ts).toLocaleDateString();
}
