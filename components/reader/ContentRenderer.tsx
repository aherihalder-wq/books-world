"use client";

import type { JSONContent } from "@tiptap/react";
import { Fragment, type ReactNode } from "react";
import { nodeText, resolveSrc, videoEmbed } from "@/lib/content";
import type { MediaAsset } from "@/lib/types";

/**
 * Turns a chapter's stored JSON into reading-view HTML.
 * Readable blocks get a data-block number so the narrator can highlight what it is reading.
 * The numbering matches readableBlocks() in lib/content.ts.
 */
export function ContentRenderer({ content, media, blockOffset = 0 }: { content: JSONContent; media: MediaAsset[]; blockOffset?: number }) {
  const counter = { n: blockOffset };
  return <>{(content.content ?? []).map((node, i) => renderNode(node, i, media, counter))}</>;
}

function renderMarks(node: JSONContent, key: number): ReactNode {
  let el: ReactNode = node.text;
  for (const m of node.marks ?? []) {
    if (m.type === "bold") el = <strong>{el}</strong>;
    else if (m.type === "italic") el = <em>{el}</em>;
    else if (m.type === "underline") el = <u>{el}</u>;
    else if (m.type === "strike") el = <s>{el}</s>;
    else if (m.type === "code") el = <code>{el}</code>;
    else if (m.type === "textStyle") {
      const style = textStyle(m.attrs);
      if (style) el = <span style={style}>{el}</span>;
    } else if (m.type === "highlight") {
      const color = safeColor(m.attrs?.color);
      el = <mark style={color ? { backgroundColor: color } : undefined}>{el}</mark>;
    } else if (m.type === "link")
      el = (
        <a href={m.attrs?.href} target="_blank" rel="noreferrer">
          {el}
        </a>
      );
  }
  return <Fragment key={key}>{el}</Fragment>;
}

/** Only allow the simple values the editor produces (colours, sizes, our font variables). */
function safeColor(v: unknown) {
  return typeof v === "string" && /^(#[0-9a-f]{3,8}|rgba?\([\d\s.,%]+\))$/i.test(v.trim()) ? v.trim() : undefined;
}
function textStyle(attrs: Record<string, unknown> | undefined): React.CSSProperties | undefined {
  if (!attrs) return undefined;
  const style: React.CSSProperties = {};
  const color = safeColor(attrs.color);
  if (color) style.color = color;
  if (typeof attrs.fontSize === "string" && /^\d+(\.\d+)?(em|rem|px|%)$/.test(attrs.fontSize)) style.fontSize = attrs.fontSize;
  if (typeof attrs.fontFamily === "string" && /^(var\(--font-[a-z-]+\)|[\w\s,"'-]+)$/i.test(attrs.fontFamily)) style.fontFamily = attrs.fontFamily;
  return Object.keys(style).length ? style : undefined;
}

function inlineChildren(node: JSONContent): ReactNode {
  return (node.content ?? []).map((c, i) => (c.type === "text" ? renderMarks(c, i) : c.type === "hardBreak" ? <br key={i} /> : null));
}

function renderNode(node: JSONContent, key: number, media: MediaAsset[], counter: { n: number }): ReactNode {
  const align = node.attrs?.textAlign && node.attrs.textAlign !== "left" ? { textAlign: node.attrs.textAlign } : undefined;
  const children = () => (node.content ?? []).map((c, i) => renderNode(c, i, media, counter));

  switch (node.type) {
    case "paragraph": {
      const hasText = nodeText(node).trim().length > 0;
      if (!hasText) return <p key={key} className="empty" aria-hidden />;
      return (
        <p key={key} style={align} data-block={counter.n++}>
          {inlineChildren(node)}
        </p>
      );
    }
    case "heading": {
      const Tag = (`h${Math.min(Math.max(node.attrs?.level ?? 2, 2), 4)}`) as "h2" | "h3" | "h4";
      const hasText = nodeText(node).trim().length > 0;
      return (
        <Tag key={key} style={align} data-block={hasText ? counter.n++ : undefined}>
          {inlineChildren(node)}
        </Tag>
      );
    }
    case "blockquote":
      return <blockquote key={key}>{children()}</blockquote>;
    case "bulletList":
      return <ul key={key}>{children()}</ul>;
    case "orderedList":
      return <ol key={key}>{children()}</ol>;
    case "listItem":
      return <li key={key}>{children()}</li>;
    case "horizontalRule":
      return (
        <div key={key} className="ornament" role="separator">
          ❦
        </div>
      );
    case "figure": {
      const a = node.attrs ?? {};
      const src = resolveSrc(a.src, media);
      const caption = (a.caption as string)?.trim();
      const block = caption ? counter.n++ : undefined;
      return (
        <figure key={key} className={`fig fig--${a.align ?? "center"} frame--${a.frame ?? "none"}`} style={{ "--fig-w": `${a.width ?? 70}%` } as React.CSSProperties}>
          <div className="fig-media">{src ? <img src={src} alt={a.alt ?? ""} loading="lazy" /> : <div className="fig-missing">Image missing</div>}</div>
          {caption && <figcaption data-block={block}>{caption}</figcaption>}
        </figure>
      );
    }
    case "video": {
      const a = node.attrs ?? {};
      if (!a.src) return null;
      const v = videoEmbed(a.src);
      return (
        <figure key={key} className="fig fig--wide fig-video">
          <div className="video-frame">
            {v.kind === "file" ? (
              <video src={v.url} controls playsInline preload="metadata" />
            ) : (
              <iframe src={v.url} title={a.caption || "Video"} allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowFullScreen loading="lazy" />
            )}
          </div>
          {a.caption && <figcaption>{a.caption}</figcaption>}
        </figure>
      );
    }
    default:
      return node.content ? <Fragment key={key}>{children()}</Fragment> : null;
  }
}
