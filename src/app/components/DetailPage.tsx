import Link from 'next/link';
import { SKILLS, techSkill } from '@/content/skills';
import DemoVideo from './DemoVideo';
import SlideDeck, { type SlideDeckData } from './SlideDeck';

type Section = {
  heading: string;
  items: string[];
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
  sections: Section[];
  technologies: string[];
  back: { href: string; label: string };
  slides?: SlideDeckSection | SlideDeckSection[];
  video?: { heading: string; title: string; src: string };
};

const pill = 'px-4 py-2 rounded-full bg-pill text-pill-text transition-colors';
const headingGradient ='hover-underline inline-block bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent';

export default function DetailPage({ path, title, summary, sections, technologies, back, slides, video }: DetailPageProps) {
  return (
    <main className="min-h-screen p-8 pt-24 md:p-16 md:pt-32 lg:p-24 lg:pt-40">
      <div className="max-w-4xl mx-auto">
        <div className="mb-8">
          <Link href={back.href} className="text-muted hover:text-accent transition-colors hover-underline">
            ← {back.label}
          </Link>
        </div>

        <h1 className={`text-4xl md:text-6xl font-light mb-12 ${headingGradient}`}>
          {title}
        </h1>

        <div className="space-y-12">
          <div>
            <p className="text-body hover:text-body-hover text-lg leading-relaxed transition-colors">
              {summary}
            </p>

            {sections.map(section => (
              <div key={section.heading}>
                <h2 className={`text-2xl font-light mt-12 mb-6 ${headingGradient}`}>{section.heading}</h2>
                <ul className="text-body hover:text-body-hover list-disc list-inside space-y-4 transition-colors">
                  {section.items.map(item => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            ))}

            {(Array.isArray(slides) ? slides : slides ? [slides] : []).map(deckSection => (
              <div key={deckSection.heading}>
                <h2 className={`text-2xl font-light mt-12 mb-6 ${headingGradient}`}>{deckSection.heading}</h2>
                <SlideDeck deck={deckSection.deck} title={deckSection.title} />
              </div>
            ))}

            {video && (
              <div>
                <h2 className={`text-2xl font-light mt-12 mb-6 ${headingGradient}`}>{video.heading}</h2>
                <DemoVideo src={video.src} title={video.title} />
              </div>
            )}

            <h2 className={`text-2xl font-light mt-12 mb-6 ${headingGradient}`}>Technologies Used</h2>
            {technologies.some(tech => techSkill(path, tech)) && (
              <p className="-mt-3 mb-6 text-sm text-muted">Select one to see related experience and projects.</p>
            )}
            <div className="flex flex-wrap gap-4">
              {technologies.map(tech => {
                const skill = techSkill(path, tech);
                const label = SKILLS.find(s => s.id === skill)?.label;
                // Only linked pills get a hover state, so it signals which ones go somewhere.
                return skill ? (
                  <Link
                    key={tech}
                    href={`/?skill=${skill}#skills`}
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
