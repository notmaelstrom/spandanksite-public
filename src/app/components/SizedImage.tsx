'use client';

import Image, { type ImageProps } from 'next/image';
import { fullLoader, sizedLoader, thumbLoader } from './sizedImageLoader';

// next/image for photos under public/gallery, public/recipes and public/projects, served from the
// sizes made at build time (see sizedImageLoader.ts). A client component because a loader is a function,
// which a server component can't pass to next/image. Width and quality come from the files, so
// there's no `quality` prop to pass. `variant` picks the gallery's files: `thumb` for grid tiles
// (unsigned), `full` for the full-screen viewer (signed).
const LOADERS = { default: sizedLoader, thumb: thumbLoader, full: fullLoader };

export default function SizedImage({ alt, variant = 'default', ...props }: Omit<ImageProps, 'loader' | 'quality'> & { variant?: keyof typeof LOADERS }) {
  return <Image {...props} alt={alt} loader={LOADERS[variant]} />;
}
