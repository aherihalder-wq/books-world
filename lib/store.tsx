"use client";

/**
 * The library's data store.
 *
 * For now everything is saved in your browser (localStorage), so the site works with no
 * backend. When we connect Supabase (Phase 3 in docs/ARCHITECTURE.md), only this file
 * needs to change: the components call the same functions.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { JSONContent } from "@tiptap/react";
import { slugify, uid } from "./content";
import { BASE_PATH, getKey, IS_STATIC_SITE, type PublishedLibrary } from "./publish";
import { SEED_DATA, SEED_MEDIA } from "./seed";
import type { Book, Chapter, LibraryData, MediaAsset, Shelf, SiteSettings } from "./types";

const DATA_KEY = "books-world:library:v1";
const MEDIA_KEY = "books-world:media:v1";

interface LibraryApi {
  ready: boolean;
  data: LibraryData;
  media: MediaAsset[];
  /** True for visitors to the live website: they can only read. */
  readOnly: boolean;
  saveError: string | null;

  createBook(input?: Partial<Book>): Book;
  updateBook(id: string, patch: Partial<Book>): void;
  deleteBook(id: string): void;
  publishBook(id: string, publish: boolean): void;

  addChapter(bookId: string, title?: string): Chapter;
  updateChapter(bookId: string, chapterId: string, patch: Partial<Chapter>): void;
  deleteChapter(bookId: string, chapterId: string): void;
  moveChapter(bookId: string, from: number, to: number): void;

  addShelf(name: string): Shelf;
  updateShelf(id: string, patch: Partial<Shelf>): void;
  deleteShelf(id: string): boolean;
  moveShelf(from: number, to: number): void;

  updateSettings(patch: Partial<SiteSettings>): void;

  addMedia(asset: Omit<MediaAsset, "id" | "createdAt">): MediaAsset;
  updateMedia(id: string, patch: Partial<MediaAsset>): void;
  deleteMedia(id: string): void;
  addFolder(name: string): void;

  resetToSample(): void;
  /** Deletes the placeholder "Sample Book" entries, keeping everything you created. */
  removeSamples(): void;
}

const Ctx = createContext<LibraryApi | null>(null);

export function useLibrary(): LibraryApi {
  const v = useContext(Ctx);
  if (!v) throw new Error("useLibrary must be used inside <LibraryProvider>");
  return v;
}

function uniqueSlug(title: string, books: Book[], selfId?: string) {
  const base = slugify(title);
  let s = base;
  let i = 2;
  while (books.some((b) => b.slug === s && b.id !== selfId)) s = `${base}-${i++}`;
  return s;
}

export function LibraryProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<LibraryData>(SEED_DATA);
  const [media, setMedia] = useState<MediaAsset[]>(SEED_MEDIA);
  const [ready, setReady] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Visitors to the live website only read: they see what you published, and nothing is saved for them.
  const [readOnly, setReadOnly] = useState(false);

  // Load the library once, in the browser.
  useEffect(() => {
    let cancelled = false;
    const loadPublished = async (): Promise<boolean> => {
      try {
        const res = await fetch(`${BASE_PATH}/library.json`, { cache: "no-store" });
        if (!res.ok) return false;
        const lib = (await res.json()) as PublishedLibrary;
        if (cancelled || lib?.version !== 1) return false;
        setData(lib.data);
        setMedia(lib.media);
        return true;
      } catch {
        return false;
      }
    };
    (async () => {
      let local = false;
      try {
        const raw = localStorage.getItem(DATA_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as LibraryData;
          if (parsed?.version === 1) {
            local = true;
            if (!(IS_STATIC_SITE && !getKey())) setData(parsed);
          }
        }
        const rawMedia = localStorage.getItem(MEDIA_KEY);
        if (rawMedia && !(IS_STATIC_SITE && !getKey())) setMedia(JSON.parse(rawMedia));
      } catch {
        /* corrupted storage: fall back to sample library */
      }
      if (IS_STATIC_SITE) {
        if (!getKey()) {
          // A visitor: show what has been published
          setReadOnly(true);
          await loadPublished();
        } else if (!local) {
          // You, on a new device: start from what you have published
          await loadPublished();
        }
      }
      if (!cancelled) setReady(true);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Save on every change, but only once the saved library has been loaded:
  // otherwise the sample library would overwrite your work on page load.
  useEffect(() => {
    if (!ready || readOnly) return;
    try {
      localStorage.setItem(DATA_KEY, JSON.stringify(data));
      setSaveError(null);
    } catch {
      setSaveError("Your browser's storage is full. Remove some large images from the media library.");
    }
  }, [data, ready, readOnly]);

  useEffect(() => {
    if (!ready || readOnly) return;
    try {
      localStorage.setItem(MEDIA_KEY, JSON.stringify(media));
      setSaveError(null);
    } catch {
      setSaveError("Your browser's storage is full. That image could not be saved. Try a smaller file.");
    }
  }, [media, ready, readOnly]);

  // Keep other open tabs (e.g. a preview tab) in sync.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      try {
        if (e.key === DATA_KEY && e.newValue) setData(JSON.parse(e.newValue));
        if (e.key === MEDIA_KEY && e.newValue) setMedia(JSON.parse(e.newValue));
      } catch {}
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const mutateBook = useCallback((id: string, fn: (b: Book) => Book) => {
    setData((d) => ({ ...d, books: d.books.map((b) => (b.id === id ? { ...fn(b), updatedAt: Date.now() } : b)) }));
  }, []);

  const api = useMemo<LibraryApi>(() => ({
    ready,
    data,
    media,
    readOnly,
    saveError,

    createBook(input = {}) {
      const now = Date.now();
      const title = input.title ?? "Untitled Book";
      const palettes = ["dusk", "sea", "sage", "rose", "ochre", "plum"] as const;
      const colors = ["#6B4A33", "#2F4858", "#6E7F5E", "#A25F55", "#B4763F", "#5E4458"];
      const pick = Math.floor(Math.random() * palettes.length);
      const book: Book = {
        id: uid(),
        slug: uniqueSlug(title, data.books),
        title,
        subtitle: "",
        shelfId: data.shelves[0]?.id ?? "",
        description: "",
        authorNote: "",
        dedication: "",
        introduction: "",
        status: "draft",
        visibility: "public",
        series: "complete",
        theme: "novel",
        display: "spine",
        spine: { color: colors[pick], textColor: "#F6EEDC", texture: "cloth", titleStyle: "foil", height: 0.9, width: 42, bands: 2, ornament: "none" },
        cover: { kind: "art", art: "hills", palette: palettes[pick], layout: "classic", background: "#F3EBDD", ink: "#2B1E16" },
        chapters: [
          { id: uid(), title: "Chapter One", content: { type: "doc", content: [{ type: "paragraph" }] }, status: "draft", updatedAt: now },
        ],
        tags: [],
        createdAt: now,
        updatedAt: now,
        ...input,
      };
      setData((d) => ({ ...d, books: [book, ...d.books] }));
      return book;
    },

    updateBook(id, patch) {
      setData((d) => ({
        ...d,
        books: d.books.map((b) => {
          if (b.id !== id) return b;
          const next = { ...b, ...patch, updatedAt: Date.now() };
          if (patch.title !== undefined && b.status === "draft") next.slug = uniqueSlug(patch.title, d.books, id);
          return next;
        }),
      }));
    },

    deleteBook(id) {
      setData((d) => ({ ...d, books: d.books.filter((b) => b.id !== id) }));
    },

    publishBook(id, publish) {
      mutateBook(id, (b) => ({
        ...b,
        status: publish ? "published" : "draft",
        publishedAt: publish ? b.publishedAt ?? Date.now() : b.publishedAt,
        // Publishing a book with no published chapters publishes all of them.
        chapters: publish && !b.chapters.some((c) => c.status === "published")
          ? b.chapters.map((c) => ({ ...c, status: "published" }))
          : b.chapters,
      }));
    },

    addChapter(bookId, title) {
      const chapter: Chapter = {
        id: uid(),
        title: title ?? "New chapter",
        content: { type: "doc", content: [{ type: "paragraph" }] } as JSONContent,
        status: "draft",
        updatedAt: Date.now(),
      };
      mutateBook(bookId, (b) => ({ ...b, chapters: [...b.chapters, chapter] }));
      return chapter;
    },

    updateChapter(bookId, chapterId, patch) {
      mutateBook(bookId, (b) => ({
        ...b,
        chapters: b.chapters.map((c) => (c.id === chapterId ? { ...c, ...patch, updatedAt: Date.now() } : c)),
      }));
    },

    deleteChapter(bookId, chapterId) {
      mutateBook(bookId, (b) => ({ ...b, chapters: b.chapters.filter((c) => c.id !== chapterId) }));
    },

    moveChapter(bookId, from, to) {
      mutateBook(bookId, (b) => {
        const list = [...b.chapters];
        if (to < 0 || to >= list.length) return b;
        const [item] = list.splice(from, 1);
        list.splice(to, 0, item);
        return { ...b, chapters: list };
      });
    },

    addShelf(name) {
      const shelf: Shelf = { id: uid(), name, slug: slugify(name), description: "", order: data.shelves.length };
      setData((d) => ({ ...d, shelves: [...d.shelves, shelf] }));
      return shelf;
    },

    updateShelf(id, patch) {
      setData((d) => ({ ...d, shelves: d.shelves.map((s) => (s.id === id ? { ...s, ...patch } : s)) }));
    },

    deleteShelf(id) {
      if (data.books.some((b) => b.shelfId === id)) return false;
      setData((d) => ({ ...d, shelves: d.shelves.filter((s) => s.id !== id) }));
      return true;
    },

    moveShelf(from, to) {
      setData((d) => {
        const list = [...d.shelves].sort((a, b) => a.order - b.order);
        if (to < 0 || to >= list.length) return d;
        const [s] = list.splice(from, 1);
        list.splice(to, 0, s);
        return { ...d, shelves: list.map((x, i) => ({ ...x, order: i })) };
      });
    },

    updateSettings(patch) {
      setData((d) => ({ ...d, settings: { ...d.settings, ...patch } }));
    },

    addMedia(asset) {
      const full: MediaAsset = { ...asset, id: uid(), createdAt: Date.now() };
      setMedia((m) => [full, ...m]);
      return full;
    },

    updateMedia(id, patch) {
      setMedia((m) => m.map((x) => (x.id === id ? { ...x, ...patch } : x)));
    },

    deleteMedia(id) {
      setMedia((m) => m.filter((x) => x.id !== id));
    },

    addFolder(name) {
      setData((d) => (d.folders.includes(name) ? d : { ...d, folders: [...d.folders, name] }));
    },

    resetToSample() {
      setData(SEED_DATA);
      setMedia(SEED_MEDIA);
    },

    removeSamples() {
      setData((d) => ({ ...d, books: d.books.filter((b) => !b.id.startsWith("sample-")) }));
    },
  }), [ready, data, media, saveError, mutateBook]);

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}
