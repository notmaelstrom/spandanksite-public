import { ogImage } from '@/app/og';

// The link preview image (see og.tsx).
export const alt = 'Making the First Magnetic Map | Spandan Kottakota';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function Image() {
  return ogImage({ kicker: 'Write-up', title: 'Making the First Magnetic Map' });
}
