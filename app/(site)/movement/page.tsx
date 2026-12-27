import type { Metadata } from "next";
import { draftMode } from "next/headers";
import { getMovementPage, safeFetch } from "@/studio/lib/helpers";
import type { Clip } from "@/components/movement/MovementCinema";
import type { BoardSection, Film } from "@/components/movement/MovementBoard";
import MovementView from "@/components/movement/MovementView";
import measured from "@/lib/movementClips.json";
import { MOVEMENT_FRAMING } from "@/lib/movementFraming";

export const metadata: Metadata = {
  title: "Movement",
  description: "Reels and short-form video content.",
  alternates: { canonical: "/movement" },
};

const pad = (n: number) => String(n).padStart(2, "0");

const hashOf = (url: string) => url.split("/").pop()?.replace(/\.mp4$/, "") ?? "";

/** running time and shape of a clip, measured ahead of time (scripts/build-movement-thumbs.mjs); missing for a brand new video */
const measure = (url: string): Pick<Clip, "duration" | "aspect"> => {
  const m = (measured as Record<string, { d: number; ar: number }>)[hashOf(url)];
  return m ? { duration: m.d, aspect: m.ar } : {};
};

export default async function MovementPage() {
  const { isEnabled: isPreview } = await draftMode();
  const page = await safeFetch(getMovementPage(isPreview), null);

  // the reel first, then every section's videos in order: this is the order along the timeline
  const clips: Clip[] = [];
  const reel = page?.featuredReel;
  if (reel?.videoUrl) {
    clips.push({ url: reel.videoUrl, name: reel.title, caption: reel.blurb ?? "", group: "Movement", ...measure(reel.videoUrl) });
  }
  for (const group of page?.videoGroups ?? []) {
    (group.videos ?? []).forEach((video, i) => {
      if (!video.videoUrl) return;
      clips.push({
        url: video.videoUrl,
        name: video.label || `${group.sectionLabel} ${pad(i + 1)}`,
        caption: video.caption || group.intro || "",
        group: group.sectionLabel,
        ...measure(video.videoUrl),
      });
    });
  }

  // the computer layout: the "Movement" group's video is the banner, then one block per section
  type Framed = Film & { big?: boolean };
  const film = (url: string, name: string): Framed => ({ url, name, duration: measure(url).duration, ...MOVEMENT_FRAMING[hashOf(url)] });
  const groups = page?.videoGroups ?? [];
  const bannerGroup = groups.find((g) => g.sectionLabel?.toLowerCase() === "movement");
  const bannerVideo = bannerGroup?.videos?.find((v) => v.videoUrl);
  const reelFilm = reel?.videoUrl ? film(reel.videoUrl, reel.title) : null;
  const banner = bannerVideo?.videoUrl ? film(bannerVideo.videoUrl, bannerVideo.label || "Banner") : null;

  const sections: BoardSection[] = [];
  groups
    .filter((g) => g !== bannerGroup)
    .forEach((group) => {
      const films: Framed[] = [];
      (group.videos ?? []).forEach((v, i) => {
        if (v.videoUrl) films.push(film(v.videoUrl, v.label || `${group.sectionLabel} ${pad(i + 1)}`));
      });
      const title = group.sectionLabel;
      const text = group.intro ?? "";
      // the reel is the wide video of the first section
      const big = !sections.length && reelFilm ? reelFilm : (films.find((f) => f.big) ?? films[0]);
      if (!big) return;
      // the trips are all vertical and small files: kept upright so they stay sharp
      if (title.toLowerCase() === "how it started") sections.push({ kind: "upright", title, text, films });
      else sections.push({ kind: "wide", title, text, big, small: films.filter((f) => f !== big) });
    });

  return (
    <>
      <h1 className="sr-only">{page?.heroHeadline || "Reels and short-form video content."}</h1>
      {page?.heroBody && <p className="sr-only">{page.heroBody}</p>}
      {clips.length > 0 ? (
        <>
          <MovementView clips={clips} banner={banner} sections={sections} />
          <ul className="sr-only">
            {clips.map((clip) => (
              <li key={clip.url}>
                {clip.group}: {clip.name}. {clip.caption}
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="text-ink/60 pt-24">Add Movement page content in the Studio.</p>
      )}
    </>
  );
}
