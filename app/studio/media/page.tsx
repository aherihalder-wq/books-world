import { MediaBrowser } from "@/components/studio/MediaBrowser";

export default function MediaPage() {
  return (
    <div className="dash">
      <header className="dash-head">
        <div>
          <p className="eyebrow">Your artwork, in one place</p>
          <h1>Media library</h1>
        </div>
      </header>
      <MediaBrowser />
    </div>
  );
}
