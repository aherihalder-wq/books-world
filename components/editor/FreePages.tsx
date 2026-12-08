"use client";

import { EditorContent, useEditor, type Editor } from "@tiptap/react";
import { useEffect, useRef, useState } from "react";
import { MediaPickerModal } from "@/components/studio/MediaBrowser";
import { Icon } from "@/components/ui/Icon";
import { resolveSrc, uid } from "@/lib/content";
import { newPage, pagesToDoc, PAGE_RATIO, textItem } from "@/lib/freePages";
import { fileToAsset } from "@/lib/media";
import { useLibrary } from "@/lib/store";
import type { Book, Chapter, FreeItem, FreePage, MediaAsset } from "@/lib/types";
import { insertDictation, textExtensions, Toolbar, type SaveState } from "./ChapterEditor";
import { useDictation } from "./useDictation";

type Sel = { page: string; item: string } | null;

/**
 * Free pages: every page is a blank sheet. Add text boxes and pictures,
 * then drag them anywhere, resize, tilt and layer them.
 */
export function FreePagesEditor({ book, chapter, onSaveState }: { book: Book; chapter: Chapter; onSaveState: (s: SaveState) => void }) {
  const { updateChapter, addMedia, media } = useLibrary();
  const [pages, setPages] = useState<FreePage[]>(() => (chapter.pages?.length ? chapter.pages : [newPage()]));
  const latest = useRef(pages);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [sel, setSel] = useState<Sel>(null);
  const [activeText, setActiveText] = useState<{ id: string; editor: Editor } | null>(null);
  const [currentPage, setCurrentPage] = useState(pages[0].id);
  const [picking, setPicking] = useState(false);
  const [newText, setNewText] = useState<string | null>(null);
  const [toast, setToast] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);
  const dropAt = useRef<{ page: string; x: number; y: number } | null>(null);

  const flash = (m: string) => {
    setToast(m);
    setTimeout(() => setToast(""), 2600);
  };

  const save = (next: FreePage[]) => {
    latest.current = next;
    setPages(next);
    onSaveState("saving");
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      timer.current = null;
      updateChapter(book.id, chapter.id, { pages: next, content: pagesToDoc(next) });
      onSaveState("saved");
    }, 450);
  };
  const update = (fn: (p: FreePage[]) => FreePage[]) => save(fn(latest.current));

  // Save straight away when leaving the chapter
  useEffect(
    () => () => {
      if (timer.current) {
        clearTimeout(timer.current);
        updateChapter(book.id, chapter.id, { pages: latest.current, content: pagesToDoc(latest.current) });
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const updateItem = (pageId: string, itemId: string, patch: Partial<FreeItem>) =>
    update((ps) => ps.map((p) => (p.id !== pageId ? p : { ...p, items: p.items.map((i) => (i.id === itemId ? { ...i, ...patch } : i)) })));

  const addItem = (pageId: string, item: FreeItem) => {
    update((ps) =>
      ps.map((p) => {
        if (p.id !== pageId) return p;
        const top = Math.max(0, ...p.items.map((i) => i.z));
        return { ...p, items: [...p.items, { ...item, z: top + 1 }] };
      })
    );
    setSel({ page: pageId, item: item.id });
    setCurrentPage(pageId);
  };

  const deleteItem = (pageId: string, itemId: string) => {
    update((ps) => ps.map((p) => (p.id !== pageId ? p : { ...p, items: p.items.filter((i) => i.id !== itemId) })));
    setSel(null);
    if (activeText?.id === itemId) setActiveText(null);
  };

  const layer = (pageId: string, itemId: string, dir: 1 | -1) =>
    update((ps) =>
      ps.map((p) => {
        if (p.id !== pageId) return p;
        const zs = p.items.map((i) => i.z);
        const z = dir === 1 ? Math.max(...zs) + 1 : Math.min(...zs) - 1;
        return { ...p, items: p.items.map((i) => (i.id === itemId ? { ...i, z } : i)) };
      })
    );

  const addText = (pageId = currentPage, x = 20, y = 12) => {
    const t = textItem(x, y, undefined, 60);
    setNewText(t.id);
    addItem(pageId, t);
  };

  /** Places a picture on a page, sized to its own shape. */
  const placeImage = (asset: Pick<MediaAsset, "id" | "alt"> & { src?: string }, pageId = currentPage, at?: { x: number; y: number }) => {
    const src = asset.src ?? `media:${asset.id}`;
    const img = new Image();
    const finish = (ratio: number) => {
      const w = 50;
      const h = Math.min(90, w * ratio * PAGE_RATIO);
      const x = at ? Math.min(100 - w, Math.max(0, at.x - w / 2)) : 25;
      const y = at ? Math.min(100 - h, Math.max(0, at.y - h / 2)) : 20;
      addItem(pageId, { id: uid(), kind: "image", x, y, w, h, z: 1, src, alt: asset.alt ?? "", frame: "none" });
    };
    img.onload = () => finish(img.naturalWidth ? img.naturalHeight / img.naturalWidth : 1);
    img.onerror = () => finish(1);
    img.src = resolveSrc(src, latestMedia.current);
  };
  const latestMedia = useRef(media);
  latestMedia.current = media;

  const upload = async (files: File[], pageId = currentPage, at?: { x: number; y: number }) => {
    let added = 0;
    for (const file of files) {
      try {
        const asset = addMedia(await fileToAsset(file, file.type === "image/gif" ? "GIFs" : "Illustrations"));
        latestMedia.current = [asset, ...latestMedia.current];
        placeImage(asset, pageId, at && { x: at.x + added * 4, y: at.y + added * 4 });
        added++;
      } catch (err) {
        flash(err instanceof Error ? err.message : "That picture couldn’t be added.");
      }
    }
    if (added) flash("Picture placed. Drag it anywhere, pull the corner to resize.");
  };

  const addPage = () => {
    const p = newPage();
    update((ps) => {
      const i = ps.findIndex((x) => x.id === currentPage);
      const next = [...ps];
      next.splice(i + 1, 0, p);
      return next;
    });
    setCurrentPage(p.id);
    setSel(null);
    setTimeout(() => document.getElementById(`free-page-${p.id}`)?.scrollIntoView({ behavior: "smooth", block: "center" }), 50);
  };

  const deletePage = (pageId: string) => {
    if (latest.current.length === 1) return flash("A chapter needs at least one page.");
    const page = latest.current.find((p) => p.id === pageId);
    if (page?.items.length && !window.confirm("Delete this page and everything on it?")) return;
    update((ps) => ps.filter((p) => p.id !== pageId));
    setSel(null);
    setCurrentPage(latest.current[0].id);
  };

  const movePage = (pageId: string, dir: -1 | 1) =>
    update((ps) => {
      const i = ps.findIndex((p) => p.id === pageId);
      const j = i + dir;
      if (j < 0 || j >= ps.length) return ps;
      const next = [...ps];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });

  // Delete key removes a selected picture (text boxes keep Delete for their text)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!sel || (e.key !== "Delete" && e.key !== "Backspace")) return;
      const t = e.target as HTMLElement;
      if (t.closest("input, textarea, [contenteditable='true']")) return;
      const item = latest.current.find((p) => p.id === sel.page)?.items.find((i) => i.id === sel.item);
      if (item) {
        e.preventDefault();
        deleteItem(sel.page, sel.item);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sel]);

  const dictation = useDictation((raw) => {
    if (activeText) insertDictation(activeText.editor, raw);
    else flash("Click inside a text box first, then dictate.");
  });

  return (
    <div className="free-editor">
      <div className="toolbar free-tools" role="toolbar" aria-label="Place things on the page">
        <div className="tb-row">
          <button type="button" className="tb-btn tb-labeled tb-accent" onClick={() => addText()} title="Add a text box (or double-click anywhere on a page)">
            <Icon name="plus" size={16} /> Text box
          </button>
          <button type="button" className="tb-btn tb-labeled tb-accent" onClick={() => { dropAt.current = null; fileInput.current?.click(); }} title="Upload pictures (or drag them onto a page)">
            <Icon name="upload" size={16} /> Upload picture
          </button>
          <button type="button" className="tb-btn tb-labeled" onClick={() => setPicking(true)}>
            <Icon name="image" size={16} /> From library
          </button>
          <span className="tb-sep" />
          <button type="button" className="tb-btn tb-labeled" onClick={addPage}>
            <Icon name="book" size={16} /> Add page
          </button>
          <span className="tb-grow" />
          <button
            type="button"
            className={`tb-mic ${dictation.listening ? "is-on" : ""}`}
            onClick={dictation.toggle}
            aria-pressed={dictation.listening}
            title={dictation.supported ? "Speak into the selected text box" : "Voice typing needs Chrome or Edge"}
          >
            <Icon name="mic" size={17} /> {dictation.listening ? "Stop" : "Dictate"}
          </button>
        </div>
        {activeText ? (
          <Toolbar key={activeText.id} editor={activeText.editor} />
        ) : (
          <p className="free-hint">Click a text box to change its font, size and colour. Double-click an empty spot on a page to write there.</p>
        )}
      </div>

      {dictation.listening && (
        <div className="dictation-bar" role="status">
          <span className="rec-dot" /> <strong>Listening…</strong>
          <span className="dictation-interim">{dictation.interim || "Speak into the text box you last clicked."}</span>
          <button className="btn btn-sm" onClick={dictation.stop}>Stop</button>
        </div>
      )}

      <input
        ref={fileInput}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml"
        multiple
        hidden
        onChange={(e) => {
          const files = Array.from(e.target.files ?? []);
          e.target.value = "";
          if (files.length) upload(files, dropAt.current?.page ?? currentPage, dropAt.current ?? undefined);
        }}
      />

      <div className="free-pages">
        {pages.map((page, pi) => (
          <div key={page.id} className={`free-page-wrap ${currentPage === page.id ? "is-current" : ""}`} id={`free-page-${page.id}`}>
            <div className="free-page-bar">
              <span>Page {pi + 1}</span>
              <span className="tb-grow" />
              <button className="btn btn-ghost btn-icon btn-sm" onClick={() => movePage(page.id, -1)} disabled={pi === 0} aria-label="Move page up"><Icon name="up" size={14} /></button>
              <button className="btn btn-ghost btn-icon btn-sm" onClick={() => movePage(page.id, 1)} disabled={pi === pages.length - 1} aria-label="Move page down"><Icon name="down" size={14} /></button>
              <button className="btn btn-ghost btn-icon btn-sm btn-danger" onClick={() => deletePage(page.id)} aria-label="Delete page"><Icon name="trash" size={14} /></button>
            </div>
            <PageCanvas
              page={page}
              focusId={newText}
              theme={book.theme}
              media={media}
              selected={sel?.page === page.id ? sel.item : null}
              onSelect={(item) => {
                setSel(item ? { page: page.id, item } : null);
                setCurrentPage(page.id);
              }}
              onAddText={(x, y) => addText(page.id, x, y)}
              onDropFiles={(files, at) => upload(files, page.id, at)}
              onChange={(itemId, patch) => updateItem(page.id, itemId, patch)}
              onDelete={(itemId) => deleteItem(page.id, itemId)}
              onLayer={(itemId, dir) => layer(page.id, itemId, dir)}
              onTextFocus={(id, editor) => {
                setActiveText({ id, editor });
                setSel({ page: page.id, item: id });
                setCurrentPage(page.id);
              }}
            />
          </div>
        ))}
        <button className="free-add-page" onClick={addPage}>
          <Icon name="plus" size={18} /> Add another page
        </button>
      </div>

      {picking && (
        <MediaPickerModal
          title="Place a picture"
          onClose={() => setPicking(false)}
          onPick={(a) => {
            placeImage(a);
            setPicking(false);
            flash("Picture placed. Drag it anywhere, pull the corner to resize.");
          }}
        />
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}

/* ---------- One page ---------- */

function PageCanvas({
  page,
  focusId,
  theme,
  media,
  selected,
  onSelect,
  onAddText,
  onDropFiles,
  onChange,
  onDelete,
  onLayer,
  onTextFocus,
}: {
  page: FreePage;
  focusId: string | null;
  theme: string;
  media: MediaAsset[];
  selected: string | null;
  onSelect: (item: string | null) => void;
  onAddText: (x: number, y: number) => void;
  onDropFiles: (files: File[], at: { x: number; y: number }) => void;
  onChange: (itemId: string, patch: Partial<FreeItem>) => void;
  onDelete: (itemId: string) => void;
  onLayer: (itemId: string, dir: 1 | -1) => void;
  onTextFocus: (id: string, editor: Editor) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [dragOver, setDragOver] = useState(false);

  const pct = (clientX: number, clientY: number) => {
    const r = ref.current!.getBoundingClientRect();
    return { x: ((clientX - r.left) / r.width) * 100, y: ((clientY - r.top) / r.height) * 100 };
  };

  return (
    <div
      ref={ref}
      className={`free-page free-page--edit theme-${theme} ${dragOver ? "is-drop" : ""}`}
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) onSelect(null);
      }}
      onDoubleClick={(e) => {
        if (e.target !== e.currentTarget) return;
        const { x, y } = pct(e.clientX, e.clientY);
        onAddText(Math.min(Math.max(0, x - 5), 60), Math.min(Math.max(0, y - 2), 92));
      }}
      onDragOver={(e) => {
        if (Array.from(e.dataTransfer.items).some((i) => i.kind === "file")) {
          e.preventDefault();
          setDragOver(true);
        }
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(e) => {
        const files = Array.from(e.dataTransfer.files).filter((f) => f.type.startsWith("image/"));
        setDragOver(false);
        if (!files.length) return;
        e.preventDefault();
        onDropFiles(files, pct(e.clientX, e.clientY));
      }}
    >
      {!page.items.length && (
        <div className="free-empty" aria-hidden>
          Double-click anywhere to write here,
          <br />
          or drop pictures onto the page.
        </div>
      )}
      {page.items.map((item) => (
        <PlacedItem
          key={item.id}
          item={item}
          autoFocus={item.id === focusId}
          media={media}
          pageRef={ref}
          selected={selected === item.id}
          onSelect={() => onSelect(item.id)}
          onChange={(patch) => onChange(item.id, patch)}
          onDelete={() => onDelete(item.id)}
          onLayer={(dir) => onLayer(item.id, dir)}
          onTextFocus={(editor) => onTextFocus(item.id, editor)}
        />
      ))}
    </div>
  );
}

/* ---------- A text box or picture on the page ---------- */

const FRAMES: { value: NonNullable<FreeItem["frame"]>; label: string }[] = [
  { value: "none", label: "No frame" },
  { value: "border", label: "Thin border" },
  { value: "polaroid", label: "Polaroid" },
  { value: "tape", label: "Taped" },
];

function PlacedItem({
  item,
  autoFocus,
  media,
  pageRef,
  selected,
  onSelect,
  onChange,
  onDelete,
  onLayer,
  onTextFocus,
}: {
  item: FreeItem;
  autoFocus: boolean;
  media: MediaAsset[];
  pageRef: React.RefObject<HTMLDivElement | null>;
  selected: boolean;
  onSelect: () => void;
  onChange: (patch: Partial<FreeItem>) => void;
  onDelete: () => void;
  onLayer: (dir: 1 | -1) => void;
  onTextFocus: (editor: Editor) => void;
}) {
  // While dragging we move a local copy, and save once you let go.
  const [live, setLive] = useState<Partial<FreeItem> | null>(null);
  const box = { ...item, ...live };

  const startDrag = (e: React.PointerEvent, mode: "move" | "resize") => {
    if (e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    onSelect();
    const page = pageRef.current!.getBoundingClientRect();
    const start = { x: e.clientX, y: e.clientY, item: { ...item } };
    let last: Partial<FreeItem> = {};
    const move = (ev: PointerEvent) => {
      const dx = ((ev.clientX - start.x) / page.width) * 100;
      const dy = ((ev.clientY - start.y) / page.height) * 100;
      if (mode === "move") {
        last = {
          x: Math.min(100 - 4, Math.max(-start.item.w + 4, start.item.x + dx)),
          y: Math.min(100 - 3, Math.max(-3, start.item.y + dy)),
        };
      } else {
        const w = Math.min(100, Math.max(8, start.item.w + dx));
        // pictures keep their shape; text boxes only get wider or narrower
        last = item.kind === "image" ? { w, h: (start.item.h / start.item.w) * w } : { w };
      }
      setLive(last);
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      if (Object.keys(last).length) onChange(last);
      setLive(null);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  const style: React.CSSProperties = {
    left: `${box.x}%`,
    top: `${box.y}%`,
    width: `${box.w}%`,
    height: item.kind === "image" ? `${box.h}%` : undefined,
    zIndex: box.z,
    transform: box.rotate ? `rotate(${box.rotate}deg)` : undefined,
  };

  return (
    <div
      className={`placed placed--${item.kind} ${selected ? "is-selected" : ""} ${live ? "is-dragging" : ""}`}
      style={style}
      onPointerDown={(e) => {
        e.stopPropagation();
        if (item.kind === "image") startDrag(e, "move");
        else onSelect();
      }}
    >
      {item.kind === "image" ? (
        <div className={`free-img frame-${item.frame ?? "none"}`}>
          <img src={resolveSrc(item.src ?? "", media)} alt={item.alt ?? ""} draggable={false} />
        </div>
      ) : (
        <TextBox item={item} autoFocus={autoFocus} onChange={(content) => onChange({ content })} onFocus={onTextFocus} />
      )}

      {/* Handles */}
      <button type="button" className="placed-move" onPointerDown={(e) => startDrag(e, "move")} aria-label="Drag to move" title="Drag to move">
        <Icon name="grip" size={13} />
      </button>
      <span className="placed-resize" onPointerDown={(e) => startDrag(e, "resize")} title="Drag to resize" aria-hidden />

      {selected && !live && (
        <div className="placed-tools" onPointerDown={(e) => e.stopPropagation()}>
          {item.kind === "image" && (
            <select className="tb-select" value={item.frame ?? "none"} onChange={(e) => onChange({ frame: e.target.value as FreeItem["frame"] })} aria-label="Frame">
              {FRAMES.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
            </select>
          )}
          <button type="button" className="tb-btn" title="Tilt left" aria-label="Tilt left" onClick={() => onChange({ rotate: (item.rotate ?? 0) - 3 })}>↺</button>
          <button type="button" className="tb-btn" title="Tilt right" aria-label="Tilt right" onClick={() => onChange({ rotate: (item.rotate ?? 0) + 3 })}>↻</button>
          <button type="button" className="tb-btn" title="Bring to front" aria-label="Bring to front" onClick={() => onLayer(1)}><Icon name="up" size={15} /></button>
          <button type="button" className="tb-btn" title="Send to back" aria-label="Send to back" onClick={() => onLayer(-1)}><Icon name="down" size={15} /></button>
          <button type="button" className="tb-btn tb-danger" title="Delete" aria-label="Delete" onClick={onDelete}><Icon name="trash" size={15} /></button>
        </div>
      )}
    </div>
  );
}

function TextBox({ item, autoFocus, onChange, onFocus }: { item: FreeItem; autoFocus: boolean; onChange: (c: FreeItem["content"]) => void; onFocus: (editor: Editor) => void }) {
  const changeRef = useRef(onChange);
  changeRef.current = onChange;
  const focusRef = useRef(onFocus);
  focusRef.current = onFocus;

  const editor = useEditor({
    immediatelyRender: false,
    extensions: textExtensions("Write here…"),
    content: item.content ?? "",
    editorProps: { attributes: { class: "free-text-prose", spellcheck: "true" } },
    onUpdate: ({ editor }) => changeRef.current(editor.getJSON()),
    onFocus: ({ editor }) => focusRef.current(editor),
  });

  // A brand-new box gets the cursor straight away
  useEffect(() => {
    if (editor && autoFocus) editor.commands.focus("end");
  }, [editor, autoFocus]);

  return <EditorContent editor={editor} className="free-text" />;
}
