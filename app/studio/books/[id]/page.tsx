import { BookWorkspace } from "@/components/studio/BookWorkspace";

export default async function EditBookPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <BookWorkspace id={id} />;
}
