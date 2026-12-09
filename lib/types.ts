import type { JSONContent } from "@tiptap/react";

/** How a book looks when it is opened. Each theme has its own stylesheet rules. */
export type ThemeId = "novel" | "picture-book" | "diary" | "magazine";

export type Status = "draft" | "published";
/** public = on the shelves · unlisted = only people with the link · private = only you */
export type Visibility = "public" | "unlisted" | "private";

export type ArtKind =
  | "hills" | "sea" | "moon" | "leaves" | "window" | "city" | "birds"
  | "geometric" | "flower" | "teacup" | "rain" | "lighthouse" | "mountain" | "paperbird";

export type PaletteId = "dusk" | "sea" | "sage" | "rose" | "night" | "ochre" | "ink" | "plum";

export interface Shelf {
  id: string;
  name: string;
  slug: string;
  description: string;
  order: number;
}

/** The look of a book standing on the shelf. */
export interface Spine {
  color: string;
  textColor: string;
  texture: "cloth" | "linen" | "paper" | "leather";
  titleStyle: "foil" | "emboss" | "print";
  /** 0.72 – 1, relative to the tallest book */
  height: number;
  /** pixels */
  width: number;
  bands: number;
  ornament: "none" | "dot" | "star" | "leaf";
}

export interface Cover {
  /** "art" = one of the built-in illustrations; "image" = an image from your media library */
  kind: "art" | "image";
  art: ArtKind;
  palette: PaletteId;
  /** for kind = "image": "media:<id>" */
  src?: string;
  layout: "classic" | "full" | "band";
  background: string;
  ink: string;
}

export interface Chapter {
  id: string;
  title: string;
  /** Tiptap/ProseMirror JSON document */
  content: JSONContent;
  status: Status;
  updatedAt: number;
  /**
   * "flow": text flows from page to page (default).
   * "free": each page is a canvas where text boxes and pictures sit wherever you put them.
   */
  layout?: "flow" | "free";
  /** Only for free-layout chapters. `content` is kept in sync with the text boxes (for word counts and Listen). */
  pages?: FreePage[];
}

/** Something placed on a free page. Positions and sizes are percentages of the page. */
export interface FreeItem {
  id: string;
  kind: "text" | "image";
  x: number;
  y: number;
  w: number;
  /** Height, for pictures. Text boxes grow with their text. */
  h: number;
  /** Stacking order: higher sits on top. */
  z: number;
  rotate?: number;
  content?: JSONContent;
  src?: string;
  alt?: string;
  frame?: "none" | "border" | "polaroid" | "tape";
}

export interface FreePage {
  id: string;
  items: FreeItem[];
}

export interface Book {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  shelfId: string;
  description: string;
  authorNote: string;
  dedication: string;
  introduction: string;
  status: Status;
  visibility: Visibility;
  series: "complete" | "ongoing";
  theme: ThemeId;
  spine: Spine;
  cover: Cover;
  /** stand on the shelf showing its spine, or face-out showing its cover */
  display: "spine" | "face";
  chapters: Chapter[];
  tags: string[];
  createdAt: number;
  updatedAt: number;
  publishedAt?: number;
}

export interface MediaAsset {
  id: string;
  name: string;
  /** data: URL for uploads, or "art:<kind>:<palette>" for built-in illustrations */
  src: string;
  kind: "image" | "gif" | "svg";
  folder: string;
  alt: string;
  width?: number;
  height?: number;
  bytes?: number;
  createdAt: number;
}

export interface SiteSettings {
  libraryName: string;
  authorName: string;
  tagline: string;
  bio: string;
  roles: string[];
  links: { instagram: string; youtube: string; linkedin: string; portfolio: string };
  creditLine: string;
  /** Your own photo for “About the author”, as a media: reference. */
  photo?: string;
}

export interface LibraryData {
  version: number;
  shelves: Shelf[];
  books: Book[];
  settings: SiteSettings;
  folders: string[];
}
