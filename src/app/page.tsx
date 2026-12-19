import Link from 'next/link';
import localFont from 'next/font/local';
import CopyEmailCard from './components/CopyEmailCard';
import Headshot from './components/Headshot';
import PcbBackground from './components/PcbBackground';
import ResumeLink from './components/ResumeLink';
import TypingText from './components/TypingText';
import { EXPERIENCE, PINNED, PROJECTS, WorkCard, cardClass, type WorkEntry } from './components/WorkCards';
import { headingGradient, sectionClass } from './components/styles';
import { SITE_URL } from '@/content/site';

const professions = ['an Electrical Engineering Student.', 'an Embedded & Hardware Builder.', 'a Robotics Engineer.', 'a Photographer.'];

const COURSEWORK = [
  'Digital IC Design',
  'Digital Design II',
  'Active Circuit Design',
  'Signals and Systems',
  'Circuit Analysis',
  'Data Structures and Algorithms',
  'Assembly',
  'Linear Algebra',
  'Physics (Electricity and Magnetism)',
];

// Six core courses stay visible below sm; Circuit Analysis joins only in the narrow 472–524px band
// where three pills fit on row 1 (preventing an orphan "Assembly" on row 3), then hides again from
// 525px to sm so the six pack into two clean rows of three. All nine stay in HTML and show from sm up.
const PHONE_COURSEWORK = new Set([
  'Digital IC Design',
  'Digital Design II',
  'Active Circuit Design',
  'Signals and Systems',
  'Data Structures and Algorithms',
  'Assembly',
]);

function courseworkVisibility(course: string) {
  if (PHONE_COURSEWORK.has(course)) return '';
  if (course === 'Circuit Analysis') return ' max-[471px]:hidden min-[525px]:max-sm:hidden';
  return ' max-sm:hidden';
}

// Keeps the hero's name and tagline clear of the headshot pinned at the right (from 670px up,
// once the tagline has enough room beside the photo to stay on a single line).
const heroTextPad = 'min-[670px]:pr-52 lg:pr-64';
const heroNameSize = 'text-4xl min-[380px]:text-[length:clamp(2.25rem,calc((100vw_-_239px)/4.45),3.5rem)] min-[380px]:leading-[1.1] min-[670px]:text-5xl md:text-6xl';
const contactIconClass = 'w-[18px] h-[18px] shrink-0';
const contactBadge = 'w-9 h-9 rounded-full bg-pill text-pill-text group-hover:bg-accent group-hover:text-[var(--bg)] flex items-center justify-center shrink-0 transition-colors';
const contactLabel = 'text-sm text-muted group-hover:text-body transition-colors';
const contactHandle = 'text-base md:text-lg text-primary group-hover:text-accent transition-colors break-all sm:break-normal';

const contactLinks = [
  {
    label: 'Email',
    handle: 'spandankottakota@gmail.com',
    // Copied on click (CopyEmailCard) rather than a mailto: link.
    href: null,
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className={contactIconClass} aria-hidden="true">
        <rect x="2" y="4" width="20" height="16" rx="2" />
        <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
      </svg>
    ),
  },
  {
    label: 'LinkedIn',
    handle: '/in/spandankottakota',
    href: 'https://linkedin.com/in/spandankottakota',
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" className={contactIconClass} aria-hidden="true">
        <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77Z" />
      </svg>
    ),
  },
  {
    label: 'GitHub',
    handle: '/notmaelstrom',
    href: 'https://github.com/notmaelstrom',
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" className={contactIconClass} aria-hidden="true">
        <path d="M12 2A10 10 0 0 0 2 12c0 4.42 2.87 8.17 6.84 9.5.5.08.66-.23.66-.5v-1.69c-2.77.6-3.36-1.34-3.36-1.34-.46-1.16-1.11-1.47-1.11-1.47-.91-.62.07-.6.07-.6 1 .07 1.53 1.03 1.53 1.03.87 1.52 2.34 1.07 2.91.83.09-.65.35-1.09.63-1.34-2.22-.25-4.55-1.11-4.55-4.92 0-1.11.38-2 1.03-2.71-.1-.25-.45-1.29.1-2.64 0 0 .84-.27 2.75 1.02.79-.22 1.65-.33 2.5-.33.85 0 1.71.11 2.5.33 1.91-1.29 2.75-1.02 2.75-1.02.55 1.35.2 2.39.1 2.64.65.71 1.03 1.6 1.03 2.71 0 3.82-2.34 4.66-4.57 4.91.36.31.69.92.69 1.85V21c0 .27.16.59.67.5C19.14 20.16 22 16.42 22 12A10 10 0 0 0 12 2Z" />
      </svg>
    ),
  },
  {
    label: 'Instagram',
    handle: '@spandankottakota',
    href: 'https://www.instagram.com/spandankottakota/',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className={contactIconClass} aria-hidden="true">
        <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
        <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
        <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
      </svg>
    ),
  },
];

const pinned = (entries: WorkEntry[], paths: string[]) =>
  paths.flatMap(path => entries.find(entry => entry.path === path) ?? []);

// The link under the pinned cards to the rest on /work. A named group: a plain `group` would pick
// up the frosted card styling from globals.css.
function MoreLink({ href, label, more }: { href: string; label: string; more: number }) {
  return (
    <Link
      href={href}
      className="group/more mt-6 sm:mt-8 inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-pill text-pill-text hover:bg-pill-hover transition-colors"
    >
      {label}
      <span className="text-muted group-hover/more:text-body transition-colors">+{more}</span>
      <span aria-hidden="true" className="text-accent group-hover/more:translate-x-0.5 motion-reduce:group-hover/more:translate-x-0 transition-transform">→</span>
    </Link>
  );
}

// schema.org Person data, so search results for the name can show who this is and link the
// profiles. `<` is escaped so the JSON can't end the script tag.
const personJsonLd = JSON.stringify({
  '@context': 'https://schema.org',
  '@type': 'Person',
  name: 'Spandan Kottakota',
  url: SITE_URL,
  image: `${SITE_URL}/headshot.jpg`,
  jobTitle: 'Electrical Engineering Student',
  description:
    'Electrical Engineering student at UC San Diego working on embedded systems, digital design, FPGAs, ASICs and PCB design.',
  affiliation: { '@type': 'CollegeOrUniversity', name: 'University of California, San Diego', url: 'https://ucsd.edu' },
  knowsAbout: ['Embedded Systems', 'RTL Design', 'FPGA Development', 'ASIC Design', 'PCB Design', 'Robotics'],
  sameAs: contactLinks.flatMap(link => (link.href ? [link.href] : [])),
}).replace(/</g, '\\u003c');

// "Spandan" in Telugu, Hindi and Odia under the name in the hero. The site's fonts have none of
// these scripts, so each is Noto Sans cut down with fontTools to just these letters (~2 KB
// each, `pyftsubset … --text=… --layout-features='*'`, so the conjuncts still join); declared
// here rather than in the layout so only the home page loads them. Re-subset if the text changes.
const notoTelugu = localFont({
  src: './fonts/NotoSansTelugu-name.woff2',
  weight: '400',
  display: 'swap',
});
// Devanagari is pinned to weight 360 (instanced from the variable font with fontTools before
// subsetting): its headline bar made the regular weight look bolder than the Telugu and Odia.
const notoDevanagari = localFont({
  src: './fonts/NotoSansDevanagari-name.woff2',
  weight: '400',
  display: 'swap',
});
const notoOriya = localFont({
  src: './fonts/NotoSansOriya-name.woff2',
  weight: '400',
  display: 'swap',
});
// Separators between the three. On phones under 430px (beside the photo) the line drops to 16px
// with tighter separators and no letter spacing, so all three fit in the name's width.
const sep = 'mx-[0.35em] min-[430px]:mx-2.5 md:mx-3 opacity-50';

export default function Home() {
  return (
    <main className="relative min-h-page p-8 pt-24 md:p-16 md:pt-32 lg:p-24 lg:pt-40">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: personJsonLd }} />
      {/* Copper traces behind the hero and About, fading out before Experience; the
          component sets its height. The content wrapper is `relative` so it paints above it. */}
      <PcbBackground className="absolute inset-x-0 top-0 w-full h-[40rem] [mask-image:linear-gradient(to_bottom,black_calc(100%-220px),transparent)]" />
      <div className="relative max-w-4xl mx-auto">

        {/* Hero Section */}
        {/* Narrow phones (< 380px) stack everything centered: a 112px headshot, then the name (one
            line where it fits, else two), then the tagline.
            380-669px: a grid with the headshot on the left, the two-line name beside it, and the
            typing tagline spanning full width below so it stays on one line whenever possible.
            The photo fills the free width up to 155px; past that the name grows up to 3.5rem.
            From 670px up (once the longest typing phrase fits on one line beside the 208px photo
            gutter), the headshot is pinned at the right of the name's wrapper, and the padding
            on the wrapper and tagline keeps text clear of it. Its height follows the name only (so
            the typing tagline wrapping can't resize it): the name, plus the 0.15em the name's glyph
            box rises above its line box (the top offset), plus mb-6, plus one tagline line.
            It never drops below its two-line-name size (155px under md, 11rem from md), so with the
            name on one line it overhangs toward the About heading instead of shrinking. */}
        <section className="text-center min-[380px]:text-left min-[380px]:grid grid-cols-[minmax(0,155px)_auto] justify-start items-center gap-x-5 min-[500px]:gap-x-7 gap-y-6 min-[670px]:block mb-12 hover:translate-y-[-5px] transition-transform text-primary">
          <div className={`contents min-[670px]:block min-[670px]:relative min-[670px]:mb-6 ${heroTextPad}`}>
            <Headshot className="block mx-auto mb-6 w-28 h-28 min-[380px]:mx-0 min-[380px]:mb-0 min-[380px]:w-full min-[380px]:h-auto min-[670px]:absolute min-[670px]:right-0 lg:right-16 min-[670px]:-top-[7px] md:-top-[9px] min-[670px]:h-[max(155px,calc(100%_+_59px))] md:h-[max(11rem,calc(100%_+_61px))] min-[670px]:w-auto aspect-square rounded-full object-cover border border-[var(--card-border)] shadow-[var(--card-shadow)]" />
            <div className="relative justify-self-start">
              <h1 data-pcb-keepout className={`${heroNameSize} font-serif font-normal ${headingGradient}`}>Spandan <br className="hidden min-[380px]:inline min-[670px]:hidden" />Kottakota</h1>
              {/* "Spandan" in Telugu, Hindi and Odia, as a subtitle of the name. From 380 to 669px (photo
                  beside the name) it hangs below the name out of the flow, so the name stays centered
                  against the photo exactly as before: the owner wants that phone layout unchanged. */}
              <p data-pcb-keepout className="mt-1.5 md:mt-2.5 min-[380px]:absolute min-[380px]:left-0.5 min-[380px]:top-full min-[380px]:whitespace-nowrap min-[670px]:static text-lg min-[380px]:text-[length:clamp(1rem,calc((100vw_-_239px)/11.5),1.375rem)] min-[670px]:text-xl md:text-2xl leading-snug tracking-normal min-[430px]:tracking-wide text-accent">
                <span lang="te" className={notoTelugu.className}>స్పందన్</span>
                <span aria-hidden="true" className={sep}>/</span>
                <span lang="hi" className={notoDevanagari.className}>स्पंदन</span>
                <span aria-hidden="true" className={sep}>/</span>
                <span lang="or" className={notoOriya.className}>ସ୍ପନ୍ଦନ୍</span>
              </p>
            </div>
          </div>
          <div data-pcb-keepout="box" className={`col-span-2 mt-6 min-[380px]:mt-0 min-[540px]:mt-4 min-[670px]:mt-0 text-lg md:text-xl text-secondary hover:text-accent transition-colors ${heroTextPad}`}>
            <p className="text-balance">
              I&apos;m <TypingText phrases={professions} />
            </p>
          </div>
        </section>

        {/* About Section */}
        <section id="about" data-pcb-keepout className={sectionClass}>
          <h2 className={`text-3xl font-serif font-normal mb-6 ${headingGradient}`}>About</h2>
          <div className="space-y-4 text-body hover:text-body-hover leading-relaxed transition-colors">
            <p>
              I&apos;m an Electrical Engineering student at UC San Diego (Class of 2027), working where digital design
              meets embedded systems. I&apos;m most drawn to hardware built for a specific job, like AI accelerators and
              low-latency compute. I&apos;ve taped out a chip through TinyTapeout, designed an ESP32 MP3 player with a
              custom KiCad PCB, and built an autonomous rover end to end for a General Atomics–sponsored capstone, from
              the mechanical platform to the ROS 2 stack. Right now I&apos;m building a RISC-V SoC on an FPGA,
              with UVM verification planned.
            </p>
            <p>
              Outside the lab, I&apos;m usually behind a camera, cooking, or picking up a new hobby.
              On the side, I&apos;m a{' '}
              <a
                href="https://community.hollisterco.com/s/spandan"
                target="_blank"
                rel="noopener sponsored"
                className="group/hco whitespace-nowrap text-accent underline decoration-dotted decoration-1 underline-offset-4 hover:decoration-solid"
              >
                Hollister
                <span
                  aria-hidden="true"
                  className="ml-0.5 inline-block transition-transform group-hover/hco:-translate-y-0.5 group-hover/hco:translate-x-0.5"
                >
                  ↗
                </span>
              </a>{' '}
              ambassador (affiliate&nbsp;link).
            </p>
            <p>
              I&apos;m looking for Summer 2027 internships and new grad roles in digital design, embedded systems and robotics.
            </p>
          </div>
        </section>

        {/* Education & Coursework */}
        <section className={sectionClass}>
          <h2 className={`text-3xl font-serif font-normal mb-6 ${headingGradient}`}>Education</h2>
          <div className="rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] shadow-[var(--card-shadow)] p-4 sm:p-6">
            <div className="flex flex-col gap-0.5 sm:flex-row sm:justify-between sm:items-baseline sm:gap-4">
              <h3 className="text-lg sm:text-xl text-primary">University of California, San Diego</h3>
              <span className="text-sm sm:text-base text-muted sm:shrink-0">Class of 2027</span>
            </div>
            <p className="text-[13px] sm:text-base text-body mt-0.5 sm:mt-1">
              B.S. Electrical Engineering · San Diego, CA
            </p>
            <div className="mt-3 pt-3 sm:mt-4 sm:pt-4 border-t border-[var(--card-border)]">
              <div className="flex flex-col gap-0.5 sm:flex-row sm:justify-between sm:items-baseline sm:gap-4">
                <h3 className="text-lg sm:text-xl text-primary">San Jose State University</h3>
                <span className="text-sm sm:text-base text-muted sm:shrink-0">2023 – 2025</span>
              </div>
              <p className="text-[13px] sm:text-base text-body mt-0.5 sm:mt-1">
                Computer Engineering · Transferred to UCSD
                <span className="max-sm:hidden"> · San Jose, CA</span>
              </p>
            </div>
            <div className="mt-3 pt-3 sm:mt-4 sm:pt-4 border-t border-[var(--card-border)]">
              <p className="text-xs font-mono uppercase tracking-wider text-muted mb-2">Relevant Coursework</p>
              <ul className="flex flex-wrap gap-1.5 sm:gap-2">
                {COURSEWORK.map(course => (
                  <li
                    key={course}
                    className={`px-2.5 py-1 sm:px-3 sm:py-1 rounded-full bg-pill text-pill-text text-xs sm:text-sm${courseworkVisibility(course)}`}
                  >
                    {course}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* Experience: the pinned roles, the rest on /work */}
        <section id="experience" className={sectionClass}>
          <div className="flex items-center justify-between gap-4 mb-6">
            <h2 className={`text-3xl font-serif font-normal ${headingGradient}`}>Experience</h2>
            <ResumeLink />
          </div>
          <div className="space-y-5 sm:space-y-12">
            {pinned(EXPERIENCE, PINNED.experience).map(entry => <WorkCard key={entry.path} entry={entry} />)}
          </div>
          <MoreLink href="/work" label="More experience" more={EXPERIENCE.length - PINNED.experience.length} />
        </section>

        {/* Projects: the pinned projects, the rest on /work */}
        <section id="projects" className={sectionClass}>
          <h2 className={`text-3xl font-serif font-normal mb-6 ${headingGradient}`}>Projects</h2>
          <div className="grid grid-cols-1 gap-5 sm:gap-8">
            {pinned(PROJECTS, PINNED.projects).map(entry => <WorkCard key={entry.path} entry={entry} />)}
          </div>
          <MoreLink href="/work#projects" label="More projects" more={PROJECTS.length - PINNED.projects.length} />
        </section>

        {/* Contact Section */}
        <section id="contact" className="hover:translate-y-[-5px] transition-transform scroll-mt-24">
          <h2 className={`text-3xl font-serif font-normal mb-6 ${headingGradient}`}>Contact</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {contactLinks.map(item => item.href === null ? (
              <CopyEmailCard
                key={item.label}
                email={item.handle}
                icon={item.icon}
                className={`${cardClass} p-5`}
                iconClass={contactBadge}
                labelClass={contactLabel}
                handleClass={contactHandle}
              />
            ) : (
              <a
                key={item.label}
                href={item.href}
                target="_blank"
                rel="noopener noreferrer"
                className={`${cardClass} p-5`}
              >
                <div className="flex items-center justify-between gap-3 mb-3">
                  <span className="flex items-center gap-3">
                    <span className={contactBadge}>
                      {item.icon}
                    </span>
                    <span className={contactLabel}>
                      {item.label}
                    </span>
                  </span>
                  <span
                    aria-hidden="true"
                    className="text-muted group-hover:text-accent group-hover:translate-x-0.5 motion-reduce:group-hover:translate-x-0 transition-all"
                  >
                    →
                  </span>
                </div>
                <p className={contactHandle}>
                  {item.handle}
                </p>
              </a>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
