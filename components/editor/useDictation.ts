"use client";

/**
 * Voice-to-text using the browser's speech recognition (Web Speech API).
 * Works in Chrome and Edge today. A higher-quality, any-browser version (record → transcription API)
 * is planned in docs/ARCHITECTURE.md §7.
 *
 * Spoken commands: "comma", "full stop" / "period", "question mark", "new paragraph".
 */
import { useCallback, useEffect, useRef, useState } from "react";

/* eslint-disable @typescript-eslint/no-explicit-any */
type Recognition = any;

export function cleanDictation(text: string): string {
  return text
    .replace(/\s*\b(comma)\b/gi, ",")
    .replace(/\s*\b(full stop|period)\b/gi, ".")
    .replace(/\s*\bquestion mark\b/gi, "?")
    .replace(/\s*\bexclamation (mark|point)\b/gi, "!")
    .replace(/\s+([,.?!])/g, "$1")
    .trim();
}

export function useDictation(onFinal: (text: string) => void) {
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState("");
  const [error, setError] = useState("");
  const rec = useRef<Recognition>(null);
  const want = useRef(false);
  const finalRef = useRef(onFinal);
  finalRef.current = onFinal;

  useEffect(() => {
    const w = window as any;
    setSupported(!!(w.SpeechRecognition || w.webkitSpeechRecognition));
    return () => {
      want.current = false;
      rec.current?.stop();
    };
  }, []);

  const start = useCallback(() => {
    const w = window as any;
    const SR = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SR) {
      setError("Voice typing works in Chrome and Edge. This browser doesn’t support it yet.");
      return;
    }
    const r: Recognition = new SR();
    r.continuous = true;
    r.interimResults = true;
    r.lang = navigator.language || "en-US";
    r.onresult = (e: any) => {
      let partial = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i];
        if (res.isFinal) finalRef.current(res[0].transcript);
        else partial += res[0].transcript;
      }
      setInterim(partial);
    };
    r.onerror = (e: any) => {
      if (e.error === "not-allowed" || e.error === "service-not-allowed") {
        setError("Microphone access was blocked. Allow it in the browser’s address bar, then try again.");
        want.current = false;
      } else if (e.error !== "no-speech" && e.error !== "aborted") {
        setError(`Voice typing stopped (${e.error}).`);
      }
    };
    r.onend = () => {
      // Browsers stop after a pause; keep listening until you press stop.
      if (want.current) {
        try {
          r.start();
          return;
        } catch {}
      }
      setListening(false);
      setInterim("");
    };
    rec.current = r;
    want.current = true;
    setError("");
    try {
      r.start();
      setListening(true);
    } catch {
      setError("Couldn’t start the microphone.");
    }
  }, []);

  const stop = useCallback(() => {
    want.current = false;
    rec.current?.stop();
    setListening(false);
    setInterim("");
  }, []);

  return { supported, listening, interim, error, start, stop, toggle: () => (want.current ? stop() : start()), clearError: () => setError("") };
}
