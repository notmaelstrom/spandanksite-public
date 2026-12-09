import type { Metadata } from 'next';
import Gallery from '../components/Gallery';
import Viewfinder from '../components/Viewfinder';
import { getPhotos } from './photos';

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
        <Viewfinder count={photos.length}>
          <header className="text-center">
            <h1 data-viewfinder-keepout className={`text-5xl md:text-7xl font-serif font-normal ${headingGradient}`}>Gallery</h1>
            <div data-viewfinder-keepout className="mx-auto mt-8 h-px w-24 bg-gradient-to-r from-transparent via-accent to-transparent" aria-hidden="true" />
          </header>
        </Viewfinder>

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
