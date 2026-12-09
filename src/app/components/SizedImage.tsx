'use client';

import Image, { type ImageProps } from 'next/image';
import { sizedLoader } from './sizedImage';

// next/image for photos under public/gallery, public/recipes and public/projects, served from the
// sizes made at build time (see sizedImage.ts). A client component because a loader is a function,
// which a server component can't pass to next/image. Width and quality come from the files, so
// there's no `quality` prop to pass.
export default function SizedImage({ alt, ...props }: Omit<ImageProps, 'loader' | 'quality'>) {
  return <Image {...props} alt={alt} loader={sizedLoader} />;
}
