// Shared by the gallery grid and the lightbox, so the lightbox can show the exact copy the grid
// already downloaded (same src, sizes and quality pick the same file from the browser's cache)
// while the full-size photo loads.

// `sizes` only picks which resolution to download; the layout sets the displayed size. On laptop and
// desktop widths (3 columns, ~368px each) it asks for twice the column width, so a 1x screen gets
// ~768px instead of ~384px and thumbnails stay sharp. Phones and tablets show two columns, so half
// the width (phones download half-size thumbnails).
export const THUMB_SIZES = '(min-width: 1280px) 736px, (min-width: 1024px) 66vw, 50vw';

// Above Next's default of 75: at thumbnail size AVIF's smoothing showed as softness and blocky
// edges on laptop screens. Thumbnails are small, so the extra bytes are cheap.
export const THUMB_QUALITY = 90;

// Set while a photo grows out of its tile into the lightbox (or shrinks back). The View Transition
// overlay takes the pointer's hit tests meanwhile, so CustomCursor ignores leave/over events then,
// as it does during the theme crossfade.
// A count rather than a flag: a second morph can start before the first finishes (Escape while a
// photo is still growing open), and the first one's cleanup mustn't clear the flag the second set.
let morphs = 0;
export const isPhotoMorphing = () => morphs > 0;
// Also flags <html> so the theme toggle's own transition layer (globals.css) is switched off for the
// photo morph: that layer exists so the lever shows live during the theme crossfade, but here it drew
// the toggle on top of the opening lightbox. Call with true when a morph starts and false when it
// ends, once each.
export const setPhotoMorphing = (value: boolean) => {
  morphs = Math.max(0, morphs + (value ? 1 : -1));
  document.documentElement.classList.toggle('photo-morphing', morphs > 0);
};
