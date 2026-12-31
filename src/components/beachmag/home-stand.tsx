"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { onNewYearMidnight, useEdition } from "@/lib/edition";
import { BeachFigure } from "./beach-figure";
import type { BoardText } from "./new-year-art";

// The ball drop, three seconds long: the buoy slides down the mast while the
// board counts, then the year turns over and the fireworks go up. The movement
// is in newyear.css, under .is-dropping.
const COUNT: [BoardText, number][] = [["3", 0], ["2", 500], ["1", 1000], ["2027", 1500]];
const DROP_MS = 3000;

/**
 * The homepage's lifeguard stand. At New Year it is the site's ball drop, played
 * by the button beside it, or once by itself if the page is open and visible
 * when the year turns. With reduced motion the finished art stays still and
 * the button is hidden.
 */
export function HomeStand() {
  const edition = useEdition();
  const [board, setBoard] = useState<BoardText>("2027");
  const [dropping, setDropping] = useState(false);
  const [landed, setLanded] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const stop = useCallback(() => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  }, []);

  const drop = useCallback(() => {
    if (timers.current.length || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setDropping(true);
    setLanded(false);
    timers.current = [
      ...COUNT.map(([text, at]) => setTimeout(() => setBoard(text), at)),
      setTimeout(() => {
        timers.current = [];
        setDropping(false);
        setLanded(true);
      }, DROP_MS),
    ];
  }, []);

  useEffect(() => onNewYearMidnight(drop), [drop]);
  // Leaving New Year (or the page) partway through puts the art back at rest.
  useEffect(() => {
    if (edition !== "newyear") return;
    return () => {
      stop();
      setBoard("2027");
      setDropping(false);
      setLanded(false);
    };
  }, [edition, stop]);

  return (
    <>
      {/* The lifeguard stand from the beach drawing, faint behind the masthead. */}
      <BeachFigure name="lifeguard-stand" className={`lifeguard-drawing${dropping ? " is-dropping" : ""}`} board={board} />
      <div className="newyear-drop">
        <button type="button" onClick={drop} aria-disabled={dropping}>
          Drop the ball
          <svg viewBox="0 0 12 8" aria-hidden="true"><path d="M1.5 1.5L6 6L10.5 1.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </button>
        <span className="sr-only" role="status">{landed ? "The ball has dropped. Happy New Year, 2027!" : ""}</span>
      </div>
    </>
  );
}
