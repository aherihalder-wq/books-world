import { BookReader } from "@/components/reader/BookReader";
import { SEED_BOOKS } from "@/lib/seed";

/** Pre-builds a page for every book, so the library also works as a plain website (GitHub Pages). */
export function generateStaticParams() {
  return SEED_BOOKS.map((b) => ({ slug: b.slug }));
}

export default async function BookPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <BookReader slug={slug} />;
}
