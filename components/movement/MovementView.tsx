"use client";

import { useSyncExternalStore } from "react";
import MovementCinema, { type Clip } from "./MovementCinema";
import MovementBoard, { type BoardSection, type Film } from "./MovementBoard";

/** the same width at which the menu column gives way to the MENU button */
const COMPUTER = "(min-width: 1001px)";
const subscribe = (onChange: () => void) => {
  const mq = window.matchMedia(COMPUTER);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
};

/** Computers get the scrolling page; phones and small windows get the full-screen film with its timeline. */
export default function MovementView({ clips, banner, sections }: { clips: Clip[]; banner: Film | null; sections: BoardSection[] }) {
  const computer = useSyncExternalStore(
    subscribe,
    () => window.matchMedia(COMPUTER).matches,
    () => null
  );
  // until the window width is known, plain black: neither version starts loading video
  if (computer === null) return <div style={{ minHeight: "100vh" }} />;
  return computer ? <MovementBoard banner={banner} sections={sections} /> : <MovementCinema clips={clips} />;
}
