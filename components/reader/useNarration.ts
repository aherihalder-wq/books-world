"use client";

/**
 * Read-aloud using the browser's built-in voices (Web Speech API).
 *
 * This is the free, works-today version of "Listen to this book". Edge's "Natural" voices
 * sound very good; other browsers vary. Later this hook can play pre-generated AI narration
 * or your own recorded audio instead (see docs/ARCHITECTURE.md §8) without changing the player UI.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

interface Chunk {
  text: string;
  block: number;
}

/** Split long paragraphs into sentence groups: some browsers stop speaking long utterances. */
function toChunks(blocks: string[]): Chunk[] {
  const out: Chunk[] = [];
  blocks.forEach((text, block) => {
    const sentences = text.match(/[^.!?…]+[.!?…]+["'’”)]*\s*|[^.!?…]+$/g) ?? [text];
    let buf = "";
    for (const s of sentences) {
      if ((buf + s).length > 220 && buf) {
        out.push({ text: buf.trim(), block });
        buf = "";
      }
      buf += s;
    }
    if (buf.trim()) out.push({ text: buf.trim(), block });
  });
  return out;
}

function pickVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | undefined {
  const en = voices.filter((v) => v.lang?.toLowerCase().startsWith("en"));
  const prefs = [/natural/i, /neural/i, /google uk english female/i, /samantha/i, /daniel/i, /google us english/i, /aria|jenny|sonia|libby/i];
  for (const re of prefs) {
    const v = en.find((x) => re.test(x.name));
    if (v) return v;
  }
  return en.find((v) => v.default) ?? en[0] ?? voices[0];
}

export function useNarration(blocks: string[], onFinished: () => void) {
  const chunks = useMemo(() => toChunks(blocks), [blocks]);
  const [supported, setSupported] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [index, setIndex] = useState(0);
  const [rate, setRateState] = useState(1);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [voiceName, setVoiceName] = useState("");

  const token = useRef(0);
  const chunksRef = useRef(chunks);
  const rateRef = useRef(rate);
  const voiceRef = useRef<SpeechSynthesisVoice | undefined>(undefined);
  const finishedRef = useRef(onFinished);
  const indexRef = useRef(0);
  chunksRef.current = chunks;
  finishedRef.current = onFinished;

  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    setSupported(true);
    const load = () => {
      const list = window.speechSynthesis.getVoices();
      setVoices(list);
      if (!voiceRef.current && list.length) {
        const v = pickVoice(list);
        voiceRef.current = v;
        setVoiceName(v?.name ?? "");
      }
    };
    load();
    window.speechSynthesis.addEventListener("voiceschanged", load);
    return () => {
      window.speechSynthesis.removeEventListener("voiceschanged", load);
      token.current++;
      window.speechSynthesis.cancel();
    };
  }, []);

  const speak = useCallback((i: number) => {
    const synth = window.speechSynthesis;
    const my = ++token.current;
    synth.cancel();
    const list = chunksRef.current;
    if (i >= list.length) {
      setPlaying(false);
      indexRef.current = 0;
      setIndex(0);
      finishedRef.current();
      return;
    }
    indexRef.current = i;
    setIndex(i);
    setPlaying(true);
    const u = new SpeechSynthesisUtterance(list[i].text);
    u.rate = rateRef.current;
    if (voiceRef.current) {
      u.voice = voiceRef.current;
      u.lang = voiceRef.current.lang;
    }
    u.onend = () => {
      if (token.current === my) speak(i + 1);
    };
    u.onerror = (e) => {
      if (token.current === my && e.error !== "interrupted" && e.error !== "canceled") setPlaying(false);
    };
    synth.speak(u);
  }, []);

  const pause = useCallback(() => {
    token.current++;
    window.speechSynthesis?.cancel();
    setPlaying(false);
  }, []);

  const play = useCallback((from?: number) => speak(from ?? indexRef.current), [speak]);

  const seek = useCallback(
    (i: number) => {
      const clamped = Math.max(0, Math.min(i, chunksRef.current.length - 1));
      if (playing) speak(clamped);
      else {
        indexRef.current = clamped;
        setIndex(clamped);
      }
    },
    [playing, speak]
  );

  const setRate = useCallback(
    (r: number) => {
      rateRef.current = r;
      setRateState(r);
      if (playing) speak(indexRef.current);
    },
    [playing, speak]
  );

  const setVoice = useCallback(
    (name: string) => {
      voiceRef.current = voices.find((v) => v.name === name);
      setVoiceName(name);
      if (playing) speak(indexRef.current);
    },
    [voices, playing, speak]
  );

  /** Jump to the start of a given readable block (e.g. the paragraph the reader tapped). */
  const seekBlock = useCallback(
    (block: number) => {
      const i = chunksRef.current.findIndex((c) => c.block === block);
      if (i >= 0) seek(i);
    },
    [seek]
  );

  // A new chapter: reset position (the caller decides whether to keep playing).
  useEffect(() => {
    indexRef.current = 0;
    setIndex(0);
  }, [chunks]);

  const wordsLeft = chunks.slice(index).reduce((s, c) => s + c.text.split(/\s+/).length, 0);

  return {
    supported,
    playing,
    index,
    total: chunks.length,
    block: chunks[index]?.block ?? -1,
    rate,
    voices: voices.filter((v) => v.lang?.toLowerCase().startsWith("en")),
    voiceName,
    minutesLeft: Math.max(0, Math.round(wordsLeft / (160 * rate))),
    play,
    pause,
    seek,
    seekBlock,
    setRate,
    setVoice,
  };
}

export type Narration = ReturnType<typeof useNarration>;
