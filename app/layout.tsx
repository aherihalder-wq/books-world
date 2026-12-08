import type { Metadata } from "next";
import { Caveat, Cormorant_Garamond, Courier_Prime, Fraunces, Inter, Newsreader, Patrick_Hand } from "next/font/google";
import { LibraryProvider } from "@/lib/store";
import "@/styles/tokens.css";
import "@/styles/base.css";
import "@/styles/library.css";
import "@/styles/book.css";
import "@/styles/reader.css";
import "@/styles/studio.css";
import "@/styles/editor.css";
import "@/styles/free.css";

// Expressive serif for titles and spines
const display = Fraunces({ subsets: ["latin"], variable: "--font-display", axes: ["SOFT", "WONK", "opsz"] });
// Highly readable serif for story text
const reading = Newsreader({ subsets: ["latin"], variable: "--font-reading", style: ["normal", "italic"] });
// Clean sans-serif for navigation and controls
const ui = Inter({ subsets: ["latin"], variable: "--font-ui" });
// Handwriting, used by the "diary" book theme
const hand = Caveat({ subsets: ["latin"], variable: "--font-hand" });
// Extra fonts you can pick in the editor
const garamond = Cormorant_Garamond({ subsets: ["latin"], variable: "--font-garamond", weight: ["400", "600"], style: ["normal", "italic"] });
const typewriter = Courier_Prime({ subsets: ["latin"], variable: "--font-typewriter", weight: ["400", "700"] });
const playful = Patrick_Hand({ subsets: ["latin"], variable: "--font-playful", weight: "400" });

export const metadata: Metadata = {
  title: "Books World: a personal library",
  description: "A personal digital library of stories, written and illustrated by the author.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={[display, reading, ui, hand, garamond, typewriter, playful].map((f) => f.variable).join(" ")}>
      <body>
        <LibraryProvider>{children}</LibraryProvider>
      </body>
    </html>
  );
}
