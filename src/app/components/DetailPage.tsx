import nodePath from 'node:path';
import type { ReactNode } from 'react';
import Link from 'next/link';
import sharp from 'sharp';
import { SKILLS } from '@/content/skills';
import { techSkill } from '@/content/tech-skills';
import { blurPlaceholder } from '../blurPlaceholder';
import BackLink from './BackLink';
import DemoVideo from './DemoVideo';
import DetailGallery, { type DetailPhoto } from './DetailGallery';
import SlideDeck, { type SlideDeckData } from './SlideDeck';
import { gradientText, headingGradient } from './styles';
import { EXPERIENCE, PROJECTS } from './WorkCards';
import { writeUpFor } from '@/content/writeups';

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
  items: { src: string; alt: string; caption?: string; wide?: boolean }[];
};

type SlideDeckSection = {
  heading: string;
  title: string;
  deck: SlideDeckData;
};

type ExternalLink = {
  label: string;
  href: string;
};

type DiagramSection = {
  heading: string;
  caption?: string;
  content: ReactNode;
};

type DetailPageProps = {
  path: string; // This page's own path, e.g. '/projects/airamp' — its key in ENTRY_SKILLS.
  title: string;
  summary: string;
  links?: ExternalLink[];
  highlights?: Highlight[];
  sections: Section[];
  diagram?: DiagramSection;
  technologies: string[];
  back: { href: string; label: string };
  gallery?: GallerySection | GallerySection[];
  slides?: SlideDeckSection | SlideDeckSection[];
  video?: { heading: string; title: string; src: string; poster?: string; caption?: string };
};

// Smaller on phones (like the skill pills) so a long Technologies list doesn't take a screen.
const pill = 'px-3 py-1.5 text-sm sm:px-4 sm:py-2 sm:text-base rounded-full bg-pill text-pill-text transition-colors';
const highlightPanel = 'rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] shadow-[var(--card-shadow)] p-3.5 sm:p-4 md:p-5';

const asArray = <T,>(value: T | T[] | undefined): T[] => (value === undefined ? [] : Array.isArray(value) ? value : [value]);

const SectionHeading = ({ children }: { children: ReactNode }) => (
  <h2 className={`text-3xl font-serif font-normal mt-10 sm:mt-12 mb-5 sm:mb-6 ${headingGradient}`}>{children}</h2>
);

export default async function DetailPage({ path, title, summary, links, highlights, sections, diagram, technologies, back, gallery, slides, video }: DetailPageProps) {
  const galleries: { heading: string; photos: DetailPhoto[] }[] = await Promise.all(
    asArray(gallery).map(async ({ heading, items }) => ({
      heading,
      photos: await Promise.all(
        items.map(async item => {
          const image = sharp(nodePath.join(process.cwd(), 'public', item.src.replace(/^\/+/, '')));
          const { width = 1500, height = 2000 } = (await image.metadata()).autoOrient;
          return {
            src: item.src,
            width,
            height,
            blurDataURL: await blurPlaceholder(image),
            alt: item.alt,
            caption: item.caption,
            wide: item.wide,
          };
        }),
      ),
    })),
  );
  const section = path.startsWith('/experience/') ? 'experience' : 'projects';
  const fromWork = { href: `/work#${section}`, label: back.label };
  const fromHome = { href: `/#${section}`, label: back.label };
  const siblings = section === 'experience' ? EXPERIENCE : PROJECTS;
  const siblingIndex = siblings.findIndex(entry => entry.path === path);
  const prevEntry = siblingIndex > 0 ? siblings[siblingIndex - 1] : null;
  const nextEntry = siblingIndex >= 0 && siblingIndex < siblings.length - 1 ? siblings[siblingIndex + 1] : null;
  const writeUp = writeUpFor(path);
  return (
    <main className="min-h-page p-8 pt-24 md:p-16 md:pt-32 lg:p-24 lg:pt-40">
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

            {links && links.length > 0 && (
              <div className="mt-6 flex flex-wrap gap-3">
                {links.map(link => (
                  <a
                    key={link.href}
                    href={link.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group/ext inline-flex items-center gap-2 px-4 py-2 rounded-full bg-pill text-pill-text border border-accent hover:bg-pill-hover text-sm sm:text-base transition-colors"
                  >
                    {link.label}
                    <span
                      aria-hidden="true"
                      className="text-accent group-hover/ext:translate-x-0.5 group-hover/ext:-translate-y-0.5 motion-reduce:group-hover/ext:translate-x-0 motion-reduce:group-hover/ext:translate-y-0 transition-transform"
                    >
                      ↗
                    </span>
                  </a>
                ))}
              </div>
            )}

            {writeUp && (
              <Link href={writeUp.path} className="tap-area mt-5 inline-block text-accent hover-underline">
                Read the write-up <span aria-hidden="true">→</span>
              </Link>
            )}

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
                  <SectionHeading>{section.heading}</SectionHeading>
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

            {diagram && (
              <div>
                <SectionHeading>{diagram.heading}</SectionHeading>
                {/* Wider on phones (like the resume), so the portrait schematic's labels render larger. */}
                <div className="-mx-5 sm:mx-0 rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] shadow-[var(--card-shadow)] p-3 sm:p-6">
                  {diagram.content}
                  {diagram.caption && (
                    <p className="mt-4 text-xs sm:text-sm text-muted">{diagram.caption}</p>
                  )}
                </div>
              </div>
            )}

            {galleries.map(({ heading, photos }) => (
              <div key={heading}>
                <SectionHeading>{heading}</SectionHeading>
                <DetailGallery photos={photos} />
              </div>
            ))}

            {writeUp && (
              <div>
                <SectionHeading>Write-Up</SectionHeading>
                <Link href={writeUp.path} className="group block rounded-lg p-5 sm:p-6">
                  <span className="text-xs font-mono uppercase tracking-wider text-muted group-hover:text-accent transition-colors">
                    {writeUp.minutes} min read
                  </span>
                  <span className="mt-1 block text-lg sm:text-xl text-primary group-hover:text-accent transition-colors">
                    {writeUp.title}{'\u00a0'}<span aria-hidden="true">→</span>
                  </span>
                  <span className="mt-2 block text-body leading-relaxed">{writeUp.teaser}</span>
                </Link>
              </div>
            )}

            {video && (
              <div>
                <SectionHeading>{video.heading}</SectionHeading>
                <DemoVideo src={video.src} title={video.title} poster={video.poster} />
                {video.caption && <p className="mt-3 text-xs sm:text-sm text-muted">{video.caption}</p>}
              </div>
            )}

            {asArray(slides).map(deckSection => (
              <div key={deckSection.heading}>
                <SectionHeading>{deckSection.heading}</SectionHeading>
                <SlideDeck deck={deckSection.deck} title={deckSection.title} />
              </div>
            ))}

            <SectionHeading>Technologies Used</SectionHeading>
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
            {(prevEntry || nextEntry) && (
              <nav
                aria-label={section === 'experience' ? 'More experience' : 'More projects'}
                className={`mt-14 pt-8 border-t border-[var(--card-border)] grid grid-cols-1 gap-4 ${
                  prevEntry && nextEntry ? 'sm:grid-cols-2' : ''
                }`}
              >
                {prevEntry && (
                  <Link href={prevEntry.path} className="group rounded-lg p-4 sm:p-5 flex flex-col gap-1">
                    <span className="text-xs font-mono uppercase tracking-wider text-muted group-hover:text-accent transition-colors">
                      ← Previous
                    </span>
                    <span className="text-base sm:text-lg text-primary group-hover:text-accent transition-colors">
                      {prevEntry.title}
                    </span>
                  </Link>
                )}
                {nextEntry && (
                  <Link href={nextEntry.path} className="group rounded-lg p-4 sm:p-5 flex flex-col gap-1 sm:items-end sm:text-right">
                    <span className="text-xs font-mono uppercase tracking-wider text-muted group-hover:text-accent transition-colors">
                      Next →
                    </span>
                    <span className="text-base sm:text-lg text-primary group-hover:text-accent transition-colors">
                      {nextEntry.title}
                    </span>
                  </Link>
                )}
              </nav>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
