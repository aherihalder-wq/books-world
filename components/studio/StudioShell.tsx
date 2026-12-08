"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "@/components/library/SiteChrome";
import { Icon } from "@/components/ui/Icon";
import { useLibrary } from "@/lib/store";

const NAV = [
  { href: "/studio", label: "My books", icon: "book" },
  { href: "/studio/media", label: "Media library", icon: "image" },
  { href: "/studio/settings", label: "Shelves & profile", icon: "settings" },
];

export function StudioShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const { data, saveError } = useLibrary();
  // The book workspace uses the full screen
  if (path.startsWith("/studio/books/")) return <>{children}{saveError && <div className="toast">{saveError}</div>}</>;

  return (
    <div className="studio">
      <aside className="studio-side">
        <Logo name={data.settings.libraryName} />
        <p className="studio-badge"><Icon name="lock" size={12} /> Creator studio</p>
        <nav>
          {NAV.map((n) => {
            const active = n.href === "/studio" ? path === "/studio" : path.startsWith(n.href);
            return (
              <Link key={n.href} href={n.href} className={active ? "is-active" : ""}>
                <Icon name={n.icon} size={17} /> {n.label}
              </Link>
            );
          })}
        </nav>
        <div className="studio-side-foot">
          <Link href="/" className="btn btn-sm" target="_blank">
            <Icon name="external" size={14} /> View public library
          </Link>
          <button
            className="btn btn-sm btn-ghost"
            onClick={async () => {
              await fetch("/api/logout", { method: "POST" });
              window.location.assign("/");
            }}
          >
            <Icon name="lock" size={14} /> Lock studio
          </button>
          <p>Only you can open the studio (it asks for your password). Your books are saved in this browser.</p>
        </div>
      </aside>
      <main className="studio-main">{children}</main>
      {saveError && <div className="toast">{saveError}</div>}
    </div>
  );
}
