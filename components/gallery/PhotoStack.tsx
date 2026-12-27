"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { resizedUrl, VIEWER_SIZES } from "@/lib/sanityResize";
import { inertEverythingElse } from "@/lib/inert";
import type { CollagePhoto } from "./PhotoViewer";
import "./photo-stack.css";

export interface StackPhoto extends CollagePhoto {
  /** width / height of the photo */
  ar: number;
}

/** the smallest of the standard (pre-warmed) widths that is sharp when the photo spans the whole screen */
const fullWidth = () => {
  const needed = window.innerWidth * Math.min(window.devicePixelRatio || 1, 2);
  return VIEWER_SIZES.find((w) => w >= needed) ?? VIEWER_SIZES[VIEWER_SIZES.length - 1];
};

/**
 * Editorials, full screen: the shoot's photos one under another, each as wide as the screen. Scroll to see them,
 * Esc or the cross to leave. Phones get the same photos as computers, so horizontal ones stay horizontal.
 *
 *   const { openAt, warm, viewer } = usePhotoStack(title, photos);
 */
export function usePhotoStack(title: string, photos: StackPhoto[]) {
  const [open, setOpen] = useState<number | null>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const warmed = useRef<Set<string>>(new Set());

  const warm = useCallback(
    (index: number) => {
      const photo = photos[index];
      if (!photo || typeof window === "undefined") return;
      const url = resizedUrl(photo.src, fullWidth());
      if (warmed.current.has(url)) return;
      warmed.current.add(url);
      new window.Image().src = url;
    },
    [photos]
  );

  const openAt = useCallback((index: number, el: HTMLElement) => {
    openerRef.current = el;
    setOpen(index);
  }, []);
  const close = useCallback(() => setOpen(null), []);

  // back on the page, keyboard focus returns to what opened the photos
  const wasOpen = useRef(false);
  useEffect(() => {
    if (open === null && wasOpen.current) openerRef.current?.focus({ preventScroll: true });
    wasOpen.current = open !== null;
  }, [open]);

  const viewer: ReactNode = open !== null ? <Stack title={title} photos={photos} at={open} onClose={close} /> : null;
  return { openAt, warm, viewer };
}

function Stack({ title, photos, at, onClose }: { title: string; photos: StackPhoto[]; at: number; onClose: () => void }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [width] = useState(fullWidth);

  // start at the photo that was tapped (each photo's space is known before it has loaded)
  useLayoutEffect(() => {
    const box = scrollRef.current;
    const photo = box?.children[at] as HTMLElement | undefined;
    if (box && photo && at > 0) box.scrollTop = photo.offsetTop - Math.max(0, (box.clientHeight - photo.offsetHeight) / 2);
  }, [at]);

  useEffect(() => {
    const inerted = inertEverythingElse(rootRef.current);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    scrollRef.current?.focus({ preventScroll: true });
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", key);
    return () => {
      inerted.forEach((el) => el.removeAttribute("inert"));
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", key);
    };
  }, [onClose]);

  return (
    <div ref={rootRef} className="ps" role="dialog" aria-modal="true" aria-label={`${title}: ${photos.length} photos`}>
      <div ref={scrollRef} className="ps-scroll" tabIndex={-1}>
        {photos.map((p, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={p.src} className="ps-img" src={resizedUrl(p.src, width)} alt={p.alt} style={{ aspectRatio: p.ar }} loading={i === at ? "eager" : "lazy"} draggable={false} />
        ))}
      </div>
      <button type="button" className="ps-close" aria-label="Close" onClick={onClose}>
        &#215;
      </button>
    </div>
  );
}
