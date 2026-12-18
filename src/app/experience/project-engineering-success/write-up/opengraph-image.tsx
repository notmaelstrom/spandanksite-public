import { ogImage } from '@/app/og';

// The link preview image (see og.tsx).
export const alt = 'Why the 4-Bit Multiplication Failed | Spandan Kottakota';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function Image() {
  return ogImage({ kicker: 'Write-up', title: 'Why the 4-Bit Multiplication Failed' });
}
