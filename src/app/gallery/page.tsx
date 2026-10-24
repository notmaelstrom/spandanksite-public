import type { Metadata } from 'next';
import Gallery from '../components/Gallery';
import { getPhotos } from './photos';

export const metadata: Metadata = {
  title: 'Gallery',
  description: 'Photography by Spandan Kottakota.',
};

const headingGradient = 'hover-underline inline-block bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent';

export default async function GalleryPage() {
  const photos = await getPhotos();

  return (
    <main className="min-h-screen p-8 pt-24 md:p-16 md:pt-32 lg:p-24 lg:pt-40">
      <div className="max-w-6xl mx-auto">
        <header className="text-center mb-12 md:mb-16">
          {photos.length > 0 && (
            <p className="text-xs md:text-sm uppercase tracking-[0.3em] text-muted mb-4">
              {photos.length} photographs
            </p>
          )}
          <h1 className={`text-5xl md:text-7xl font-light ${headingGradient}`}>Gallery</h1>
          <div className="mx-auto mt-8 h-px w-24 bg-gradient-to-r from-transparent via-accent to-transparent" aria-hidden="true" />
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
