"use client";

/**
 * Custom editor blocks:
 *  - Figure: an illustration/photo/GIF you can resize (drag the side handles), align,
 *    frame, caption and move (drag the image itself to a new spot).
 *  - Video: a YouTube / Vimeo / video-file embed with a caption.
 */
import { mergeAttributes, Node, NodeViewWrapper, ReactNodeViewRenderer, type ReactNodeViewProps } from "@tiptap/react";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { MediaPickerModal } from "@/components/studio/MediaBrowser";
import { Icon } from "@/components/ui/Icon";
import { resolveSrc, videoEmbed } from "@/lib/content";
import { useLibrary } from "@/lib/store";

const ALIGNS = [
  { id: "left", label: "Float left", icon: "alignLeft" },
  { id: "center", label: "Centre", icon: "alignCenter" },
  { id: "right", label: "Float right", icon: "alignRight" },
  { id: "wide", label: "Full width", icon: "divider" },
  { id: "full", label: "Full page", icon: "image" },
] as const;

const FRAMES = [
  { id: "none", label: "No frame" },
  { id: "border", label: "Thin border" },
  { id: "polaroid", label: "Polaroid" },
  { id: "tape", label: "Taped" },
] as const;

function FigureView({ node, updateAttributes, selected, deleteNode, editor }: ReactNodeViewProps) {
  const { media } = useLibrary();
  const { src, caption, width, align, frame, alt } = node.attrs as { src: string; caption: string; width: number; align: string; frame: string; alt: string };
  const [w, setW] = useState<number>(width);
  const [picking, setPicking] = useState(false);
  const live = useRef(width);
  useEffect(() => {
    setW(width);
    live.current = width;
  }, [width]);

  const startResize = (e: React.PointerEvent, side: 1 | -1) => {
    e.preventDefault();
    e.stopPropagation();
    const startX = e.clientX;
    const startW = w;
    const total = editor.view.dom.clientWidth || 700;
    const factor = align === "center" ? 2 : 1;
    const move = (ev: PointerEvent) => {
      const next = Math.round(Math.min(100, Math.max(15, startW + (((ev.clientX - startX) * side * factor) / total) * 100)));
      live.current = next;
      setW(next);
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      updateAttributes({ width: live.current });
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  return (
    <NodeViewWrapper
      className={`fig fig--${align} frame--${frame} ${selected ? "is-selected" : ""}`}
      style={{ "--fig-w": `${align === "wide" || align === "full" ? 100 : w}%` } as React.CSSProperties}
    >
      {selected && (
        <div className="fig-toolbar" contentEditable={false}>
          {ALIGNS.map((a) => (
            <button key={a.id} type="button" title={a.label} aria-label={a.label} aria-pressed={align === a.id} onClick={() => updateAttributes({ align: a.id })}>
              <Icon name={a.icon} size={15} />
            </button>
          ))}
          <span className="fig-sep" />
          <select value={frame} onChange={(e) => updateAttributes({ frame: e.target.value })} aria-label="Frame">
            {FRAMES.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}
          </select>
          <span className="fig-size">{align === "wide" || align === "full" ? "100" : w}%</span>
          <span className="fig-sep" />
          <button type="button" title="Replace image" aria-label="Replace image" onClick={() => setPicking(true)}><Icon name="image" size={15} /></button>
          <button type="button" title="Remove image" aria-label="Remove image" onClick={() => deleteNode()}><Icon name="trash" size={15} /></button>
        </div>
      )}
      <div className="fig-media" data-drag-handle draggable>
        {src ? <img src={resolveSrc(src, media)} alt={alt} draggable={false} /> : <div className="fig-missing">Choose an image</div>}
        {align !== "wide" && align !== "full" && (
          <>
            <span className="fig-handle fig-handle--l" contentEditable={false} onPointerDown={(e) => startResize(e, -1)} title="Drag to resize" />
            <span className="fig-handle fig-handle--r" contentEditable={false} onPointerDown={(e) => startResize(e, 1)} title="Drag to resize" />
          </>
        )}
      </div>
      <input
        className="fig-caption-input"
        value={caption}
        placeholder="Add a caption…"
        onChange={(e) => updateAttributes({ caption: e.target.value })}
        aria-label="Image caption"
      />
      {picking &&
        createPortal(
          <MediaPickerModal
            title="Replace image"
            onClose={() => setPicking(false)}
            onPick={(a) => {
              updateAttributes({ src: `media:${a.id}`, alt: a.alt });
              setPicking(false);
            }}
          />,
          document.body
        )}
    </NodeViewWrapper>
  );
}

export const Figure = Node.create({
  name: "figure",
  group: "block",
  atom: true,
  draggable: true,
  selectable: true,
  addAttributes() {
    return {
      src: { default: null },
      alt: { default: "" },
      caption: { default: "" },
      width: { default: 70 },
      align: { default: "center" },
      frame: { default: "none" },
    };
  },
  parseHTML() {
    return [{ tag: "figure[data-figure]" }];
  },
  renderHTML({ HTMLAttributes }) {
    return ["figure", mergeAttributes(HTMLAttributes, { "data-figure": "" })];
  },
  addNodeView() {
    return ReactNodeViewRenderer(FigureView);
  },
});

function VideoView({ node, updateAttributes, selected, deleteNode }: ReactNodeViewProps) {
  const { src, caption } = node.attrs as { src: string; caption: string };
  const v = videoEmbed(src ?? "");
  return (
    <NodeViewWrapper className={`fig fig--wide fig-video ${selected ? "is-selected" : ""}`}>
      {selected && (
        <div className="fig-toolbar" contentEditable={false}>
          <input
            className="fig-url"
            value={src}
            onChange={(e) => updateAttributes({ src: e.target.value })}
            aria-label="Video link"
          />
          <button type="button" title="Remove video" aria-label="Remove video" onClick={() => deleteNode()}><Icon name="trash" size={15} /></button>
        </div>
      )}
      <div className="video-frame" data-drag-handle draggable>
        {v.kind === "file" ? <video src={v.url} controls preload="metadata" /> : <iframe src={v.url} title={caption || "Video"} allowFullScreen />}
        {!selected && <span className="video-shield" />}
      </div>
      <input className="fig-caption-input" value={caption} placeholder="Add a caption…" onChange={(e) => updateAttributes({ caption: e.target.value })} aria-label="Video caption" />
    </NodeViewWrapper>
  );
}

export const Video = Node.create({
  name: "video",
  group: "block",
  atom: true,
  draggable: true,
  selectable: true,
  addAttributes() {
    return { src: { default: "" }, caption: { default: "" }, width: { default: 100 } };
  },
  parseHTML() {
    return [{ tag: "div[data-video]" }];
  },
  renderHTML({ HTMLAttributes }) {
    return ["div", mergeAttributes(HTMLAttributes, { "data-video": "" })];
  },
  addNodeView() {
    return ReactNodeViewRenderer(VideoView);
  },
});
