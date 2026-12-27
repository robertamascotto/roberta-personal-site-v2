"use client";

import { useSyncExternalStore } from "react";
import MovementBoard, { type BoardSection, type Film } from "./MovementBoard";
import MovementPhone from "./MovementPhone";

/** the same width at which the menu column gives way to the MENU button */
const COMPUTER = "(min-width: 1001px)";
const subscribe = (onChange: () => void) => {
  const mq = window.matchMedia(COMPUTER);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
};

/** Computers and phones (or small windows) each get their own layout of the same videos. */
export default function MovementView({ banner, sections }: { banner: Film | null; sections: BoardSection[] }) {
  const computer = useSyncExternalStore(
    subscribe,
    () => window.matchMedia(COMPUTER).matches,
    () => null
  );
  // until the window width is known, plain black: neither version starts loading video
  if (computer === null) return <div style={{ minHeight: "100vh" }} />;
  return computer ? <MovementBoard banner={banner} sections={sections} /> : <MovementPhone banner={banner} sections={sections} />;
}
