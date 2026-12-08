import type { Metadata } from 'next';
import { EXPERIENCE, PROJECTS, WorkCard } from '../components/WorkCards';
import { FilterItem, FilterStatus, SkillFilterBar, SkillFilterProvider } from '../components/SkillFilter';
import PcbBackground from '../components/PcbBackground';

export const metadata: Metadata = {
  title: 'Experience & Projects',
  description: 'All of Spandan Kottakota’s experience and projects, filterable by skill.',
};

const headingGradient = 'hover-underline inline-block bg-gradient-to-r from-primary to-heading-end bg-clip-text text-transparent';
const sectionClass = 'mb-12 hover:translate-y-[-5px] transition-transform scroll-mt-24';

// Every experience and project, with the skill filter. The home page shows the pinned ones and
// links here (/work for Experience, /work#projects); filtered links are /work?skill=<id>#skills.
export default function WorkPage() {
  return (
    <main className="relative min-h-screen p-8 pt-24 md:p-16 md:pt-32 lg:p-24 lg:pt-40">
      {/* The copper board behind the title and Skills, as on the home page: the skill pills send
          pulses along it. The content wrapper is `relative` so it paints above it. */}
      <PcbBackground className="absolute inset-x-0 top-0 w-full h-[32rem] [mask-image:linear-gradient(to_bottom,black_calc(100%-220px),transparent)]" />
      <div className="relative max-w-4xl mx-auto">
        <header data-pcb-keepout className="text-center mb-12 md:mb-16">
          <h1 className={`text-5xl md:text-7xl font-serif font-normal ${headingGradient}`}>Experience &amp; Projects</h1>
          {/* A keepout of its own: it has no text, so the title's keepout doesn't clear it. */}
          <div data-pcb-keepout="box" className="mx-auto mt-8 h-px w-24 bg-gradient-to-r from-transparent via-accent to-transparent" aria-hidden="true" />
        </header>

        <SkillFilterProvider>
          {/* Skills: filters both Experience and Projects */}
          <section id="skills" data-pcb-keepout className={sectionClass}>
            <h2 className={`text-3xl font-serif font-normal mb-6 ${headingGradient}`}>Skills</h2>
            <SkillFilterBar />
          </section>

          <section id="experience" className={sectionClass}>
            <h2 className={`text-3xl font-serif font-normal mb-6 ${headingGradient}`}>Experience</h2>
            <FilterStatus section="experience" noun="roles" />
            <div className="space-y-5 sm:space-y-12">
              {EXPERIENCE.map(entry => (
                <FilterItem key={entry.path} path={entry.path}>
                  <WorkCard entry={entry} />
                </FilterItem>
              ))}
            </div>
          </section>

          <section id="projects" className={sectionClass}>
            <h2 className={`text-3xl font-serif font-normal mb-6 ${headingGradient}`}>Projects</h2>
            <FilterStatus section="projects" noun="projects" />
            <div className="grid grid-cols-1 gap-5 sm:gap-8">
              {PROJECTS.map(entry => (
                <FilterItem key={entry.path} path={entry.path}>
                  <WorkCard entry={entry} />
                </FilterItem>
              ))}
            </div>
          </section>
        </SkillFilterProvider>
      </div>
    </main>
  );
}
