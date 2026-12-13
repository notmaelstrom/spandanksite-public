import { ogImage } from '@/app/og';

export const alt = 'Resume | Spandan Kottakota';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function Image() {
  return ogImage({
    kicker: 'Spandan Kottakota',
    title: 'Resume',
    subtitle: 'Digital Design & RTL · Embedded & Hardware',
  });
}
