"use client";

import { useRef, useState } from "react";
import { Confirm } from "@/components/studio/Pickers";
import { Icon } from "@/components/ui/Icon";
import { artUri } from "@/lib/art";
import { resolveSrc, slugify } from "@/lib/content";
import { fileToAsset } from "@/lib/media";
import { useLibrary } from "@/lib/store";

export default function SettingsPage() {
  const { data, media, ready, updateSettings, addMedia, addShelf, updateShelf, deleteShelf, moveShelf, removeSamples } = useLibrary();
  const [newShelf, setNewShelf] = useState("");
  const [notice, setNotice] = useState("");
  const [confirmSamples, setConfirmSamples] = useState(false);
  const [uploading, setUploading] = useState(false);
  const photoInput = useRef<HTMLInputElement>(null);
  if (!ready) return null;

  const s = data.settings;
  const shelves = [...data.shelves].sort((a, b) => a.order - b.order);
  const samples = data.books.filter((b) => b.id.startsWith("sample-")).length;
  const flash = (m: string) => {
    setNotice(m);
    setTimeout(() => setNotice(""), 2600);
  };

  return (
    <div className="dash">
      <header className="dash-head">
        <div>
          <p className="eyebrow">Settings</p>
          <h1>Profile &amp; shelves</h1>
        </div>
      </header>

      <section className="panel">
        <div className="panel-head">
          <h2>Your profile</h2>
          <p>Your name and photo appear on every book cover, in “About the author” and in the footer. Change them here and they change everywhere.</p>
        </div>
        <div className="profile-photo">
          <div
            className="profile-photo-frame"
            style={{ backgroundImage: `url("${(s.photo && resolveSrc(s.photo, media)) || artUri("window", "dusk")}")` }}
          />
          <div className="profile-photo-actions">
            <strong>{s.photo ? "Your photo" : "Add your photo"}</strong>
            <span>A portrait works best. JPG or PNG.</span>
            <div>
              <button className="btn btn-sm btn-primary" type="button" onClick={() => photoInput.current?.click()} disabled={uploading}>
                <Icon name="upload" size={14} /> {uploading ? "Adding…" : s.photo ? "Change photo" : "Upload photo"}
              </button>
              {s.photo && (
                <button className="btn btn-sm btn-ghost" type="button" onClick={() => updateSettings({ photo: undefined })}>
                  <Icon name="trash" size={14} /> Remove
                </button>
              )}
            </div>
            <input
              ref={photoInput}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              hidden
              onChange={async (e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (!file) return;
                setUploading(true);
                try {
                  const asset = addMedia({ ...(await fileToAsset(file, "Profile")), alt: `Photo of ${s.authorName}` });
                  updateSettings({ photo: `media:${asset.id}` });
                  flash("Photo added");
                } catch (err) {
                  flash(err instanceof Error ? err.message : "That picture could not be added.");
                } finally {
                  setUploading(false);
                }
              }}
            />
          </div>
        </div>
        <div className="form-grid two">
          <label className="field"><span>Your name</span><input className="input" value={s.authorName} onChange={(e) => updateSettings({ authorName: e.target.value })} /></label>
          <label className="field"><span>Library name</span><input className="input" value={s.libraryName} onChange={(e) => updateSettings({ libraryName: e.target.value })} /></label>
          <label className="field"><span>Roles (comma separated)</span><input className="input" value={s.roles.join(", ")} onChange={(e) => updateSettings({ roles: e.target.value.split(",").map((x) => x.trim()).filter(Boolean) })} /></label>
          <label className="field"><span>Credit line</span><input className="input" value={s.creditLine} onChange={(e) => updateSettings({ creditLine: e.target.value })} /></label>
          <label className="field span-2"><span>Bio</span><textarea className="textarea" rows={4} value={s.bio} onChange={(e) => updateSettings({ bio: e.target.value })} /></label>
        </div>
        <h3 className="panel-sub">Links</h3>
        <div className="form-grid two">
          {(["instagram", "youtube", "linkedin", "portfolio"] as const).map((k) => (
            <label key={k} className="field">
              <span>{k === "youtube" ? "YouTube" : k === "linkedin" ? "LinkedIn" : k[0].toUpperCase() + k.slice(1)}</span>
              <input className="input" type="url" value={s.links[k]} placeholder="https://" onChange={(e) => updateSettings({ links: { ...s.links, [k]: e.target.value } })} />
            </label>
          ))}
        </div>
      </section>

      <section className="panel">
        <div className="panel-head">
          <h2>Shelves</h2>
          <p>Each shelf is a section of your library. Add as many as you like; reorder them to change the bookcase.</p>
        </div>
        <ul className="shelf-list">
          {shelves.map((sh, i) => {
            const count = data.books.filter((b) => b.shelfId === sh.id).length;
            return (
              <li key={sh.id}>
                <div className="shelf-order">
                  <button className="btn btn-ghost btn-icon btn-sm" onClick={() => moveShelf(i, i - 1)} disabled={i === 0} aria-label={`Move ${sh.name} up`}><Icon name="up" size={14} /></button>
                  <button className="btn btn-ghost btn-icon btn-sm" onClick={() => moveShelf(i, i + 1)} disabled={i === shelves.length - 1} aria-label={`Move ${sh.name} down`}><Icon name="down" size={14} /></button>
                </div>
                <input className="input" value={sh.name} onChange={(e) => updateShelf(sh.id, { name: e.target.value, slug: slugify(e.target.value) })} aria-label="Shelf name" />
                <input className="input" value={sh.description} onChange={(e) => updateShelf(sh.id, { description: e.target.value })} placeholder="Short description" aria-label="Shelf description" />
                <span className="pill">{count} {count === 1 ? "book" : "books"}</span>
                <button
                  className="btn btn-ghost btn-icon btn-sm btn-danger"
                  onClick={() => (deleteShelf(sh.id) ? flash(`Removed “${sh.name}”`) : flash("Move or delete this shelf’s books first."))}
                  aria-label={`Delete ${sh.name}`}
                >
                  <Icon name="trash" size={14} />
                </button>
              </li>
            );
          })}
        </ul>
        <form
          className="inline-form"
          onSubmit={(e) => {
            e.preventDefault();
            if (!newShelf.trim()) return;
            addShelf(newShelf.trim());
            setNewShelf("");
            flash("Shelf added");
          }}
        >
          <input className="input" value={newShelf} onChange={(e) => setNewShelf(e.target.value)} placeholder="New shelf name, e.g. Poems" />
          <button className="btn" type="submit"><Icon name="plus" size={15} /> Add shelf</button>
        </form>
      </section>

      <section className="panel">
        <div className="panel-head">
          <h2>Sample books</h2>
          <p>
            The library came with {samples} placeholder “Sample Book” entries so you can see the layouts. Remove them when
            you’re ready to fill the shelves with your own books.
          </p>
        </div>
        <button className="btn" onClick={() => setConfirmSamples(true)} disabled={!samples}>
          <Icon name="trash" size={15} /> Remove sample books
        </button>
      </section>

      {confirmSamples && (
        <Confirm
          title="Remove all sample books?"
          body={`This deletes the ${samples} placeholder books. Books you created are kept.`}
          confirm="Remove samples"
          onCancel={() => setConfirmSamples(false)}
          onConfirm={() => {
            removeSamples();
            setConfirmSamples(false);
            flash("Sample books removed");
          }}
        />
      )}
      {notice && <div className="toast">{notice}</div>}
    </div>
  );
}
