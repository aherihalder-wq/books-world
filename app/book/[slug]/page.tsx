import { BookReader } from "@/components/reader/BookReader";

export default async function BookPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <BookReader slug={slug} />;
}
