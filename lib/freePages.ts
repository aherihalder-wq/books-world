/** Helpers for "free" chapters, where text boxes and pictures are placed anywhere on a page. */
import type { JSONContent } from "@tiptap/react";
import { doc, readableBlocks, uid } from "./content";
import type { Chapter, FreeItem, FreePage } from "./types";

/** Page shape: 3 wide by 4 tall, the same in the editor and the reader. */
export const PAGE_RATIO = 3 / 4;

export const newPage = (items: FreeItem[] = []): FreePage => ({ id: uid(), items });

export const textItem = (x: number, y: number, content?: JSONContent, w = 60): FreeItem => ({
  id: uid(),
  kind: "text",
  x,
  y,
  w,
  h: 10,
  z: 1,
  content: content ?? { type: "doc", content: [{ type: "paragraph" }] },
});

/** Text boxes in reading order: page by page, top to bottom, then left to right. */
export function orderedTextItems(pages: FreePage[]): FreeItem[] {
  return pages.flatMap((p) => p.items.filter((i) => i.kind === "text").sort((a, b) => a.y - b.y || a.x - b.x));
}

/** All the text of a free chapter as one document (used for word counts, contents and Listen). */
export function pagesToDoc(pages: FreePage[]): JSONContent {
  return doc(...orderedTextItems(pages).flatMap((i) => i.content?.content ?? []));
}

/** Number of readable blocks in each text box, so the reader can number them like the narrator does. */
export function blockCounts(pages: FreePage[]): Map<string, number> {
  return new Map(orderedTextItems(pages).map((i) => [i.id, i.content ? readableBlocks(i.content).length : 0]));
}

const TEXT_NODES = new Set(["paragraph", "heading", "blockquote", "bulletList", "orderedList", "horizontalRule"]);

/** Flowing chapter → free pages: the text goes into one box, each picture gets its own page. */
export function flowToPages(chapter: Chapter): FreePage[] {
  const nodes = chapter.content.content ?? [];
  const text = nodes.filter((n) => TEXT_NODES.has(n.type ?? ""));
  const figures = nodes.filter((n) => n.type === "figure" && n.attrs?.src);
  const first = newPage([textItem(10, 8, { type: "doc", content: text.length ? text : [{ type: "paragraph" }] }, 80)]);
  const picturePages = figures.map((f) =>
    newPage([
      { id: uid(), kind: "image", x: 15, y: 15, w: 70, h: 52, z: 1, src: f.attrs!.src as string, alt: (f.attrs!.alt as string) ?? "", frame: (f.attrs!.frame as FreeItem["frame"]) ?? "none" },
      ...(f.attrs!.caption ? [textItem(15, 72, { type: "doc", content: [{ type: "paragraph", attrs: { textAlign: "center" }, content: [{ type: "text", text: f.attrs!.caption as string }] }] }, 70)] : []),
    ])
  );
  return [first, ...picturePages];
}

/** Free pages → flowing chapter: text boxes in reading order, then the pictures. */
export function pagesToFlow(pages: FreePage[]): JSONContent {
  const images = pages.flatMap((p) => p.items.filter((i) => i.kind === "image"));
  return doc(
    ...(pagesToDoc(pages).content ?? []),
    ...images.map((i) => ({ type: "figure", attrs: { src: i.src, alt: i.alt ?? "", caption: "", width: 70, align: "center", frame: i.frame ?? "none" } }))
  );
}

export const hasVideo = (content: JSONContent) => (content.content ?? []).some((n) => n.type === "video");
