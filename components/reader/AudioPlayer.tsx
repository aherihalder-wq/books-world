"use client";

import { BookCover } from "@/components/ui/BookCover";
import { Icon } from "@/components/ui/Icon";
import { chapterLabel } from "@/lib/content";
import type { Book, Chapter } from "@/lib/types";
import type { Narration } from "./useNarration";

const SPEEDS = [0.75, 1, 1.25, 1.5, 1.75, 2];

/** The "Listen to this book" mini-player. It stays open while you turn pages and change chapters. */
export function AudioPlayer({
  book, chapters, section, narration: n, follow, onFollow, onChapter, onClose,
}: {
  book: Book;
  chapters: Chapter[];
  section: number;
  narration: Narration;
  follow: boolean;
  onFollow: (v: boolean) => void;
  onChapter: (i: number) => void;
  onClose: () => void;
}) {
  const chapter = section >= 0 ? chapters[section] : undefined;

  if (!n.supported) {
    return (
      <div className="player" role="region" aria-label="Audio player">
        <p className="player-unsupported">This browser can’t read aloud yet. Try Chrome, Edge or Safari.</p>
        <button className="btn btn-ghost btn-icon btn-sm" onClick={onClose} aria-label="Close player"><Icon name="close" size={16} /></button>
      </div>
    );
  }

  return (
    <div className="player" role="region" aria-label="Audio player">
      <div className="player-info">
        <div className="player-cover"><BookCover book={book} showAuthor={false} /></div>
        <div className="player-titles">
          <span className="player-kicker">{chapter ? `Listening · ${chapterLabel(section)}` : "Ready to listen"}</span>
          <strong>{chapter?.title ?? book.title}</strong>
        </div>
      </div>

      <div className="player-main">
        <div className="player-controls">
          <button className="player-btn" onClick={() => n.seek(n.index - 1)} aria-label="Back a sentence" disabled={!chapter}>
            <Icon name="back15" size={18} />
          </button>
          <button
            className="player-play"
            onClick={() => (n.playing ? n.pause() : chapter ? n.play() : onChapter(0))}
            aria-label={n.playing ? "Pause" : "Play"}
          >
            <Icon name={n.playing ? "pause" : "play"} size={20} fill />
          </button>
          <button className="player-btn" onClick={() => n.seek(n.index + 1)} aria-label="Forward a sentence" disabled={!chapter}>
            <Icon name="fwd15" size={18} />
          </button>
        </div>
        <div className="player-progress">
          <input
            type="range"
            min={0}
            max={Math.max(0, n.total - 1)}
            value={n.index}
            onChange={(e) => n.seek(Number(e.target.value))}
            aria-label="Position in chapter"
            style={{ "--p": `${n.total > 1 ? (n.index / (n.total - 1)) * 100 : 0}%` } as React.CSSProperties}
          />
          <span>{chapter ? `~${n.minutesLeft} min left` : "—"}</span>
        </div>
      </div>

      <div className="player-options">
        <label className="player-select" title="Playback speed">
          <Icon name="speed" size={15} />
          <select value={n.rate} onChange={(e) => n.setRate(Number(e.target.value))} aria-label="Playback speed">
            {SPEEDS.map((s) => <option key={s} value={s}>{s}×</option>)}
          </select>
        </label>
        <label className="player-select" title="Chapter">
          <Icon name="list" size={15} />
          <select value={section} onChange={(e) => onChapter(Number(e.target.value))} aria-label="Chapter">
            {section < 0 && <option value={-1}>Choose a chapter</option>}
            {chapters.map((c, i) => <option key={c.id} value={i}>{i + 1}. {c.title}</option>)}
          </select>
        </label>
        {n.voices.length > 1 && (
          <label className="player-select player-voice" title="Voice">
            <Icon name="mic" size={15} />
            <select value={n.voiceName} onChange={(e) => n.setVoice(e.target.value)} aria-label="Voice">
              {n.voices.map((v) => <option key={v.name} value={v.name}>{v.name.replace(/^Microsoft |Google /, "").replace(/ - .*$/, "")}</option>)}
            </select>
          </label>
        )}
        <label className="player-follow">
          <input type="checkbox" checked={follow} onChange={(e) => onFollow(e.target.checked)} /> Follow along
        </label>
        <button className="btn btn-ghost btn-icon btn-sm" onClick={onClose} aria-label="Close player"><Icon name="close" size={16} /></button>
      </div>
    </div>
  );
}
