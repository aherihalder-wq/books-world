"use client";

import { useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { getKey, publishToGitHub, REPO, SITE_URL, TOKEN_HELP_URL, unlockWithKey } from "@/lib/publish";
import { useLibrary } from "@/lib/store";

/** Paste-your-key form, with short steps for making the key on GitHub. */
export function KeyForm({ onDone }: { onDone: () => void }) {
  const [key, setKey] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  return (
    <form
      className="key-form"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError("");
        try {
          await unlockWithKey(key);
          onDone();
        } catch (err) {
          setError(err instanceof Error ? err.message : "That didn’t work. Try again.");
          setBusy(false);
        }
      }}
    >
      <details className="key-help">
        <summary>How do I get my GitHub key? (one time, about 1 minute)</summary>
        <ol>
          <li>
            Open <a href={TOKEN_HELP_URL} target="_blank" rel="noreferrer">GitHub → New fine-grained token</a> (signed in as {REPO.split("/")[0]}).
          </li>
          <li>Name it “Books World”, and pick an expiry date.</li>
          <li>Under <strong>Repository access</strong>, choose <strong>Only select repositories</strong> → <strong>{REPO.split("/")[1]}</strong>.</li>
          <li>Under <strong>Permissions → Repository permissions</strong>, set <strong>Contents</strong> to <strong>Read and write</strong>.</li>
          <li>Click <strong>Generate token</strong>, copy it, and paste it below.</li>
        </ol>
      </details>
      <input
        className="input"
        type="password"
        autoComplete="off"
        value={key}
        onChange={(e) => setKey(e.target.value)}
        placeholder="Paste your GitHub key (github_pat_…)"
        aria-label="GitHub key"
      />
      {error && <p className="login-error" role="alert">{error}</p>}
      <button className="btn btn-primary" type="submit" disabled={busy || !key.trim()}>
        {busy ? "Checking…" : "Unlock"}
      </button>
      <p className="hint">The key is kept only in this browser. Anyone without it can read your library but can’t change it.</p>
    </form>
  );
}

/** Full-page lock in front of the studio on the live website. */
export function KeyGate() {
  return (
    <main className="login">
      <div className="login-card login-card--wide">
        <span className="login-icon"><Icon name="lock" size={22} /></span>
        <h1>Creator studio</h1>
        <p>This part of the library is private. Unlock it with your GitHub key to write, edit and publish.</p>
        <KeyForm onDone={() => window.location.reload()} />
        <a href={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/`} className="login-back">Back to the library</a>
      </div>
    </main>
  );
}

/** Sends your published books to the live website. */
export function PublishButton() {
  const { data, media } = useLibrary();
  const [open, setOpen] = useState(false);
  const [needKey, setNeedKey] = useState(false);
  const [step, setStep] = useState("");
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);

  const publish = async () => {
    setResult(null);
    if (!getKey()) {
      setNeedKey(true);
      return;
    }
    setNeedKey(false);
    try {
      const { books } = await publishToGitHub(data, media, setStep);
      setResult({ ok: true, text: `Sent ${books} ${books === 1 ? "book" : "books"} to your website. It updates in about 2 minutes.` });
    } catch (err) {
      setResult({ ok: false, text: err instanceof Error ? err.message : "Publishing failed. Try again." });
    }
    setStep("");
  };

  return (
    <>
      <button className="btn btn-sm btn-primary" onClick={() => { setOpen(true); setResult(null); setNeedKey(false); }}>
        <Icon name="globe" size={14} /> Publish to website
      </button>
      {open && (
        <div className="modal-backdrop" onClick={() => !step && setOpen(false)}>
          <div className="modal modal-sm" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Publish to website">
            <div className="modal-head">
              <h2>Publish to your website</h2>
              <button className="btn btn-ghost btn-icon btn-sm" onClick={() => setOpen(false)} disabled={!!step} aria-label="Close">
                <Icon name="close" size={16} />
              </button>
            </div>
            <div className="modal-body">
              {needKey ? (
                <>
                  <p className="hint">To publish, connect your GitHub key once.</p>
                  <KeyForm onDone={publish} />
                </>
              ) : (
                <>
                  <p>
                    Every book marked <strong>Published</strong> and <strong>Public</strong> goes online with its published chapters and pictures.
                    Drafts stay private.
                  </p>
                  {step && <p className="publish-step"><span className="spinner" /> {step}</p>}
                  {result && (
                    <p className={result.ok ? "publish-ok" : "login-error"} role="status">
                      {result.text}{" "}
                      {result.ok && <a href={SITE_URL} target="_blank" rel="noreferrer">Open website</a>}
                    </p>
                  )}
                </>
              )}
            </div>
            {!needKey && (
              <div className="modal-foot">
                <button className="btn" onClick={() => setOpen(false)} disabled={!!step}>Close</button>
                <button className="btn btn-primary" onClick={publish} disabled={!!step}>
                  <Icon name="globe" size={15} /> {result?.ok ? "Publish again" : "Publish now"}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
