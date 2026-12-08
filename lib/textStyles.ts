/** The font, size and colour choices offered in the editor. */

export const FONT_CHOICES = [
  { label: "Book serif (default)", value: "" },
  { label: "Elegant display", value: "var(--font-display)" },
  { label: "Garamond", value: "var(--font-garamond)" },
  { label: "Modern sans", value: "var(--font-ui)" },
  { label: "Handwriting", value: "var(--font-hand)" },
  { label: "Playful hand", value: "var(--font-playful)" },
  { label: "Typewriter", value: "var(--font-typewriter)" },
];

/** Sizes are relative (em), so they scale with each book's own text size. */
export const SIZE_CHOICES = [
  { label: "Small", value: "0.85em" },
  { label: "Normal", value: "" },
  { label: "Large", value: "1.2em" },
  { label: "Larger", value: "1.45em" },
  { label: "Big", value: "1.8em" },
  { label: "Huge", value: "2.4em" },
];

export const TEXT_COLORS = [
  { label: "Ink", value: "#2a241f" },
  { label: "Walnut", value: "#6b4a33" },
  { label: "Rose", value: "#a25f55" },
  { label: "Ochre", value: "#b4763f" },
  { label: "Sage", value: "#5f7052" },
  { label: "Dusty blue", value: "#4f6a82" },
  { label: "Plum", value: "#5e4458" },
  { label: "Grey", value: "#8a7e72" },
];

export const HIGHLIGHTS = [
  { label: "Butter", value: "#f6e7a8" },
  { label: "Blush", value: "#f2d4cc" },
  { label: "Sage", value: "#dce5d2" },
  { label: "Sky", value: "#d6e1ea" },
  { label: "Lilac", value: "#e6dbe8" },
];
