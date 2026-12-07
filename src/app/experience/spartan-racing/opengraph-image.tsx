import { ogImage } from '@/app/og';

// The link preview image (see og.tsx).
export const alt = 'Spartan Racing Formula SAE | Spandan Kottakota';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function Image() {
  return ogImage({ kicker: 'Experience', title: 'Spartan Racing Formula SAE' });
}
