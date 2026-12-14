// Locks page scroll while a full-screen overlay is open (the lightbox, cooking mode, the gallery's
// filter sheet, the slide, video and resume overlay fullscreens) and returns the unlock.
//
// Hiding the page's overflow also removes a classic (always-visible) scrollbar, which widened the
// page by its width for as long as the overlay was open: the fixed header and everything centered
// shifted sideways by half a scrollbar on open and back on close. So the scrollbar's width is
// handed to `--scroll-lock-gap` on <html>, which pads <body> and pulls in the header's right edge
// (globals.css, Header.tsx) by the same amount, keeping everything where it was. Overlays stay
// full width, so they cover where the scrollbar was. (`scrollbar-gutter: stable` was tried first:
// it keeps the space but leaves it unpainted, a bright strip beside the dark lightbox.) Overlay
// scrollbars (phones, macOS by default) take no space, so nothing changes there.
export function lockScroll() {
  const html = document.documentElement;
  const { overflow } = document.body.style;
  const gap = window.innerWidth - html.clientWidth;
  if (gap > 0) html.style.setProperty('--scroll-lock-gap', `${gap}px`);
  document.body.style.overflow = 'hidden';
  return () => {
    document.body.style.overflow = overflow;
    html.style.removeProperty('--scroll-lock-gap');
  };
}
