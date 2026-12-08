import { readFileSync } from "node:fs";
import path from "node:path";
import { BookReader } from "@/components/reader/BookReader";
import { SEED_BOOKS } from "@/lib/seed";

/**
 * Pre-builds a page for every book, so the library also works as plain web pages (GitHub Pages):
 * the sample books, plus every book you've published (public/library.json).
 */
export function generateStaticParams() {
  const slugs = new Set(SEED_BOOKS.map((b) => b.slug));
  try {
    const lib = JSON.parse(readFileSync(path.join(process.cwd(), "public", "library.json"), "utf8")) as { data?: { books?: { slug: string }[] } };
    lib.data?.books?.forEach((b) => slugs.add(b.slug));
  } catch {
    /* nothing published yet */
  }
  return [...slugs].map((slug) => ({ slug }));
}

export default async function BookPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <BookReader slug={slug} />;
}
