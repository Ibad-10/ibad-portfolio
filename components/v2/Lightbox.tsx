"use client";
/* eslint-disable @next/next/no-img-element */
import { useEffect, useRef } from "react";
import { PHOTOS } from "@/lib/site";

export function Lightbox({ index, setIndex }: { index: number; setIndex: (i: number) => void }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const open = index >= 0;
  const N = PHOTOS.length;

  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    return () => opener?.focus({ preventScroll: true });
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIndex(-1);
      if (e.key === "ArrowRight") setIndex((index + 1) % N);
      if (e.key === "ArrowLeft") setIndex((index - 1 + N) % N);
      if (e.key === "Tab") {
        // keep focus inside the viewer: the page behind it is covered
        const btns = Array.from(boxRef.current?.querySelectorAll("button") ?? []);
        const at = btns.indexOf(document.activeElement as HTMLButtonElement);
        e.preventDefault();
        btns[(at + (e.shiftKey ? -1 : 1) + btns.length) % btns.length]?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, index, N, setIndex]);

  if (!open) return null;
  return (
    <div ref={boxRef} className="lb" role="dialog" aria-modal="true" aria-label="Photograph viewer" onClick={(e) => e.target === e.currentTarget && setIndex(-1)}>
      <img src={PHOTOS[index]} alt={`Photograph ${index + 1} of ${N} by Ibad Zuberi`} />
      <button type="button" className="nav-b l" aria-label="Previous photograph" onClick={(e) => { e.stopPropagation(); setIndex((index - 1 + N) % N); }}>←</button>
      <button type="button" className="nav-b r" aria-label="Next photograph" onClick={(e) => { e.stopPropagation(); setIndex((index + 1) % N); }}>→</button>
      <div className="info">{index + 1} / {N} · Esc to close</div>
      <button ref={closeRef} type="button" className="x" onClick={() => setIndex(-1)}>Close</button>
    </div>
  );
}
