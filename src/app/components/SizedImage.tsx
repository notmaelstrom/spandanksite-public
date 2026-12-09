'use client';

import Image, { type ImageProps } from 'next/image';
import { sizedLoader, thumbLoader } from './sizedImage';

// next/image for photos under public/gallery, public/recipes and public/projects, served from the
// sizes made at build time (see sizedImage.ts). A client component because a loader is a function,
// which a server component can't pass to next/image. Width and quality come from the files, so
// there's no `quality` prop to pass. `thumb` keeps gallery tiles to the unsigned sizes.
export default function SizedImage({ alt, thumb = false, ...props }: Omit<ImageProps, 'loader' | 'quality'> & { thumb?: boolean }) {
  return <Image {...props} alt={alt} loader={thumb ? thumbLoader : sizedLoader} />;
}
