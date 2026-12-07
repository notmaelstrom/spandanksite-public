import { ogImage } from './og';

// The site's link preview image (see og.tsx); pages without their own use this one.
export const alt = 'Spandan Kottakota, Electrical Engineering student at UC San Diego';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function Image() {
  return ogImage({
    kicker: 'Portfolio',
    title: 'Spandan Kottakota',
    subtitle: 'Electrical Engineering Student · UC San Diego',
    tags: ['Embedded Systems', 'RTL Design', 'PCB Design'],
    photo: true,
  });
}
