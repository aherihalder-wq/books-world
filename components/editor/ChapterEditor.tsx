"use client";

import Highlight from "@tiptap/extension-highlight";
import TextAlign from "@tiptap/extension-text-align";
import { Color, FontFamily, FontSize, TextStyle } from "@tiptap/extension-text-style";
import { Placeholder } from "@tiptap/extensions";
import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useEffect, useRef, useState } from "react";
import { MediaPickerModal } from "@/components/studio/MediaBrowser";
import { Icon } from "@/components/ui/Icon";
import { wordCount } from "@/lib/content";
import { fileToAsset } from "@/lib/media";
import { FONT_CHOICES, HIGHLIGHTS, SIZE_CHOICES, TEXT_COLORS } from "@/lib/textStyles";
import { useLibrary } from "@/lib/store";
import type { Book, Chapter } from "@/lib/types";
import { Figure, Video } from "./nodes";
import { cleanDictation, useDictation } from "./useDictation";

export type SaveState = "saved" | "saving";

/** The text tools shared by the chapter editor and free-page text boxes. */
export function textExtensions(placeholder: string) {
  return [
    StarterKit.configure({ heading: { levels: [2, 3] }, link: { openOnClick: false, autolink: true } }),
    TextAlign.configure({ types: ["heading", "paragraph"] }),
    Placeholder.configure({ placeholder }),
    TextStyle,
    Color,
    FontFamily,
    FontSize,
    Highlight.configure({ multicolor: true }),
  ];
}

/** Puts spoken words into the text, handling "new paragraph" and capital letters. */
export function insertDictation(editor: Editor, raw: string) {
  const pieces = raw.split(/\bnew (?:paragraph|line)\b/i);
  pieces.forEach((piece, i) => {
    if (i > 0) editor.chain().focus().splitBlock().run();
    const text = cleanDictation(piece);
    if (!text) return;
    const { from } = editor.state.selection;
    const before = editor.state.doc.textBetween(Math.max(0, from - 3), from, "\n", "\n");
    let t = text;
    if (!before.trim() || /[.!?]\s*$/.test(before)) t = t.charAt(0).toUpperCase() + t.slice(1);
    if (before && !/\s$/.test(before)) t = " " + t;
    editor.chain().focus().insertContent(t).run();
  });
}

/** The writing surface for one chapter. Saves automatically half a second after you stop typing. */
export function ChapterEditor({ book, chapter, onSaveState }: { book: Book; chapter: Chapter; onSaveState: (s: SaveState) => void }) {
  const { updateChapter, addMedia } = useLibrary();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  // Upload pictures from your computer and place them in the chapter (at `pos`, or where the cursor is).
  const uploadRef = useRef<(files: File[], pos?: number) => void>(() => {});
  const [picking, setPicking] = useState(false);
  const [videoOpen, setVideoOpen] = useState(false);
  const [toast, setToast] = useState("");

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({ heading: { levels: [2, 3] }, link: { openOnClick: false, autolink: true } }),
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      TextStyle,
      Color,
      FontFamily,
      FontSize,
      Highlight.configure({ multicolor: true }),
      Placeholder.configure({ placeholder: "Begin writing, or press the microphone and speak…" }),
      Figure,
      Video,
    ],
    content: chapter.content,
    editorProps: {
      attributes: { class: "editor-prose", spellcheck: "true" },
      // Drag pictures from your computer straight onto the page to place them there
      handleDrop: (view, event, _slice, moved) => {
        const files = Array.from(event.dataTransfer?.files ?? []).filter((f) => f.type.startsWith("image/"));
        if (moved || !files.length) return false;
        event.preventDefault();
        const at = view.posAtCoords({ left: event.clientX, top: event.clientY });
        uploadRef.current(files, at?.pos);
        return true;
      },
      // …or paste a copied picture
      handlePaste: (_view, event) => {
        const files = Array.from(event.clipboardData?.files ?? []).filter((f) => f.type.startsWith("image/"));
        if (!files.length) return false;
        event.preventDefault();
        uploadRef.current(files);
        return true;
      },
    },
    onUpdate: ({ editor }) => {
      onSaveState("saving");
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => {
        updateChapter(book.id, chapter.id, { content: editor.getJSON() });
        onSaveState("saved");
      }, 500);
    },
  });

  // Save immediately when leaving the chapter
  useEffect(
    () => () => {
      if (timer.current && editor) {
        clearTimeout(timer.current);
        updateChapter(book.id, chapter.id, { content: editor.getJSON() });
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [editor]
  );

  const dictation = useDictation((raw) => {
    if (editor) insertDictation(editor, raw);
  });

  const flash = (m: string) => {
    setToast(m);
    setTimeout(() => setToast(""), 2400);
  };

  uploadRef.current = async (files, pos) => {
    if (!editor) return;
    let added = 0;
    for (const file of files) {
      try {
        const asset = addMedia(await fileToAsset(file, file.type === "image/gif" ? "GIFs" : "Illustrations"));
        const node = { type: "figure", attrs: { src: `media:${asset.id}`, alt: asset.alt, width: 70, align: "center" } };
        if (typeof pos === "number") editor.chain().focus().insertContentAt(pos, node).run();
        else editor.chain().focus().insertContent(node).run();
        added++;
      } catch (err) {
        flash(err instanceof Error ? err.message : "That picture couldn’t be added.");
      }
    }
    if (added) flash(`${added === 1 ? "Picture" : `${added} pictures`} added. Click to resize, align, frame or caption.`);
  };

  if (!editor) return <div className="editor-loading" />;

  return (
    <div className="chapter-editor">
      <Toolbar
        editor={editor}
        onImage={() => setPicking(true)}
        onUpload={() => fileInput.current?.click()}
        onVideo={() => setVideoOpen(true)}
        dictation={dictation}
      />
      {(dictation.listening || dictation.error) && (
        <div className={`dictation-bar ${dictation.error ? "is-error" : ""}`} role="status">
          {dictation.error ? (
            <>
              <span>{dictation.error}</span>
              <button className="btn btn-ghost btn-sm" onClick={dictation.clearError}>Dismiss</button>
            </>
          ) : (
            <>
              <span className="rec-dot" /> <strong>Listening…</strong>
              <span className="dictation-interim">{dictation.interim || "Speak naturally. Say “new paragraph”, “comma” or “full stop”."}</span>
              <button className="btn btn-sm" onClick={dictation.stop}>Stop</button>
            </>
          )}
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
          if (files.length) uploadRef.current(files);
        }}
      />
      <div className={`editor-page theme-${book.theme}`}>
        <EditorContent editor={editor} />
      </div>
      <WordCount editor={editor} />

      {picking && (
        <MediaPickerModal
          title="Insert an illustration"
          onClose={() => setPicking(false)}
          onPick={(a) => {
            editor.chain().focus().insertContent({ type: "figure", attrs: { src: `media:${a.id}`, alt: a.alt, width: 70, align: "center" } }).run();
            setPicking(false);
            flash("Image added. Click it to resize, align or frame it.");
          }}
        />
      )}
      {videoOpen && (
        <VideoDialog
          onClose={() => setVideoOpen(false)}
          onInsert={(src, caption) => {
            editor.chain().focus().insertContent({ type: "video", attrs: { src, caption } }).run();
            setVideoOpen(false);
          }}
        />
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}

function WordCount({ editor }: { editor: Editor }) {
  const words = useEditorState({ editor, selector: ({ editor }) => wordCount(editor.getJSON()) });
  return <div className="editor-count">{words.toLocaleString()} words · about {Math.max(1, Math.round(words / 220))} min read</div>;
}

export function Toolbar({
  editor,
  onImage,
  onUpload,
  onVideo,
  dictation,
}: {
  editor: Editor;
  onImage?: () => void;
  onUpload?: () => void;
  onVideo?: () => void;
  dictation?: ReturnType<typeof useDictation>;
}) {
  const s = useEditorState({
    editor,
    selector: ({ editor: e }) => {
      const ts = e.getAttributes("textStyle");
      return {
        bold: e.isActive("bold"),
        italic: e.isActive("italic"),
        underline: e.isActive("underline"),
        strike: e.isActive("strike"),
        quote: e.isActive("blockquote"),
        ul: e.isActive("bulletList"),
        ol: e.isActive("orderedList"),
        h2: e.isActive("heading", { level: 2 }),
        h3: e.isActive("heading", { level: 3 }),
        left: e.isActive({ textAlign: "left" }),
        center: e.isActive({ textAlign: "center" }),
        right: e.isActive({ textAlign: "right" }),
        justify: e.isActive({ textAlign: "justify" }),
        font: (ts.fontFamily as string | undefined) ?? "",
        size: (ts.fontSize as string | undefined) ?? "",
        color: (ts.color as string | undefined) ?? "",
        highlight: (e.getAttributes("highlight").color as string | undefined) ?? "",
        canUndo: e.can().undo(),
        canRedo: e.can().redo(),
      };
    },
  });
  const [pop, setPop] = useState<"" | "color" | "highlight">("");
  const c = () => editor.chain().focus();
  const style = s.h2 ? "h2" : s.h3 ? "h3" : "p";

  // Close the colour pop-overs when clicking elsewhere
  useEffect(() => {
    if (!pop) return;
    const close = (e: MouseEvent) => {
      if (!(e.target as HTMLElement).closest(".tb-pop-wrap")) setPop("");
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [pop]);

  const B = ({ on, label, icon, active, disabled }: { on: () => void; label: string; icon: string; active?: boolean; disabled?: boolean }) => (
    <button type="button" className="tb-btn" onClick={on} aria-label={label} title={label} aria-pressed={active} disabled={disabled}>
      <Icon name={icon} size={17} />
    </button>
  );

  const fontKnown = FONT_CHOICES.some((f) => f.value === s.font);
  const sizeKnown = SIZE_CHOICES.some((f) => f.value === s.size);

  return (
    <div className="toolbar" role="toolbar" aria-label="Formatting">
      {/* Row 1: the words themselves */}
      <div className="tb-row">
        <B on={() => c().undo().run()} label="Undo" icon="undo" disabled={!s.canUndo} />
        <B on={() => c().redo().run()} label="Redo" icon="redo" disabled={!s.canRedo} />
        <span className="tb-sep" />
        <select
          className="tb-select"
          value={style}
          aria-label="Paragraph style"
          title="Paragraph style"
          onChange={(e) => {
            const v = e.target.value;
            if (v === "p") c().setParagraph().run();
            else c().toggleHeading({ level: v === "h2" ? 2 : 3 }).run();
          }}
        >
          <option value="p">Body text</option>
          <option value="h2">Heading</option>
          <option value="h3">Small heading</option>
        </select>
        <select
          className="tb-select tb-font"
          value={fontKnown ? s.font : "__custom"}
          aria-label="Font"
          title="Font"
          style={{ fontFamily: s.font || undefined }}
          onChange={(e) => {
            const v = e.target.value;
            if (!v) c().unsetFontFamily().run();
            else c().setFontFamily(v).run();
          }}
        >
          {!fontKnown && <option value="__custom">Custom font</option>}
          {FONT_CHOICES.map((f) => (
            <option key={f.label} value={f.value} style={{ fontFamily: f.value || "var(--font-reading)" }}>
              {f.label}
            </option>
          ))}
        </select>
        <select
          className="tb-select tb-size"
          value={sizeKnown ? s.size : "__custom"}
          aria-label="Text size"
          title="Text size"
          onChange={(e) => {
            const v = e.target.value;
            if (!v) c().unsetFontSize().run();
            else c().setFontSize(v).run();
          }}
        >
          {!sizeKnown && <option value="__custom">Custom size</option>}
          {SIZE_CHOICES.map((f) => (
            <option key={f.label} value={f.value}>
              {f.label}
            </option>
          ))}
        </select>
        <span className="tb-sep" />
        <B on={() => c().toggleBold().run()} label="Bold" icon="bold" active={s.bold} />
        <B on={() => c().toggleItalic().run()} label="Italic" icon="italic" active={s.italic} />
        <B on={() => c().toggleUnderline().run()} label="Underline" icon="underline" active={s.underline} />
        <B on={() => c().toggleStrike().run()} label="Strikethrough" icon="strike" active={s.strike} />
        <span className="tb-sep" />

        <div className="tb-pop-wrap">
          <button
            type="button"
            className="tb-btn tb-color"
            title="Text colour"
            aria-label="Text colour"
            aria-expanded={pop === "color"}
            onClick={() => setPop(pop === "color" ? "" : "color")}
          >
            <span className="tb-a">A</span>
            <span className="tb-color-bar" style={{ background: s.color || "var(--ink)" }} />
          </button>
          {pop === "color" && (
            <div className="tb-pop" role="dialog" aria-label="Text colour">
              <p className="tb-pop-title">Text colour</p>
              <div className="swatches">
                {TEXT_COLORS.map((col) => (
                  <button
                    key={col.value}
                    type="button"
                    className="swatch"
                    style={{ background: col.value }}
                    title={col.label}
                    aria-label={col.label}
                    aria-pressed={s.color.toLowerCase() === col.value}
                    onClick={() => {
                      c().setColor(col.value).run();
                      setPop("");
                    }}
                  />
                ))}
              </div>
              <div className="tb-pop-foot">
                <label className="custom-color">
                  <input
                    type="color"
                    value={/^#[0-9a-f]{6}$/i.test(s.color) ? s.color : "#2a241f"}
                    onChange={(e) => c().setColor(e.target.value).run()}
                  />
                  Any colour…
                </label>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => { c().unsetColor().run(); setPop(""); }}>
                  Default
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="tb-pop-wrap">
          <button
            type="button"
            className="tb-btn tb-color"
            title="Highlight"
            aria-label="Highlight"
            aria-expanded={pop === "highlight"}
            onClick={() => setPop(pop === "highlight" ? "" : "highlight")}
          >
            <Icon name="highlight" size={16} />
            <span className="tb-color-bar" style={{ background: s.highlight || "#f6e7a8" }} />
          </button>
          {pop === "highlight" && (
            <div className="tb-pop" role="dialog" aria-label="Highlight colour">
              <p className="tb-pop-title">Highlight</p>
              <div className="swatches">
                {HIGHLIGHTS.map((col) => (
                  <button
                    key={col.value}
                    type="button"
                    className="swatch"
                    style={{ background: col.value }}
                    title={col.label}
                    aria-label={col.label}
                    aria-pressed={s.highlight.toLowerCase() === col.value}
                    onClick={() => {
                      c().setHighlight({ color: col.value }).run();
                      setPop("");
                    }}
                  />
                ))}
              </div>
              <div className="tb-pop-foot">
                <label className="custom-color">
                  <input
                    type="color"
                    value={/^#[0-9a-f]{6}$/i.test(s.highlight) ? s.highlight : "#f6e7a8"}
                    onChange={(e) => c().setHighlight({ color: e.target.value }).run()}
                  />
                  Any colour…
                </label>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => { c().unsetHighlight().run(); setPop(""); }}>
                  None
                </button>
              </div>
            </div>
          )}
        </div>
        <B on={() => c().unsetAllMarks().run()} label="Clear text formatting" icon="eraser" />
      </div>

      {/* Row 2: layout, pictures, video and voice */}
      <div className="tb-row">
        <B on={() => c().toggleBlockquote().run()} label="Quote" icon="quote" active={s.quote} />
        <B on={() => c().toggleBulletList().run()} label="Bulleted list" icon="ul" active={s.ul} />
        <B on={() => c().toggleOrderedList().run()} label="Numbered list" icon="ol" active={s.ol} />
        <B on={() => c().setHorizontalRule().run()} label="Ornamental divider" icon="divider" />
        <span className="tb-sep" />
        <B on={() => c().setTextAlign("left").run()} label="Align left" icon="alignLeft" active={s.left} />
        <B on={() => c().setTextAlign("center").run()} label="Centre" icon="alignCenter" active={s.center} />
        <B on={() => c().setTextAlign("right").run()} label="Align right" icon="alignRight" active={s.right} />
        {onUpload && <span className="tb-sep" />}
        {onUpload && <button type="button" className="tb-btn tb-labeled tb-accent" onClick={onUpload} title="Upload pictures from your computer (or drag them onto the page)">
          <Icon name="upload" size={17} /> Upload picture
        </button>}
        {onImage && <button type="button" className="tb-btn tb-labeled" onClick={onImage} title="Place a picture from your library">
          <Icon name="image" size={17} /> From library
        </button>}
        {onVideo && <button type="button" className="tb-btn tb-labeled" onClick={onVideo} title="Embed a video">
          <Icon name="video" size={17} /> Video
        </button>}
        <span className="tb-grow" />
        {dictation && <button
          type="button"
          className={`tb-mic ${dictation.listening ? "is-on" : ""}`}
          onClick={dictation.toggle}
          aria-pressed={dictation.listening}
          title={dictation.supported ? "Speak to write" : "Voice typing needs Chrome or Edge"}
        >
          <Icon name="mic" size={17} /> {dictation.listening ? "Stop" : "Dictate"}
        </button>}
      </div>
    </div>
  );
}

function VideoDialog({ onClose, onInsert }: { onClose: () => void; onInsert: (src: string, caption: string) => void }) {
  const [url, setUrl] = useState("");
  const [caption, setCaption] = useState("");
  const valid = /^https?:\/\/\S+$/.test(url.trim());
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <form
        className="modal modal-sm"
        onClick={(e) => e.stopPropagation()}
        onSubmit={(e) => {
          e.preventDefault();
          if (valid) onInsert(url.trim(), caption.trim());
        }}
      >
        <div className="modal-head">
          <h2>Embed a video</h2>
          <button type="button" className="btn btn-ghost btn-icon btn-sm" onClick={onClose} aria-label="Close"><Icon name="close" size={16} /></button>
        </div>
        <div className="modal-body form-grid">
          <label className="field">
            <span>Video link</span>
            <input className="input" autoFocus value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://www.youtube.com/watch?v=… or a Vimeo / .mp4 link" />
          </label>
          <label className="field">
            <span>Caption (optional)</span>
            <input className="input" value={caption} onChange={(e) => setCaption(e.target.value)} />
          </label>
          <p className="hint">Uploading video files directly will come with cloud storage. For now, upload to YouTube or Vimeo (unlisted works) and paste the link.</p>
        </div>
        <div className="modal-foot">
          <button type="button" className="btn" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn-primary" disabled={!valid}>Insert video</button>
        </div>
      </form>
    </div>
  );
}
