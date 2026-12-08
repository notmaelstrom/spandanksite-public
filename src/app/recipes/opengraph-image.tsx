import { ogImage } from '@/app/og';

// The link preview image (see og.tsx).
export const alt = 'Recipes | Spandan Kottakota';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function Image() {
  return ogImage({ kicker: 'Spandan Kottakota', title: 'Recipes', image: { src: 'recipes/vegetable-lasagna/10-baked-top.jpg', crop: { left: 40, top: 130, width: 1120, height: 710 } } });
}
