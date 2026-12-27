"use client";

import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type MutableRefObject, type RefObject } from "react";
import "./board.css";

export interface Film {
  url: string;
  name: string;
  duration?: number;
  pos?: string;
  cover?: number;
  /** what stays in the middle on a phone, when that differs from the computer */
  phonePos?: string;
  /** width / height */
  aspect?: number;
  /** a still picture shown before the video is pressed (phones) */
  poster?: string;
}

export type BoardSection =
  | { kind: "wide"; title: string; text: string; big: Film; small: Film[] }
  | { kind: "upright"; title: string; text: string; films: Film[] };

/** every video block registers a way to be silenced, so only one thing ever has sound */
type Bus = MutableRefObject<Set<() => void>>;
const quiet = (bus: Bus, except: () => void) => bus.current.forEach((f) => f !== except && f());

export const coverOf = (f: Film) => f.cover ?? Math.round((f.duration ?? 10) * 4) / 10;
export const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
export const play = (v: HTMLVideoElement | null) => v?.play().catch(() => {});
const toggle = (v: HTMLVideoElement) => (v.paused ? play(v) : v.pause());

type AnyVideo = HTMLVideoElement & { webkitRequestFullscreen?: () => void; webkitEnterFullscreen?: () => void };
function fullscreen(v: HTMLVideoElement | null) {
  if (!v) return;
  const x = v as AnyVideo;
  if (x.requestFullscreen) x.requestFullscreen().catch(() => {});
  else (x.webkitRequestFullscreen ?? x.webkitEnterFullscreen)?.call(x);
}

export const onActivate = (fn: () => void) => (e: KeyboardEvent) => {
  if (e.key === "Enter" || e.key === " ") {
    e.preventDefault();
    fn();
  }
};

/** loads a block's videos shortly before it is reached, plays them only while it is on screen */
function useOnScreen(ref: RefObject<HTMLElement | null>, load: () => void, enter: () => void, leave: () => void) {
  const fns = useRef({ load, enter, leave });
  useEffect(() => {
    fns.current = { load, enter, leave };
  });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const near = new IntersectionObserver(([e]) => e.isIntersecting && fns.current.load(), { rootMargin: "100% 0px" });
    const on = new IntersectionObserver(
      ([e]) => {
        if (document.fullscreenElement) return;
        if (e.isIntersecting) {
          fns.current.load();
          fns.current.enter();
        } else fns.current.leave();
      },
      { rootMargin: "-10% 0px" }
    );
    near.observe(el);
    on.observe(el);
    return () => {
      near.disconnect();
      on.disconnect();
    };
  }, [ref]);
}

const setSrc = (v: HTMLVideoElement | null, src: string, preload: "auto" | "metadata") => {
  if (v && !v.getAttribute("src")) {
    v.preload = preload;
    v.src = src;
  }
};

export const Arrows = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
    <path d="M14 4h6v6M20 4l-6.5 6.5M10 20H4v-6M4 20l6.5-6.5" />
  </svg>
);
export const Speaker = ({ on }: { on: boolean }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
    <path d="M3 9h4l5-4v14l-5-4H3z" fill="currentColor" />
    <path d={on ? "M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" : "M16 9l6 6M22 9l-6 6"} />
  </svg>
);

function Controls({ sound, onSound, onFull }: { sound: boolean; onSound: () => void; onFull: () => void }) {
  return (
    <div className="mvb-ctrl">
      <button type="button" aria-label="Sound" aria-pressed={sound} onClick={onSound}>
        <Speaker on={sound} />
      </button>
      <button type="button" aria-label="Full screen" onClick={onFull}>
        <Arrows />
      </button>
    </div>
  );
}

/** one wide video, with the section's other videos as little squares that wait for a click */
function Wide({ bus, big, small = [], title, text, banner }: { bus: Bus; big: Film; small?: Film[]; title?: string; text?: string; banner?: boolean }) {
  const root = useRef<HTMLElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const minis = useRef<(HTMLVideoElement | null)[]>([]);
  const playing = useRef<number | null>(null); // which little square is playing
  const [active, setActive] = useState<number | null>(null);
  const [sound, setSound] = useState(false);

  const bigSound = useCallback((on: boolean) => {
    if (video.current) video.current.muted = !on;
    setSound(on);
  }, []);

  const stopSmall = useCallback(() => {
    const i = playing.current;
    if (i === null) return;
    const m = minis.current[i];
    if (m) {
      m.pause();
      m.muted = true;
      m.currentTime = coverOf(small[i]); // its cover comes back
    }
    playing.current = null;
    setActive(null);
  }, [small]);

  const calm = useCallback(() => {
    bigSound(false);
    stopSmall();
  }, [bigSound, stopSmall]);

  useEffect(() => {
    const set = bus.current;
    set.add(calm);
    return () => {
      set.delete(calm);
    };
  }, [bus, calm]);

  const soundOn = (fromStart: boolean) => {
    quiet(bus, calm);
    stopSmall();
    if (fromStart && video.current) video.current.currentTime = 0;
    bigSound(true);
    play(video.current);
  };

  const startSmall = (i: number) => {
    const m = minis.current[i];
    if (!m) return;
    quiet(bus, calm);
    bigSound(false);
    if (playing.current !== i) {
      stopSmall();
      m.currentTime = 0;
      playing.current = i;
      setActive(i);
    }
    video.current?.pause();
    m.muted = false;
    play(m);
  };

  const pressSmall = (i: number) => {
    if (document.fullscreenElement) return;
    if (playing.current === i) {
      stopSmall();
      play(video.current);
    } else startSmall(i);
  };

  useOnScreen(
    root,
    () => {
      setSrc(video.current, still() ? `${big.url}#t=0.1` : big.url, "auto");
      small.forEach((f, i) => setSrc(minis.current[i], `${f.url}#t=${coverOf(f)}`, "metadata"));
    },
    () => {
      if (playing.current === null && !still()) play(video.current);
    },
    () => {
      calm();
      video.current?.pause();
    }
  );

  const press = () => {
    if (!document.fullscreenElement && video.current) toggle(video.current);
  };

  return (
    <section ref={root} className={`mvb-wide${banner ? " mvb-banner" : ""}`} aria-label={title || big.name}>
      <video
        ref={video}
        className="mvb-fill"
        style={{ objectPosition: big.pos }}
        muted
        loop
        playsInline
        preload="none"
        tabIndex={0}
        aria-label={`${big.name}: play or pause`}
        onClick={press}
        onKeyDown={onActivate(press)}
      />
      {title && (
        <div className="mvb-info">
          <h2>{title}</h2>
          {text && <p>{text}</p>}
        </div>
      )}
      {small.length > 0 && (
        <div className="mvb-minis">
          {small.map((f, i) => (
            <div key={f.url} className={`mvb-mini${active === i ? " on" : ""}`}>
              <video
                ref={(el) => {
                  minis.current[i] = el;
                }}
                className="mvb-fill"
                style={{ objectPosition: f.pos }}
                muted
                loop
                playsInline
                preload="none"
              />
              <button type="button" className="mvb-hit" aria-label={`${active === i ? "Stop" : "Play"} ${f.name}`} onClick={() => pressSmall(i)}>
                <span className="mvb-go" aria-hidden="true">
                  ▶
                </span>
              </button>
              <button
                type="button"
                className="mvb-full"
                aria-label={`${f.name}, full screen`}
                onClick={() => {
                  startSmall(i);
                  fullscreen(minis.current[i]);
                }}
              >
                <Arrows />
              </button>
            </div>
          ))}
        </div>
      )}
      <Controls
        sound={sound}
        onSound={() => (sound ? bigSound(false) : soundOn(true))}
        onFull={() => {
          soundOn(false);
          fullscreen(video.current);
        }}
      />
    </section>
  );
}

/** one upright video of the side-by-side row */
function Tall({ bus, film }: { bus: Bus; film: Film }) {
  const root = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [sound, setSound] = useState(false);

  const calm = useCallback(() => {
    if (video.current) video.current.muted = true;
    setSound(false);
  }, []);

  useEffect(() => {
    const set = bus.current;
    set.add(calm);
    return () => {
      set.delete(calm);
    };
  }, [bus, calm]);

  useOnScreen(
    root,
    () => setSrc(video.current, still() ? `${film.url}#t=0.1` : film.url, "auto"),
    () => {
      if (!still()) play(video.current);
    },
    () => {
      calm();
      video.current?.pause();
    }
  );

  const soundOn = (fromStart: boolean) => {
    const v = video.current;
    if (!v) return;
    quiet(bus, calm);
    if (fromStart) v.currentTime = 0;
    v.muted = false;
    setSound(true);
    play(v);
  };
  const press = () => {
    if (!document.fullscreenElement && video.current) toggle(video.current);
  };

  return (
    <div ref={root} className="mvb-tall">
      <video
        ref={video}
        className="mvb-fill"
        muted
        loop
        playsInline
        preload="none"
        tabIndex={0}
        aria-label={`${film.name}: play or pause`}
        onClick={press}
        onKeyDown={onActivate(press)}
      />
      <Controls
        sound={sound}
        onSound={() => (sound ? calm() : soundOn(true))}
        onFull={() => {
          soundOn(false);
          fullscreen(video.current);
        }}
      />
    </div>
  );
}

function Upright({ bus, title, text, films }: { bus: Bus; title: string; text: string; films: Film[] }) {
  return (
    <section className="mvb-upright" aria-label={title}>
      <div className="mvb-wrap">
        <div className="mvb-info">
          <h2>{title}</h2>
          {text && <p>{text}</p>}
        </div>
        <div className="mvb-row">
          {films.map((f) => (
            <Tall key={f.url} bus={bus} film={f} />
          ))}
        </div>
      </div>
    </section>
  );
}

/**
 * Movement on a computer: a banner film across the whole window, the word MOVEMENT, then one screen per section. The wide videos loop
 * silently (click to pause); sound only comes from the speaker; the little squares wait to be pressed.
 */
export default function MovementBoard({ banner, sections }: { banner: Film | null; sections: BoardSection[] }) {
  const bus = useRef(new Set<() => void>());
  const top = useRef<HTMLDivElement>(null);

  // the menu starts below the banner and then stays put while the page scrolls
  useEffect(() => {
    const root = document.documentElement;
    const update = () => root.style.setProperty("--mvb-drop", `${Math.max(0, (top.current?.offsetHeight ?? 0) - window.scrollY)}px`);
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      root.style.removeProperty("--mvb-drop");
    };
  }, []);

  // the browser's player bar only exists while a video really is in full screen
  useEffect(() => {
    const update = () => {
      const full = document.fullscreenElement;
      document.querySelectorAll<HTMLVideoElement>(".mvb video").forEach((v) => (v.controls = v === full));
    };
    document.addEventListener("fullscreenchange", update);
    return () => document.removeEventListener("fullscreenchange", update);
  }, []);

  return (
    <div className="mvb">
      <div ref={top}>
        {banner && <Wide bus={bus} big={banner} banner />}
        <p className="mvb-title">Movement</p>
      </div>
      {sections.map((s) =>
        s.kind === "wide" ? (
          <Wide key={s.title} bus={bus} title={s.title} text={s.text} big={s.big} small={s.small} />
        ) : (
          <Upright key={s.title} bus={bus} title={s.title} text={s.text} films={s.films} />
        )
      )}
    </div>
  );
}
