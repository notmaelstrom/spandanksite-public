'use client';

import Image from './SizedImage';
import { useState } from 'react';
import type { Photo } from '../gallery/photos';
import Lightbox from './Lightbox';

// A `wide` photo (a long schematic) takes a whole row at its own shape. The rest share a grid:
// all landscape or all portrait crop to one shape. Only three landscape photos stack on phones;
// any other number sits two to a row there too, which keeps the page shorter and loads the
// 640px files.
// A mix of landscape and portrait (the owner chose this for the Tiny Tapeout bench photos) is
// three columns from `sm`: list it as rows of a landscape photo then a portrait one, and each
// landscape spans two columns with its portrait beside it at a third of the width. Each figure is
// a subgrid of the row, so the photos in a row share one height (the landscape's 4:3 sets it, the
// portrait fills it) and their captions start on one line. Phones keep two columns, landscapes
// first and portraits after (CSS order), so no phone row mixes shapes.
export type DetailPhoto = Photo & { wide?: boolean };

const isLandscape = (photo: Photo) => photo.width > photo.height;

export default function DetailGallery({ photos }: { photos: DetailPhoto[] }) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  // The viewer steps through the photos in the order they're on screen: in a mixed gallery on
  // phones, CSS order puts the landscapes before the portraits, unlike the list.
  const [viewOrder, setViewOrder] = useState(photos);
  const tiles = photos.filter(photo => !photo.wide);
  const allLandscape = tiles.every(isLandscape);
  const allPortrait = tiles.every(photo => !isLandscape(photo));
  const gridClass = allLandscape
    ? tiles.length === 3
      ? 'grid-cols-1 sm:grid-cols-3'
      : 'grid-cols-2'
    : allPortrait
      ? 'grid-cols-2 md:grid-cols-4'
      : 'grid-cols-2 sm:grid-cols-3';
  const mixed = !allLandscape && !allPortrait;
  const tileClass = (photo: Photo) =>
    !mixed
      ? allLandscape ? 'aspect-[4/3]' : 'aspect-[3/4]'
      : isLandscape(photo)
        ? 'aspect-[4/3]'
        : 'aspect-[3/4] sm:aspect-auto sm:h-full';
  const figureClass = (photo: DetailPhoto) =>
    photo.wide
      ? 'col-span-full flex flex-col'
      : mixed
        ? `row-span-2 grid grid-rows-subgrid gap-y-0 ${isLandscape(photo) ? 'order-1 sm:col-span-2' : 'order-2'} sm:order-none`
        : 'flex flex-col';
  const sizes = (photo: Photo) =>
    allLandscape
      ? tiles.length === 3
        ? '(min-width: 640px) 33vw, 100vw'
        : '(min-width: 1024px) 448px, 50vw'
      : allPortrait
        ? '(min-width: 768px) 25vw, 50vw'
        : isLandscape(photo)
          ? '(min-width: 1024px) 597px, (min-width: 640px) 66vw, 50vw'
          : '(min-width: 1024px) 299px, (min-width: 640px) 33vw, 50vw';

  return (
    <>
      <div className={`grid ${gridClass} gap-4`}>
        {photos.map(photo => (
          <figure
            key={photo.src}
            className={`${figureClass(photo)} overflow-hidden rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] shadow-[var(--card-shadow)]`}
          >
            <button
              type="button"
              onClick={() => {
                const order = mixed && !window.matchMedia('(min-width: 640px)').matches
                  ? [
                      ...photos.filter(p => p.wide),
                      ...photos.filter(p => !p.wide && isLandscape(p)),
                      ...photos.filter(p => !p.wide && !isLandscape(p)),
                    ]
                  : photos;
                setViewOrder(order);
                setActiveIndex(order.indexOf(photo));
              }}
              aria-label={`View ${photo.caption ?? photo.alt}`}
              style={photo.wide ? { aspectRatio: `${photo.width} / ${photo.height}` } : undefined}
              className={`group/photo relative ${photo.wide ? '' : tileClass(photo)} w-full overflow-hidden bg-pill focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent`}
            >
              <Image
                src={photo.src}
                alt={photo.alt}
                fill
                sizes={photo.wide ? '(min-width: 1024px) 896px, 100vw' : sizes(photo)}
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
          photos={viewOrder}
          index={activeIndex}
          onIndexChange={setActiveIndex}
          onClose={() => setActiveIndex(null)}
        />
      )}
    </>
  );
}
