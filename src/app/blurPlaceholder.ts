import type { Sharp } from 'sharp';

// A 16px copy of a photo as a data URL, shown blurred while the real one loads. Build time only.
export async function blurPlaceholder(image: Sharp): Promise<`data:image/${string}`> {
  const blur = await image.clone().rotate().resize(16, 16, { fit: 'inside' }).webp({ quality: 40 }).toBuffer();
  return `data:image/webp;base64,${blur.toString('base64')}`;
}
