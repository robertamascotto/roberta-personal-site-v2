/**
 * How single videos sit on the Movement page (computer layout), keyed by the video file's own code (the last part of
 * its Sanity address). A video that is not listed here still shows, centred, with a cover taken from early in the clip.
 *  pos    what stays in the middle when the picture is cropped (CSS object-position: across, down)
 *  cover  the second shown on its little square before it is played
 *  big    this one is the wide video of its section
 */
export const MOVEMENT_FRAMING: Record<string, { pos?: string; cover?: number; big?: boolean }> = {
  "6ca9afb088773a5d8da045be90d948d6891f9ccb": { cover: 1.2, pos: "58% 50%" }, // spring-summer
  "5e5d14efc348105f34bfb6fb2ad34750dfdc0638": { cover: 19.4, pos: "56% 50%" }, // fall-winter
  d92fdfbae56a2d5e272e7ae9db4d49bfb01e7699: { cover: 16.6, pos: "42% 50%" }, // denim ad
  c7e23cc88a8b8ac6e2755e87b00a632b298bc7df: { cover: 7.1, pos: "50% 68%" }, // social 01
  f3554c6b02df1bd97678952fbfb28f7b5e394173: { big: true, pos: "50% 14%" }, // social 02, curly hair
  "0c9b85570beca30b96ceb20786004dcbc5661ad5": { cover: 9.4, pos: "50% 51%" }, // social 03
  "2a5c19c515d304fc5433391d1f783ee60f5760e1": { cover: 9.4, pos: "50% 10%" }, // Valentine's
};
