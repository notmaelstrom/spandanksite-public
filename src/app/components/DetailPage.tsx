import nodePath from 'node:path';
import Link from 'next/link';
import sharp from 'sharp';
import { SKILLS, techSkill } from '@/content/skills';
import type { Photo } from '../gallery/photos';
import BackLink from './BackLink';
import DemoVideo from './DemoVideo';
import DetailGallery from './DetailGallery';
import SlideDeck, { type SlideDeckData } from './SlideDeck';

type Item = string | { title: string; text: string };

type Section = {
  heading: string;
  items: Item[];
  variant?: 'default' | 'upcoming';
};

type Highlight = {
  value: string;
  label: string;
};

type GallerySection = {
  heading: string;
  items: { src: string; alt: string; caption?: string }[];
};

type SlideDeckSection = {
  heading: string;
  title: string;
  deck: SlideDeckData;
};

type DetailPageProps = {
  path: string; // This page's own path, e.g. '/projects/airamp' — its key in ENTRY_SKILLS.
  title: string;
  summary: string;
  highlights?: Highlight[];
  sections: Section[];
  technologies: string[];
  back: { href: string; label: string };
  gallery?: GallerySection;
  slides?: SlideDeckSection | SlideDeckSection[];
  video?: { heading: string; title: string; src: string };
};

// Smaller on phones (like the skill pills) so a long Technologies list doesn't take a screen.
const pill = 'px-3 py-1.5 text-sm sm:px-4 sm:py-2 sm:text-base rounded-full bg-pill text-pill-text transition-colors';
const gradientText = 'inline-block bg-gradient-to-r from-primary to-heading-end bg-clip-text text-transparent';
const headingGradient = `hover-underline ${gradientText}`;
const highlightPanel = 'rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] shadow-[var(--card-shadow)] p-3.5 sm:p-4 md:p-5';

export default async function DetailPage({ path, title, summary, highlights, sections, technologies, back, gallery, slides, video }: DetailPageProps) {
  const galleryPhotos: Photo[] | null = gallery
    ? await Promise.all(
        gallery.items.map(async item => {
          const image = sharp(nodePath.join(process.cwd(), 'public', item.src.replace(/^\/+/, '')));
          const { width = 1500, height = 2000 } = (await image.metadata()).autoOrient;
          const blur = await image.clone().rotate().resize(16, 16, { fit: 'inside' }).webp({ quality: 40 }).toBuffer();
          return {
            src: item.src,
            width,
            height,
            blurDataURL: `data:image/webp;base64,${blur.toString('base64')}`,
            alt: item.alt,
            caption: item.caption,
          };
        }),
      )
    : null;
  const section = path.startsWith('/experience/') ? 'experience' : 'projects';
  const fromWork = { href: `/work#${section}`, label: back.label };
  const fromHome = { href: `/#${section}`, label: back.label };
  return (
    <main className="min-h-screen p-8 pt-24 md:p-16 md:pt-32 lg:p-24 lg:pt-40">
      <div className="max-w-4xl mx-auto">
        <div className="mb-6 sm:mb-8">
          <BackLink fallback={back} fromWork={fromWork} fromHome={fromHome} />
        </div>

        <h1 className={`text-4xl md:text-6xl font-serif font-normal mb-8 sm:mb-12 ${headingGradient}`}>
          {title}
        </h1>

        <div className="space-y-10 sm:space-y-12">
          <div>
            <p className="text-body hover:text-body-hover sm:text-lg leading-relaxed transition-colors">
              {summary}
            </p>

            {highlights && highlights.length > 0 && (
              <dl className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 mt-8 sm:mt-10">
                {highlights.map(highlight => (
                  <div key={`${highlight.value}-${highlight.label}`} className={highlightPanel}>
                    {/* Smaller on phones so a figure like "0.84 m/s" fits on one line in its half-width box. */}
                    <dd className={`text-2xl sm:text-3xl md:text-4xl font-light ${gradientText}`}>
                      {highlight.value}
                    </dd>
                    <dt className="text-sm text-muted mt-1">{highlight.label}</dt>
                  </div>
                ))}
              </dl>
            )}

            {sections.map(section => {
              const isUpcoming = section.variant === 'upcoming';
              return (
                <div key={section.heading}>
                  <h2 className={`text-3xl font-serif font-normal mt-10 sm:mt-12 mb-5 sm:mb-6 ${headingGradient}`}>{section.heading}</h2>
                  <ol
                    className={`relative border-l border-pill ml-1.5 pl-6 sm:pl-8 space-y-8 ${
                      isUpcoming ? 'border-dashed' : ''
                    }`}
                  >
                    {section.items.map(item => {
                      const isTitled = typeof item !== 'string';
                      const key = isTitled ? `${item.title}-${item.text}` : item;
                      return (
                        <li key={key} className="group/item relative">
                          <span
                            aria-hidden="true"
                            className={`absolute -left-[calc(1.5rem+5.5px)] sm:-left-[calc(2rem+5.5px)] top-2 h-2.5 w-2.5 rounded-full ring-4 ring-[var(--bg)] group-hover/item:scale-125 motion-reduce:group-hover/item:scale-100 ${
                              isUpcoming ? 'bg-[var(--bg)] border-2 border-accent' : 'bg-accent'
                            }`}
                          />
                          {isTitled ? (
                            <>
                              <h3 className="text-lg text-primary font-normal">{item.title}</h3>
                              <p className="text-body leading-relaxed mt-1">{item.text}</p>
                            </>
                          ) : (
                            <p className="text-body leading-relaxed">{item}</p>
                          )}
                        </li>
                      );
                    })}
                  </ol>
                </div>
              );
            })}

            {gallery && galleryPhotos && (
              <div>
                <h2 className={`text-3xl font-serif font-normal mt-10 sm:mt-12 mb-5 sm:mb-6 ${headingGradient}`}>{gallery.heading}</h2>
                <DetailGallery photos={galleryPhotos} />
              </div>
            )}

            {video && (
              <div>
                <h2 className={`text-3xl font-serif font-normal mt-10 sm:mt-12 mb-5 sm:mb-6 ${headingGradient}`}>{video.heading}</h2>
                <DemoVideo src={video.src} title={video.title} />
              </div>
            )}

            {(Array.isArray(slides) ? slides : slides ? [slides] : []).map(deckSection => (
              <div key={deckSection.heading}>
                <h2 className={`text-3xl font-serif font-normal mt-10 sm:mt-12 mb-5 sm:mb-6 ${headingGradient}`}>{deckSection.heading}</h2>
                <SlideDeck deck={deckSection.deck} title={deckSection.title} />
              </div>
            ))}

            <h2 className={`text-3xl font-serif font-normal mt-10 sm:mt-12 mb-5 sm:mb-6 ${headingGradient}`}>Technologies Used</h2>
            {technologies.some(tech => techSkill(path, tech)) && (
              <p className="-mt-3 mb-6 text-sm text-muted">Select one to see related experience and projects.</p>
            )}
            <div className="flex flex-wrap gap-2 sm:gap-4">
              {technologies.map(tech => {
                const skill = techSkill(path, tech);
                const label = SKILLS.find(s => s.id === skill)?.label;
                // Only linked pills get a hover state, so it signals which ones go somewhere.
                return skill ? (
                  <Link
                    key={tech}
                    href={`/work?skill=${skill}#skills`}
                    title={`See all ${label} work`}
                    className={`${pill} hover:bg-pill-hover`}
                  >
                    {tech}
                  </Link>
                ) : (
                  <span key={tech} className={pill}>{tech}</span>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
