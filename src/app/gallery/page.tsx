import type { Metadata } from 'next';
import Gallery from '../components/Gallery';
import LightMeter from '../components/LightMeter';
import { getPhotos, type Photo } from './photos';
import type { CameraId } from '@/content/gallery-filters';

// Short names for the film-edge caption, in the order they're printed.
const EDGE_CAMERAS: [CameraId, string][] = [['r6', 'R6 II'], ['t3i', 'T3i'], ['iphone', 'iPhone']];

// The caption under the title, printed like the markings along the edge of a roll of film: frame
// count, the years the dated photos span, and the main cameras. The cameras are left off on phones
// (`wide`), where the whole strip wrapped onto two lines.
function filmEdge(photos: Photo[]) {
  const years = photos.map(p => p.year).filter(Boolean).sort() as string[];
  const span = years.length ? (years[0] === years.at(-1) ? years[0] : `${years[0]}–${years.at(-1)}`) : null;
  const cameras = EDGE_CAMERAS.filter(([id]) => photos.some(p => p.camera === id)).map(([, name]) => name);
  return [
    { text: `${photos.length} frames`, wide: false },
    ...(span ? [{ text: span, wide: false }] : []),
    ...cameras.map(text => ({ text, wide: true })),
  ];
}

export const metadata: Metadata = {
  title: 'Gallery',
  description: 'Photography by Spandan Kottakota.',
};

const headingGradient = 'hover-underline inline-block bg-gradient-to-r from-primary to-heading-end bg-clip-text text-transparent';

export default async function GalleryPage() {
  const photos = await getPhotos();

  return (
    <main className="min-h-screen p-8 pt-24 md:p-16 md:pt-32 lg:p-24 lg:pt-40">
      <div className="max-w-6xl mx-auto">
        {/* mb-4: with the caption's line box that leaves 20px down to the film strip, the same as from
            the meter down to the caption, so the three are evenly spaced. */}
        <header className="text-center mb-4">
          <h1 className={`text-5xl md:text-7xl font-serif font-normal ${headingGradient}`}>Gallery</h1>
          <LightMeter />
          {photos.length > 0 && (
            <p className="film-edge mt-5">
              <span className="film-edge__arrow" aria-hidden="true">▸</span>
              {filmEdge(photos).map(({ text, wide }, i) => (
                <span key={text} className={wide ? 'hidden sm:inline' : undefined}>
                  {i > 0 && <span aria-hidden="true"> · </span>}
                  {text}
                </span>
              ))}
            </p>
          )}
        </header>

        <section>
          {photos.length > 0 ? (
            <Gallery photos={photos} />
          ) : (
            <p className="text-center text-muted">Photos coming soon.</p>
          )}
        </section>
      </div>
    </main>
  );
}
