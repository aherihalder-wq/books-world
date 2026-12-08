/**
 * Preparing uploaded artwork for the media library.
 * Photos and PNG/JPG illustrations are resized (max 2000px) and stored as WebP to save space.
 * SVGs are cleaned of scripts. GIFs are kept as they are, so they still animate.
 */
import type { MediaAsset } from "./types";

const MAX_SIDE = 2000;
const MAX_RAW_BYTES = 2.5 * 1024 * 1024; // GIF/SVG kept as-is: keep them small for browser storage

export const ACCEPT = "image/png,image/jpeg,image/svg+xml,image/gif,image/webp";

function readAsDataURL(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result as string);
    r.onerror = () => reject(r.error);
    r.readAsDataURL(file);
  });
}

function imageSize(src: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.naturalWidth || 800, height: img.naturalHeight || 600 });
    img.onerror = () => resolve({ width: 800, height: 600 });
    img.src = src;
  });
}

function sanitizeSvg(text: string): string {
  return text
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/\son\w+\s*=\s*(".*?"|'.*?'|[^\s>]+)/gi, "")
    .replace(/(href|xlink:href)\s*=\s*(["'])\s*javascript:[^"']*\2/gi, "");
}

export type NewAsset = Omit<MediaAsset, "id" | "createdAt">;

export async function fileToAsset(file: File, folder: string): Promise<NewAsset> {
  const type = file.type;
  const name = file.name;
  if (!/^image\/(png|jpeg|gif|svg\+xml|webp)$/.test(type)) {
    throw new Error(`${name}: only PNG, JPG, SVG and GIF files are supported.`);
  }

  if (type === "image/svg+xml") {
    if (file.size > MAX_RAW_BYTES) throw new Error(`${name} is too large (max 2.5 MB for now).`);
    const clean = sanitizeSvg(await file.text());
    const src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(clean)}`;
    return { name, src, kind: "svg", folder, alt: "", bytes: clean.length, ...(await imageSize(src)) };
  }

  if (type === "image/gif") {
    if (file.size > MAX_RAW_BYTES) throw new Error(`${name} is too large (max 2.5 MB for GIFs until cloud storage is connected).`);
    const src = await readAsDataURL(file);
    return { name, src, kind: "gif", folder, alt: "", bytes: file.size, ...(await imageSize(src)) };
  }

  // PNG / JPG / WebP → resize and convert
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const w = Math.round(bitmap.width * scale);
  const h = Math.round(bitmap.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, w, h);
  const src = canvas.toDataURL("image/webp", 0.85);
  return { name, src, kind: "image", folder, alt: "", width: w, height: h, bytes: Math.round(src.length * 0.75) };
}

export function formatBytes(n?: number): string {
  if (!n) return "";
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}
