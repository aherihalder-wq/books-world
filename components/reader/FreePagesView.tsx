import { resolveSrc } from "@/lib/content";
import { blockCounts } from "@/lib/freePages";
import type { FreePage, MediaAsset } from "@/lib/types";
import { ContentRenderer } from "./ContentRenderer";

/** Free pages in the reader: everything exactly where it was placed. */
export function FreePagesView({ pages, media, blockOffset }: { pages: FreePage[]; media: MediaAsset[]; blockOffset: number }) {
  // Number the text the same way the narrator reads it (page by page, top to bottom), so Listen can highlight it.
  const counts = blockCounts(pages);
  const offsets = new Map<string, number>();
  let n = blockOffset;
  for (const [id, c] of counts) {
    offsets.set(id, n);
    n += c;
  }

  return (
    <>
      {pages.map((page) => (
        <div key={page.id} className="free-sheet">
          <div className="free-page">
            {page.items.map((item) => (
              <div
                key={item.id}
                className={`placed placed--${item.kind}`}
                style={{
                  left: `${item.x}%`,
                  top: `${item.y}%`,
                  width: `${item.w}%`,
                  height: item.kind === "image" ? `${item.h}%` : undefined,
                  zIndex: item.z,
                  transform: item.rotate ? `rotate(${item.rotate}deg)` : undefined,
                }}
              >
                {item.kind === "image" ? (
                  <div className={`free-img frame-${item.frame ?? "none"}`}>
                    <img src={resolveSrc(item.src ?? "", media)} alt={item.alt ?? ""} />
                  </div>
                ) : (
                  <div className="free-text">
                    {item.content && <ContentRenderer content={item.content} media={media} blockOffset={offsets.get(item.id) ?? 0} />}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      ))}
    </>
  );
}
