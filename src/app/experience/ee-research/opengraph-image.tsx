import { ogImage } from '@/app/og';

// The link preview image (see og.tsx).
export const alt = 'Lorenz Attractor VGA Display Project | Spandan Kottakota';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function Image() {
  return ogImage({ kicker: 'Experience', title: 'Lorenz Attractor VGA Display Project' });
}
