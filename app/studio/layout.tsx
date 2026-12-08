import { StudioShell } from "@/components/studio/StudioShell";

export const metadata = { title: "Studio · Books World", robots: { index: false } };

export default function StudioLayout({ children }: { children: React.ReactNode }) {
  return <StudioShell>{children}</StudioShell>;
}
