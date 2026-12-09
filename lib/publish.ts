/**
 * Publishing to the live website (GitHub Pages).
 *
 * The website is plain pages with no server, so "publishing" means saving your public books
 * into your GitHub repository (public/library.json plus your pictures in public/media/).
 * GitHub then rebuilds the website by itself, which takes about two minutes.
 *
 * To be allowed to do that, the studio needs a GitHub access key (a fine-grained personal
 * access token) that can write to this one repository. The key stays in this browser only.
 */
import type { JSONContent } from "@tiptap/react";
import { isPublic, publishedChapters } from "./content";
import type { Book, LibraryData, MediaAsset } from "./types";

/** "owner/repo" of the website's repository. */
export const REPO = process.env.NEXT_PUBLIC_GH_REPO || "aherihalder-wq/books-world";
export const BRANCH = "main";
export const IS_STATIC_SITE = process.env.NEXT_PUBLIC_STATIC_SITE === "1";
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
export const SITE_URL = `https://${REPO.split("/")[0].toLowerCase()}.github.io/${REPO.split("/")[1]}/`;
export const TOKEN_HELP_URL = "https://github.com/settings/personal-access-tokens/new";

const KEY = "books-world:github-key";

export const getKey = (): string | null => {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
};
export const forgetKey = () => localStorage.removeItem(KEY);

async function gh<T>(token: string, path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`https://api.github.com${path}`, {
    ...init,
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${token}`,
      "X-GitHub-Api-Version": "2022-11-28",
      ...(init?.body ? { "Content-Type": "application/json" } : {}),
    },
  });
  if (!res.ok) {
    const msg = ((await res.json().catch(() => ({}))) as { message?: string }).message ?? res.statusText;
    throw new Error(res.status === 401 ? "GitHub didn’t accept this key. It may be mistyped or expired." : `GitHub said: ${msg}`);
  }
  return res.json() as Promise<T>;
}

/** Checks the key can write to the website's repository, then remembers it in this browser. */
export async function unlockWithKey(token: string): Promise<void> {
  const t = token.trim();
  if (!t) throw new Error("Paste your GitHub key first.");
  let repo: { permissions?: { push?: boolean } };
  try {
    repo = await gh(t, `/repos/${REPO}`);
  } catch (e) {
    if (e instanceof Error && e.message.includes("Not Found")) throw new Error(`This key can’t see the ${REPO} repository. Give it access to that repository.`);
    throw e;
  }
  if (!repo.permissions?.push) throw new Error("This key can only read. Give it “Contents: Read and write” permission.");
  localStorage.setItem(KEY, t);
}

/* ---------- Building what gets published ---------- */

/** Every "media:<id>" picture a book uses (cover, illustrations, free-page pictures). */
function mediaIds(books: Book[]): Set<string> {
  const ids = new Set<string>();
  const add = (src: unknown) => typeof src === "string" && src.startsWith("media:") && ids.add(src.slice(6));
  const walk = (n: JSONContent) => {
    add(n.attrs?.src);
    (n.content ?? []).forEach(walk);
  };
  for (const b of books) {
    add(b.cover.src);
    for (const c of b.chapters) {
      walk(c.content);
      c.pages?.forEach((p) => p.items.forEach((i) => add(i.src)));
    }
  }
  return ids;
}

const EXT: Record<string, string> = { "image/webp": "webp", "image/png": "png", "image/jpeg": "jpg", "image/gif": "gif", "image/svg+xml": "svg" };

export interface PublishedLibrary {
  version: 1;
  publishedAt: number;
  data: LibraryData;
  media: MediaAsset[];
}

/** Only public, published books and their published chapters go online: drafts stay private. */
export function buildPublication(data: LibraryData, media: MediaAsset[]) {
  const books = data.books.filter(isPublic).map((b) => ({ ...b, chapters: publishedChapters(b) }));
  const files: { path: string; base64: string }[] = [];
  const outMedia: MediaAsset[] = [];
  const ids = mediaIds(books);
  const photo = data.settings.photo;
  if (photo?.startsWith("media:")) ids.add(photo.slice(6));
  for (const id of ids) {
    const asset = media.find((m) => m.id === id);
    if (!asset) continue;
    const m = /^data:([^;,]+)(;base64)?,(.*)$/s.exec(asset.src);
    if (m) {
      const ext = EXT[m[1]] ?? "bin";
      const base64 = m[2] ? m[3] : utf8ToBase64(decodeURIComponent(m[3]));
      files.push({ path: `public/media/${id}.${ext}`, base64 });
      outMedia.push({ ...asset, src: `file:media/${id}.${ext}` });
    } else {
      outMedia.push(asset); // built-in art or a picture that is already online
    }
  }
  const lib: PublishedLibrary = { version: 1, publishedAt: Date.now(), data: { ...data, books }, media: outMedia };
  files.push({ path: "public/library.json", base64: utf8ToBase64(JSON.stringify(lib)) });
  return { files, books: books.length };
}

function utf8ToBase64(s: string): string {
  const bytes = new TextEncoder().encode(s);
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

/** Saves everything as one commit, which makes GitHub rebuild the website. */
export async function publishToGitHub(data: LibraryData, media: MediaAsset[], onStep?: (s: string) => void): Promise<{ books: number }> {
  const token = getKey();
  if (!token) throw new Error("Connect your GitHub key first.");
  const { files, books } = buildPublication(data, media);

  onStep?.("Preparing…");
  const ref = await gh<{ object: { sha: string } }>(token, `/repos/${REPO}/git/ref/heads/${BRANCH}`);
  const head = await gh<{ tree: { sha: string } }>(token, `/repos/${REPO}/git/commits/${ref.object.sha}`);

  const tree: { path: string; mode: "100644"; type: "blob"; sha: string }[] = [];
  let n = 0;
  for (const f of files) {
    onStep?.(`Uploading ${++n} of ${files.length}…`);
    const blob = await gh<{ sha: string }>(token, `/repos/${REPO}/git/blobs`, {
      method: "POST",
      body: JSON.stringify({ content: f.base64, encoding: "base64" }),
    });
    tree.push({ path: f.path, mode: "100644", type: "blob", sha: blob.sha });
  }

  onStep?.("Saving…");
  const newTree = await gh<{ sha: string }>(token, `/repos/${REPO}/git/trees`, {
    method: "POST",
    body: JSON.stringify({ base_tree: head.tree.sha, tree }),
  });
  const commit = await gh<{ sha: string }>(token, `/repos/${REPO}/git/commits`, {
    method: "POST",
    body: JSON.stringify({ message: `Publish library (${books} ${books === 1 ? "book" : "books"})`, tree: newTree.sha, parents: [ref.object.sha] }),
  });
  await gh(token, `/repos/${REPO}/git/refs/heads/${BRANCH}`, { method: "PATCH", body: JSON.stringify({ sha: commit.sha }) });
  return { books };
}
