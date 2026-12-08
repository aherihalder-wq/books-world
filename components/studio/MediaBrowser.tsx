"use client";

import { useRef, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { resolveSrc } from "@/lib/content";
import { ACCEPT, fileToAsset, formatBytes } from "@/lib/media";
import { useLibrary } from "@/lib/store";
import type { MediaAsset } from "@/lib/types";

/**
 * Your illustration library: folders, search, upload (drag & drop), preview.
 * Used as a full page and inside the "Insert image" dialog (pass onPick).
 */
export function MediaBrowser({ onPick, compact = false }: { onPick?: (a: MediaAsset) => void; compact?: boolean }) {
  const { data, media, addMedia, updateMedia, deleteMedia, addFolder } = useLibrary();
  const [folder, setFolder] = useState<string>("all");
  const [q, setQ] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const [newFolder, setNewFolder] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);

  const list = media
    .filter((m) => folder === "all" || m.folder === folder)
    .filter((m) => !q.trim() || `${m.name} ${m.alt} ${m.folder}`.toLowerCase().includes(q.trim().toLowerCase()));
  const current = media.find((m) => m.id === selected);

  const upload = async (files: FileList | File[]) => {
    setBusy(true);
    setErrors([]);
    const errs: string[] = [];
    let last: MediaAsset | null = null;
    for (const f of Array.from(files)) {
      try {
        const target = folder === "all" ? (f.type === "image/gif" ? "GIFs" : "Illustrations") : folder;
        last = addMedia(await fileToAsset(f, target));
      } catch (e) {
        errs.push((e as Error).message);
      }
    }
    setErrors(errs);
    setBusy(false);
    if (last) setSelected(last.id);
  };

  return (
    <div
      className={`media ${compact ? "media--compact" : ""} ${dragOver ? "is-dragover" : ""}`}
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes("Files")) {
          e.preventDefault();
          setDragOver(true);
        }
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) setDragOver(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setDragOver(false);
        if (e.dataTransfer.files.length) upload(e.dataTransfer.files);
      }}
    >
      <aside className="media-folders">
        <button className={folder === "all" ? "is-active" : ""} onClick={() => setFolder("all")}>
          <Icon name="image" size={16} /> All artwork <span>{media.length}</span>
        </button>
        {data.folders.map((f) => (
          <button key={f} className={folder === f ? "is-active" : ""} onClick={() => setFolder(f)}>
            <Icon name="folder" size={16} /> {f} <span>{media.filter((m) => m.folder === f).length}</span>
          </button>
        ))}
        {newFolder === null ? (
          <button className="media-newfolder" onClick={() => setNewFolder("")}>
            <Icon name="plus" size={15} /> New folder
          </button>
        ) : (
          <form
            className="media-folder-form"
            onSubmit={(e) => {
              e.preventDefault();
              if (newFolder.trim()) {
                addFolder(newFolder.trim());
                setFolder(newFolder.trim());
              }
              setNewFolder(null);
            }}
          >
            <input className="input" autoFocus value={newFolder} onChange={(e) => setNewFolder(e.target.value)} placeholder="Folder name" onBlur={() => !newFolder && setNewFolder(null)} />
          </form>
        )}
      </aside>

      <section className="media-main">
        <div className="media-tools">
          <label className="mini-search">
            <Icon name="search" size={15} />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search artwork…" aria-label="Search artwork" />
          </label>
          <button className="btn btn-primary btn-sm" onClick={() => input.current?.click()} disabled={busy}>
            <Icon name="upload" size={15} /> {busy ? "Uploading…" : "Upload"}
          </button>
          <input ref={input} type="file" accept={ACCEPT} multiple hidden onChange={(e) => e.target.files && upload(e.target.files)} />
        </div>
        {errors.length > 0 && (
          <div className="media-errors" role="alert">
            {errors.map((e) => <p key={e}>{e}</p>)}
          </div>
        )}
        <div className="media-grid">
          <button className="media-drop" onClick={() => input.current?.click()}>
            <Icon name="upload" size={22} />
            <strong>Drop artwork here</strong>
            <span>PNG, JPG, SVG or GIF</span>
          </button>
          {list.map((m) => (
            <button
              key={m.id}
              className={`media-item ${selected === m.id ? "is-selected" : ""}`}
              onClick={() => setSelected(m.id)}
              onDoubleClick={() => onPick?.(m)}
              title={m.name}
            >
              <img src={resolveSrc(m.src, media)} alt={m.alt} loading="lazy" />
              <span className="media-kind">{m.kind.toUpperCase()}</span>
            </button>
          ))}
        </div>
      </section>

      <aside className={`media-detail ${current ? "" : "is-empty"}`}>
        {current ? (
          <>
            <div className="media-preview"><img src={resolveSrc(current.src, media)} alt={current.alt} /></div>
            <label className="field">
              <span>Name</span>
              <input className="input" value={current.name} onChange={(e) => updateMedia(current.id, { name: e.target.value })} />
            </label>
            <label className="field">
              <span>Description (alt text)</span>
              <textarea className="textarea" rows={2} value={current.alt} onChange={(e) => updateMedia(current.id, { alt: e.target.value })} placeholder="Describe the image for people using screen readers" />
            </label>
            <label className="field">
              <span>Folder</span>
              <select className="select" value={current.folder} onChange={(e) => updateMedia(current.id, { folder: e.target.value })}>
                {data.folders.map((f) => <option key={f}>{f}</option>)}
              </select>
            </label>
            <p className="media-facts">
              {current.width}×{current.height}px {current.bytes ? `· ${formatBytes(current.bytes)}` : ""}
            </p>
            <div className="media-detail-actions">
              {onPick && (
                <button className="btn btn-primary" onClick={() => onPick(current)}>
                  <Icon name="check" size={15} /> Use this image
                </button>
              )}
              <button
                className="btn btn-sm btn-ghost btn-danger"
                onClick={() => {
                  deleteMedia(current.id);
                  setSelected(null);
                }}
              >
                <Icon name="trash" size={14} /> Delete
              </button>
            </div>
          </>
        ) : (
          <p>Select an artwork to see its details{onPick ? ", then insert it" : ""}.</p>
        )}
      </aside>
    </div>
  );
}

export function MediaPickerModal({ onPick, onClose, title = "Choose an illustration" }: { onPick: (a: MediaAsset) => void; onClose: () => void; title?: string }) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal modal-xl" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={title}>
        <div className="modal-head">
          <h2>{title}</h2>
          <button className="btn btn-ghost btn-icon btn-sm" onClick={onClose} aria-label="Close"><Icon name="close" size={16} /></button>
        </div>
        <div className="modal-body modal-body--flush">
          <MediaBrowser onPick={onPick} compact />
        </div>
      </div>
    </div>
  );
}
