import type { Metadata } from "next";
import { StudioLogin } from "./StudioLogin";

export const metadata: Metadata = {
  title: "Studio · Books World",
  robots: { index: false, follow: false },
};

export default function LoginPage() {
  return <StudioLogin />;
}
