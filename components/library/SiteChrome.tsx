"use client";

import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { useLibrary } from "@/lib/store";

export function Logo({ name }: { name: string }) {
  return (
    <Link href="/" className="logo">
      <svg viewBox="0 0 32 32" width="28" height="28" aria-hidden>
        <rect x="4" y="6" width="6" height="21" rx="1" fill="#6b4a33" />
        <rect x="11" y="9" width="5" height="18" rx="1" fill="#7d93a8" />
        <rect x="17" y="4" width="6" height="23" rx="1" fill="#8a9a7b" />
        <rect x="23.5" y="8" width="5" height="19" rx="1" transform="rotate(8 26 17)" fill="#c98f7f" />
        <rect x="2" y="27" width="28" height="2.5" rx="1" fill="#2b1e16" />
      </svg>
      <span>{name}</span>
    </Link>
  );
}

export function SiteHeader() {
  const { data } = useLibrary();
  return (
    <header className="site-header">
      <Logo name={data.settings.libraryName} />
      <nav aria-label="Main">
        <Link href="/#shelves">Shelves</Link>
        <Link href="/#about">About the author</Link>
        {/* The studio only exists on your own computer, not on the published website */}
        {process.env.NEXT_PUBLIC_STATIC_SITE !== "1" && (
          <Link href="/studio" className="lock-link" aria-label="Studio (private)" title="Studio">
            <Icon name="lock" size={15} />
          </Link>
        )}
      </nav>
    </header>
  );
}

export const SOCIALS = [
  { key: "instagram", label: "Instagram" },
  { key: "youtube", label: "YouTube" },
  { key: "linkedin", label: "LinkedIn" },
  { key: "portfolio", label: "Portfolio" },
] as const;

export function SiteFooter() {
  const { data } = useLibrary();
  const s = data.settings;
  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <div>
          <Logo name={s.libraryName} />
          <p className="footer-note">A growing personal library. New books are added to the shelves over time.</p>
        </div>
        <ul className="footer-links">
          {SOCIALS.map((x) =>
            s.links[x.key] ? (
              <li key={x.key}>
                <a href={s.links[x.key]} target="_blank" rel="noreferrer">
                  <Icon name={x.key === "portfolio" ? "globe" : x.key} size={16} /> {x.label}
                </a>
              </li>
            ) : null
          )}
        </ul>
      </div>
      <p className="credit">
        {s.creditLine} <strong>{s.authorName}</strong>. © {new Date().getFullYear()}
      </p>
    </footer>
  );
}
