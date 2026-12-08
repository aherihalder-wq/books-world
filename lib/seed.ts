/**
 * Sample library content: placeholder books (no real stories) so the shelves have something on them while you build.
 * Replace or delete these from the Studio. Your own books are saved in your browser
 * (localStorage) until the database is connected (see docs/ARCHITECTURE.md, Phase 3).
 */
import type { JSONContent } from "@tiptap/react";
import { doc, fig, p, quote, video } from "./content";
import type { Book, Chapter, Cover, LibraryData, MediaAsset, Shelf, Spine } from "./types";

const T0 = Date.UTC(2026, 0, 12);
const day = 86_400_000;

export const SEED_SHELVES: Shelf[] = [
  { id: "s-personal", name: "Personal Stories", slug: "personal-stories", description: "Moments from my own life, told honestly.", order: 0 },
  { id: "s-illustrated", name: "Illustrated Stories", slug: "illustrated-stories", description: "Stories where the pictures do half the talking.", order: 1 },
  { id: "s-life", name: "Life & Experiences", slug: "life-experiences", description: "Lessons, beginnings and the in-between years.", order: 2 },
  { id: "s-observations", name: "Little Observations", slug: "little-observations", description: "Small things I noticed and could not stop thinking about.", order: 3 },
  { id: "s-travel", name: "Travel Diaries", slug: "travel-diaries", description: "Notes and sketches from places I have been.", order: 4 },
  { id: "s-experiments", name: "Creative Experiments", slug: "creative-experiments", description: "Half-finished ideas, studies and playful attempts.", order: 5 },
  { id: "s-fiction", name: "Fiction & Imagination", slug: "fiction-imagination", description: "Invented worlds and the people who live in them.", order: 6 },
];

let n = 0;
const ch = (title: string, content: JSONContent, status: Chapter["status"] = "published"): Chapter => ({
  id: `c-${++n}`,
  title,
  content,
  status,
  updatedAt: T0 + n * day,
});

const spine = (s: Partial<Spine> & Pick<Spine, "color">): Spine => ({
  textColor: "#F6EEDC",
  texture: "cloth",
  titleStyle: "foil",
  height: 0.9,
  width: 40,
  bands: 2,
  ornament: "none",
  ...s,
});

const cover = (c: Partial<Cover> & Pick<Cover, "art" | "palette">): Cover => ({
  kind: "art",
  layout: "classic",
  background: "#F3EBDD",
  ink: "#2B1E16",
  ...c,
});

type BookInput = Omit<Book, "createdAt" | "updatedAt" | "status" | "visibility" | "series" | "display" | "authorNote" | "dedication" | "introduction" | "tags" | "subtitle"> &
  Partial<Pick<Book, "status" | "visibility" | "series" | "display" | "authorNote" | "dedication" | "introduction" | "tags" | "subtitle">>;

let b = 0;
const book = (x: BookInput): Book => {
  b++;
  return {
    subtitle: "",
    status: "published",
    visibility: "public",
    series: "complete",
    display: "spine",
    authorNote: "",
    dedication: "",
    introduction: "",
    tags: [],
    createdAt: T0 + b * 3 * day,
    updatedAt: T0 + b * 3 * day + day,
    publishedAt: T0 + b * 3 * day + day,
    ...x,
  };
};

/*
 * Placeholder books only: no real stories. They show how shelves, covers, themes and layouts look.
 * Clear them all from Studio → Settings → "Remove sample books" when you start adding your own.
 */
const PLACEHOLDER = "Your story goes here. This is placeholder text that shows how a paragraph looks in this book’s layout. Replace it in the Studio editor.";

const sampleChapter = (title: string, withArt: string, align: "center" | "right" | "left" | "wide" | "full", withVideo = false): Chapter =>
  ch(title, doc(
    p(PLACEHOLDER),
    p("A second paragraph, so you can see the spacing between paragraphs and how the text flows across pages."),
    fig(withArt, "A caption for your illustration goes here.", { width: align === "full" || align === "wide" ? 100 : 55, align, frame: align === "center" ? "border" : "none" }),
    p("More placeholder text. Write, dictate or paste your own words here."),
    ...(withVideo ? [video("https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4", "Sample video (a free sample clip). Replace it with your own.")] : []),
    quote("A highlighted line or quote can sit here."),
    p("The end of this placeholder chapter."),
  ));

type Look = [shelfId: string, theme: Book["theme"], art: Cover["art"], palette: Cover["palette"], layout: Cover["layout"], color: string, ink: string, texture: Spine["texture"], width: number, height: number, display: Book["display"]];

const LOOKS: Look[] = [
  ["s-personal", "diary", "paperbird", "plum", "classic", "#5E4458", "#EBD9B4", "leather", 38, 0.93, "spine"],
  ["s-personal", "novel", "teacup", "rose", "classic", "#8C3B2E", "#F1D9A4", "cloth", 48, 0.97, "spine"],
  ["s-illustrated", "picture-book", "flower", "rose", "full", "#D9A391", "#4A2B28", "cloth", 30, 0.8, "face"],
  ["s-illustrated", "picture-book", "moon", "night", "full", "#2C3446", "#EBDDB0", "cloth", 50, 0.96, "spine"],
  ["s-life", "novel", "city", "sea", "band", "#3E5A6E", "#EEF1F3", "linen", 42, 0.88, "spine"],
  ["s-life", "diary", "leaves", "dusk", "classic", "#E3D5B8", "#4A3222", "linen", 38, 0.87, "spine"],
  ["s-observations", "diary", "window", "sage", "band", "#8A9A7B", "#FBF7EF", "linen", 44, 0.86, "face"],
  ["s-observations", "diary", "rain", "sea", "classic", "#7D93A8", "#1F2E3A", "paper", 32, 0.8, "spine"],
  ["s-observations", "picture-book", "teacup", "ochre", "full", "#D9A441", "#3A2614", "cloth", 34, 0.84, "spine"],
  ["s-travel", "magazine", "mountain", "ochre", "band", "#B4763F", "#2B1E16", "paper", 36, 0.82, "spine"],
  ["s-travel", "picture-book", "sea", "sea", "full", "#1F2E3A", "#D8E2E6", "linen", 46, 0.91, "spine"],
  ["s-experiments", "magazine", "geometric", "ink", "band", "#1E242A", "#EEE9E0", "paper", 28, 0.95, "spine"],
  ["s-experiments", "magazine", "hills", "sage", "band", "#6E7F5E", "#EEF0E4", "cloth", 40, 0.9, "spine"],
  ["s-fiction", "novel", "lighthouse", "sea", "full", "#2F4858", "#E9D9A6", "cloth", 54, 1, "spine"],
  ["s-fiction", "picture-book", "paperbird", "rose", "full", "#A25F55", "#F6E4D8", "cloth", 36, 0.83, "spine"],
  ["s-fiction", "novel", "geometric", "ochre", "classic", "#4A3222", "#E2C58A", "leather", 56, 0.99, "spine"],
];

export const SEED_BOOKS: Book[] = [
  ...LOOKS.map(([shelfId, theme, art, palette, layout, color, ink, texture, width, height, display], i) =>
    book({
      id: `sample-${i + 1}`,
      slug: `sample-book-${i + 1}`,
      title: `Sample Book ${i + 1}`,
      subtitle: "Subtitle goes here",
      shelfId,
      description: "A short description of your book goes here. Readers see it when they hover over the book.",
      theme,
      display,
      series: i % 5 === 3 ? "ongoing" : "complete",
      tags: ["sample"],
      dedication: "Your dedication goes here.",
      introduction: "Your introduction goes here.",
      authorNote: "",
      spine: spine({ color, textColor: ink, texture, width, height, titleStyle: i % 3 === 0 ? "foil" : i % 3 === 1 ? "emboss" : "print", bands: i % 4, ornament: (["none", "dot", "star", "leaf"] as const)[i % 4] }),
      cover: cover({ art, palette, layout }),
      chapters:
        theme === "picture-book"
          ? [sampleChapter("Chapter title", `art:${art}:${palette}`, "full")]
          : [
              sampleChapter("First chapter title", `art:${art}:${palette}`, i % 2 ? "right" : "center", theme === "magazine"),
              sampleChapter("Second chapter title", `art:${art}:${palette}`, "wide"),
            ],
    })
  ),
  book({
    id: "sample-draft",
    slug: "sample-draft",
    title: "Sample Draft",
    shelfId: "s-travel",
    description: "An example of a draft. Drafts never appear on the public shelves.",
    theme: "novel",
    status: "draft",
    visibility: "private",
    spine: spine({ color: "#A3A9AE", texture: "paper", titleStyle: "print", textColor: "#1E242A", width: 34, height: 0.85, bands: 0 }),
    cover: cover({ art: "mountain", palette: "ink" }),
    chapters: [ch("Untitled chapter", doc(p("")), "draft")],
  }),
];

export const SEED_MEDIA: MediaAsset[] = (
  [
    ["hills", "sage", "Illustrations"], ["sea", "sea", "Illustrations"], ["moon", "night", "Illustrations"],
    ["leaves", "dusk", "Illustrations"], ["window", "sage", "Illustrations"], ["city", "sea", "Illustrations"],
    ["birds", "rose", "Illustrations"], ["flower", "rose", "Illustrations"], ["teacup", "ochre", "Illustrations"],
    ["rain", "ochre", "Illustrations"], ["lighthouse", "sea", "Covers"], ["mountain", "ochre", "Covers"],
    ["paperbird", "plum", "Covers"], ["geometric", "ink", "Covers"],
  ] as const
).map(([art, pal, folder], i) => ({
  id: `m-${art}-${pal}`,
  name: `${art[0].toUpperCase()}${art.slice(1)} (${pal}).svg`,
  src: `art:${art}:${pal}`,
  kind: "svg",
  folder,
  alt: `Sample illustration: ${art}`,
  width: 400,
  height: 300,
  createdAt: T0 + i * day,
}));

export const SEED_DATA: LibraryData = {
  version: 1,
  shelves: SEED_SHELVES,
  books: SEED_BOOKS,
  folders: ["Illustrations", "Covers", "Photographs", "GIFs"],
  settings: {
    libraryName: "Books World",
    authorName: "Your Name",
    tagline: "Product designer, illustrator & storyteller",
    bio: "Write a few lines about yourself here (Studio → Settings).",
    roles: ["Product designer", "Illustrator", "Storyteller"],
    links: {
      instagram: "https://instagram.com/",
      youtube: "https://youtube.com/",
      linkedin: "https://linkedin.com/",
      portfolio: "https://example.com/",
    },
    creditLine: "This library was conceptualised, designed and built by",
  },
};
