import { ogImage } from '@/app/og';

// The link preview image (see og.tsx).
export const alt = 'Why Typing Set Off the Knock Detector | Spandan Kottakota';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function Image() {
  return ogImage({ kicker: 'Write-up', title: 'Why Typing Set Off the Knock Detector' });
}
