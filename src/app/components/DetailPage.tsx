import Link from 'next/link';
import SlideDeck, { type SlideDeckData } from './SlideDeck';

type Section = {
  heading: string;
  items: string[];
};

type DetailPageProps = {
  title: string;
  summary: string;
  sections: Section[];
  technologies: string[];
  back: { href: string; label: string };
  slides?: { heading: string; title: string; deck: SlideDeckData };
};

const headingGradient = 'hover-underline inline-block bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent';

export default function DetailPage({ title, summary, sections, technologies, back, slides }: DetailPageProps) {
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

            {slides && (
              <div>
                <h2 className={`text-2xl font-light mt-12 mb-6 ${headingGradient}`}>{slides.heading}</h2>
                <SlideDeck deck={slides.deck} title={slides.title} />
              </div>
            )}

            <h2 className={`text-2xl font-light mt-12 mb-6 ${headingGradient}`}>Technologies Used</h2>
            <div className="flex flex-wrap gap-4">
              {technologies.map(tech => (
                <span key={tech} className="px-4 py-2 rounded-full bg-pill text-pill-text hover:bg-pill-hover transition-colors">
                  {tech}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
