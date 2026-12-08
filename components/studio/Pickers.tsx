"use client";

import type { ThemeId, Visibility } from "@/lib/types";

export const THEMES: { id: ThemeId; name: string; hint: string }[] = [
  { id: "novel", name: "Novel", hint: "Classic pages, justified serif text" },
  { id: "picture-book", name: "Picture book", hint: "Big pictures, few words per page" },
  { id: "diary", name: "Diary", hint: "Lined paper, handwritten headings" },
  { id: "magazine", name: "Magazine", hint: "Editorial, wide, two columns" },
];

function ThemeSwatch({ id }: { id: ThemeId }) {
  return (
    <div className={`theme-swatch theme-swatch--${id}`} aria-hidden>
      <span className="ts-title" />
      <span className="ts-line" />
      <span className="ts-line" />
      <span className="ts-pic" />
      <span className="ts-line short" />
    </div>
  );
}

export function ThemePicker({ value, onChange }: { value: ThemeId; onChange: (t: ThemeId) => void }) {
  return (
    <div className="option-cards" role="radiogroup" aria-label="Book personality">
      {THEMES.map((t) => (
        <button key={t.id} type="button" role="radio" aria-checked={value === t.id} className="option-card" onClick={() => onChange(t.id)}>
          <ThemeSwatch id={t.id} />
          <strong>{t.name}</strong>
          <span>{t.hint}</span>
        </button>
      ))}
    </div>
  );
}

const VIS: { id: Visibility; name: string; hint: string }[] = [
  { id: "public", name: "Public", hint: "On the shelves for everyone" },
  { id: "unlisted", name: "Unlisted", hint: "Only people with the link" },
  { id: "private", name: "Private", hint: "Only you" },
];

export function VisibilityPicker({ value, onChange }: { value: Visibility; onChange: (v: Visibility) => void }) {
  return (
    <div className="option-cards option-cards--compact" role="radiogroup" aria-label="Who can see this book">
      {VIS.map((v) => (
        <button key={v.id} type="button" role="radio" aria-checked={value === v.id} className="option-card" onClick={() => onChange(v.id)}>
          <strong>{v.name}</strong>
          <span>{v.hint}</span>
        </button>
      ))}
    </div>
  );
}

export function Confirm({ title, body, confirm, onConfirm, onCancel }: { title: string; body: string; confirm: string; onConfirm: () => void; onCancel: () => void }) {
  return (
    <div className="modal-backdrop" onClick={onCancel}>
      <div className="modal modal-sm" role="alertdialog" aria-labelledby="confirm-title" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head"><h2 id="confirm-title">{title}</h2></div>
        <div className="modal-body"><p style={{ margin: 0 }}>{body}</p></div>
        <div className="modal-foot">
          <button className="btn" onClick={onCancel} autoFocus>Cancel</button>
          <button className="btn btn-primary" onClick={onConfirm}>{confirm}</button>
        </div>
      </div>
    </div>
  );
}
