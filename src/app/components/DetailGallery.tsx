'use client';

import Image from './SizedImage';
import { useState } from 'react';
import type { Photo } from '../gallery/photos';
import Lightbox from './Lightbox';

// A `wide` photo (a long schematic) takes a whole row at its own shape. The rest share a grid:
// all landscape or all portrait crop to one shape; a mix gets two columns with each photo at its
// own orientation, so list them in same-orientation pairs to keep each row even. Only three
// landscape photos stack on phones; any other number sits two to a row there too, which keeps
// the page shorter and loads the 640px files.
export type DetailPhoto = Photo & { wide?: boolean };

const isLandscape = (photo: Photo) => photo.width > photo.height;

export default function DetailGallery({ photos }: { photos: DetailPhoto[] }) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const tiles = photos.filter(photo => !photo.wide);
  const allLandscape = tiles.every(isLandscape);
  const allPortrait = tiles.every(photo => !isLandscape(photo));
  const gridClass = allLandscape
    ? tiles.length === 3
      ? 'grid-cols-1 sm:grid-cols-3'
      : 'grid-cols-2'
    : allPortrait
      ? 'grid-cols-2 md:grid-cols-4'
      : 'grid-cols-2';
  const aspectClass = (photo: Photo) =>
    (allLandscape || (!allPortrait && isLandscape(photo))) ? 'aspect-[4/3]' : 'aspect-[3/4]';
  const sizes = allLandscape
    ? tiles.length === 3
      ? '(min-width: 640px) 33vw, 100vw'
      : '(min-width: 1024px) 448px, 50vw'
    : allPortrait
      ? '(min-width: 768px) 25vw, 50vw'
      : '(min-width: 1024px) 448px, 50vw';

  return (
    <>
      <div className={`grid ${gridClass} gap-4`}>
        {photos.map((photo, index) => (
          <figure
            key={photo.src}
            className={`${photo.wide ? 'col-span-full ' : ''}flex flex-col overflow-hidden rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] shadow-[var(--card-shadow)]`}
          >
            <button
              type="button"
              onClick={() => setActiveIndex(index)}
              aria-label={`View ${photo.caption ?? photo.alt}`}
              style={photo.wide ? { aspectRatio: `${photo.width} / ${photo.height}` } : undefined}
              className={`group/photo relative ${photo.wide ? '' : aspectClass(photo)} w-full overflow-hidden bg-pill focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent`}
            >
              <Image
                src={photo.src}
                alt={photo.alt}
                fill
                sizes={photo.wide ? '(min-width: 1024px) 896px, 100vw' : sizes}
                placeholder="blur"
                blurDataURL={photo.blurDataURL}
                className="object-cover transition-transform duration-300 group-hover/photo:scale-105 motion-reduce:group-hover/photo:scale-100"
              />
            </button>
            {photo.caption && (
              <figcaption className="p-3 text-xs leading-relaxed text-muted">
                {photo.caption}
              </figcaption>
            )}
          </figure>
        ))}
      </div>

      {activeIndex !== null && (
        <Lightbox
          photos={photos}
          index={activeIndex}
          onIndexChange={setActiveIndex}
          onClose={() => setActiveIndex(null)}
        />
      )}
    </>
  );
}
