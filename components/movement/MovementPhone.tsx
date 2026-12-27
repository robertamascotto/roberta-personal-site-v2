"use client";

import { useCallback, useEffect, useRef, useState, type MutableRefObject, type RefObject } from "react";
import { Arrows, Speaker, coverOf, onActivate, play, still, type BoardSection, type Film } from "./MovementBoard";
import "./phone.css";

/** what every video on the page can be told to do, so only one thing ever plays with sound */
type Handle = {
  /** something else is starting: go quiet (the banner keeps looping, the others stop) */
  calm: () => void;
  /** the full-screen viewer opens: everything stops */
  hold: () => void;
  /** the viewer closes: what was looping carries on */
  release: () => void;
};
type Bus = MutableRefObject<Set<Handle>>;

/**
 * One video. "banner" loops by itself; "big" (a section's main film) and "clip" (under See more) show a still and
 * wait to be pressed, then play with sound.
 */
function Player({ bus, film, kind, viewing, onFull }: { bus: Bus; film: Film; kind: "banner" | "big" | "clip"; viewing: RefObject<boolean>; onFull: () => void }) {
  const auto = kind === "banner";
  const root = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const started = useRef(false);
  const visible = useRef(false);
  const held = useRef(false);
  const me = useRef<Handle | null>(null);
  const [playing, setPlaying] = useState(false);
  const [touched, setTouched] = useState(false);
  const [sound, setSound] = useState(false);
  const [aspect, setAspect] = useState(film.aspect);

  const mute = useCallback(() => {
    if (video.current) video.current.muted = true;
    setSound(false);
  }, []);

  useEffect(() => {
    const handle: Handle = {
      calm: () => {
        mute();
        if (!auto) video.current?.pause();
      },
      hold: () => {
        held.current = auto && !!video.current && !video.current.paused;
        mute();
        video.current?.pause();
      },
      release: () => {
        if (held.current && visible.current) play(video.current);
        held.current = false;
      },
    };
    me.current = handle;
    const set = bus.current;
    set.add(handle);
    return () => {
      set.delete(handle);
    };
  }, [bus, auto, mute]);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        visible.current = e.isIntersecting;
        if (viewing.current) return;
        if (e.isIntersecting) {
          if (auto && !still()) play(video.current);
        } else {
          video.current?.pause();
          mute();
        }
      },
      { threshold: kind === "clip" ? 0.35 : 0.45 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [auto, kind, mute, viewing]);

  const quietOthers = () => bus.current.forEach((h) => h !== me.current && h.calm());

  const start = () => {
    const v = video.current;
    if (!v) return;
    quietOthers();
    if (!started.current) {
      started.current = true;
      v.currentTime = 0;
    }
    setTouched(true);
    v.muted = false;
    setSound(true);
    play(v);
  };

  const press = () => {
    const v = video.current;
    if (!v) return;
    if (!v.paused) v.pause();
    else if (auto) play(v);
    else start();
  };

  const pressSpeaker = () => {
    const v = video.current;
    if (!v) return;
    if (sound) mute();
    else if (auto) {
      quietOthers();
      v.currentTime = 0;
      v.muted = false;
      setSound(true);
      play(v);
    } else start();
  };

  const shape = aspect ?? 16 / 9;
  // the banner is always a wide strip; a section's vertical film is trimmed a little so it does not take two screens
  const box = auto ? 16 / 9 : kind === "big" && shape < 1 ? 4 / 5 : shape;
  // with a still picture nothing is downloaded until the video is pressed
  const src = auto || film.poster ? film.url : `${film.url}#t=${coverOf(film)}`;

  return (
    <div ref={root} className={`mvp-player mvp-${kind}${touched ? " is-touched" : ""}`} style={{ aspectRatio: box }}>
      <video
        ref={video}
        src={src}
        poster={film.poster}
        preload={auto ? "auto" : film.poster ? "none" : "metadata"}
        style={{ objectPosition: film.phonePos ?? (auto ? undefined : film.pos) }}
        muted
        loop
        playsInline
        tabIndex={0}
        aria-label={`${film.name}: play or pause`}
        onClick={press}
        onKeyDown={onActivate(press)}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onLoadedMetadata={(e) => {
          const v = e.currentTarget;
          if (!film.aspect && v.videoHeight) setAspect(v.videoWidth / v.videoHeight);
        }}
      />
      {!auto && !playing && (
        <span className="mvp-go" aria-hidden="true">
          ▶
        </span>
      )}
      <div className="mvp-ctrl">
        {kind !== "clip" && (
          <button type="button" aria-label="Sound" aria-pressed={sound} onClick={pressSpeaker}>
            <Speaker on={sound} />
          </button>
        )}
        <button type="button" aria-label={`${film.name}, full screen`} onClick={onFull}>
          <Arrows />
        </button>
      </div>
    </div>
  );
}

type PlayerProps = { bus: Bus; viewing: RefObject<boolean>; open: (film: Film) => void };

/** one section: its main film, the title with See more, a few lines, and the other videos hidden until asked for */
function Section({ section, bus, viewing, open }: PlayerProps & { section: BoardSection }) {
  const root = useRef<HTMLElement>(null);
  const [more, setMore] = useState(false);
  const big = section.kind === "wide" ? section.big : section.films[0];
  const rest = section.kind === "wide" ? section.small : section.films.slice(1);

  return (
    <section ref={root} className="mvp-section" aria-label={section.title}>
      <Player bus={bus} film={big} kind="big" viewing={viewing} onFull={() => open(big)} />
      <div className="mvp-words">
        <div className="mvp-head">
          <h2>{section.title}</h2>
          {rest.length > 0 && (
            <button
              type="button"
              className="mvp-more"
              aria-expanded={more}
              onClick={() => {
                setMore(!more);
                if (more) root.current?.scrollIntoView({ behavior: "smooth" });
              }}
            >
              {more ? "See less" : "See more"}
            </button>
          )}
        </div>
        {section.text && <p>{section.text}</p>}
      </div>
      {rest.length > 0 && (
        <div className="mvp-list" hidden={!more}>
          {rest.map((f) => (
            <Player key={f.url} bus={bus} film={f} kind="clip" viewing={viewing} onFull={() => open(f)} />
          ))}
        </div>
      )}
    </section>
  );
}

/**
 * Movement on a phone or a small window: a banner film, the word MOVEMENT, then one block per section. Only the banner
 * plays by itself. Full screen is a black viewer over the page, the same on every phone.
 */
export default function MovementPhone({ banner, sections }: { banner: Film | null; sections: BoardSection[] }) {
  const bus = useRef(new Set<Handle>());
  const viewer = useRef<HTMLVideoElement>(null);
  const viewing = useRef(false);
  const [shown, setShown] = useState<string | null>(null);

  // started here, inside the tap itself, so the phone allows it to play with sound
  const open = (film: Film) => {
    const v = viewer.current;
    if (!v) return;
    viewing.current = true;
    bus.current.forEach((h) => h.hold());
    setShown(film.name);
    v.src = film.url;
    v.muted = false;
    play(v);
  };

  const close = useCallback(() => {
    const v = viewer.current;
    if (v) {
      v.pause();
      v.removeAttribute("src");
      v.load();
    }
    viewing.current = false;
    setShown(null);
    bus.current.forEach((h) => h.release());
  }, []);

  useEffect(() => {
    if (!shown) return;
    const root = document.documentElement;
    const before = root.style.overflow;
    root.style.overflow = "hidden";
    const key = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", key);
    return () => {
      root.style.overflow = before;
      window.removeEventListener("keydown", key);
    };
  }, [shown, close]);

  const toggle = () => {
    const v = viewer.current;
    if (!v) return;
    if (v.paused) play(v);
    else v.pause();
  };

  return (
    <div className="mvp">
      {/* a black strip behind the RM mark and the MENU button */}
      <div className="mvp-top" aria-hidden="true" />
      {banner && <Player bus={bus} film={banner} kind="banner" viewing={viewing} onFull={() => open(banner)} />}
      <p className="mvp-title">Movement</p>
      <div className="mvp-column">
        {sections.map((s) => (
          <Section key={s.title} section={s} bus={bus} viewing={viewing} open={open} />
        ))}
      </div>
      <div className="mvp-viewer" hidden={!shown} role="dialog" aria-modal="true" aria-label={shown ?? "Video"}>
        <video ref={viewer} playsInline loop onClick={toggle} />
        <button type="button" aria-label="Close" onClick={close}>
          ✕
        </button>
      </div>
    </div>
  );
}
