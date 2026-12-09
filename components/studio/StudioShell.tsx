"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "@/components/library/SiteChrome";
import { Icon } from "@/components/ui/Icon";
import { useEffect, useState } from "react";
import { BASE_PATH, forgetKey, getKey, IS_STATIC_SITE } from "@/lib/publish";
import { useLibrary } from "@/lib/store";
import { KeyGate, PublishButton } from "./Publish";

const NAV = [
  { href: "/studio", label: "My books", icon: "book" },
  { href: "/studio/media", label: "Media library", icon: "image" },
  { href: "/studio/settings", label: "Profile & shelves", icon: "settings" },
];

export function StudioShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const { data, saveError } = useLibrary();
  // On the live website the studio is locked until you unlock it with your GitHub key.
  // (On your computer, the studio password already protects it.)
  const [unlocked, setUnlocked] = useState<boolean | null>(IS_STATIC_SITE ? null : true);
  useEffect(() => {
    if (IS_STATIC_SITE) setUnlocked(!!getKey());
  }, []);
  if (unlocked === null) return null;
  if (!unlocked) return <KeyGate />;

  // The book workspace uses the full screen
  if (path.startsWith("/studio/book")) return <>{children}{saveError && <div className="toast">{saveError}</div>}</>;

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
          <PublishButton />
          <Link href="/" className="btn btn-sm" target="_blank">
            <Icon name="external" size={14} /> View public library
          </Link>
          <button
            className="btn btn-sm btn-ghost"
            onClick={async () => {
              forgetKey();
              if (!IS_STATIC_SITE) await fetch("/api/logout", { method: "POST" }).catch(() => {});
              window.location.assign(`${BASE_PATH}/`);
            }}
          >
            <Icon name="lock" size={14} /> Lock studio
          </button>
          <p>Only you can open the studio. Your work saves in this browser; <strong>Publish to website</strong> puts your published books online.</p>
        </div>
      </aside>
      <main className="studio-main">{children}</main>
      {saveError && <div className="toast">{saveError}</div>}
    </div>
  );
}
