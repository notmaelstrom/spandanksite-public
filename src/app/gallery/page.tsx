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
      <div className="max-w-4xl mx-auto">
        <h1 className={`text-4xl md:text-6xl font-light mb-12 ${headingGradient}`}>Gallery</h1>

        <section>
          {photos.length > 0 ? (
            <Gallery photos={photos} />
          ) : (
            <p className="text-muted">Photos coming soon.</p>
          )}
        </section>
      </div>
    </main>
  );
}
