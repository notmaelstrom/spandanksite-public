import type { ReactNode } from 'react';
import Link from 'next/link';
import { writeUpAt } from '@/content/writeups';
import { EXPERIENCE, PROJECTS } from './WorkCards';
import { headingGradient } from './styles';

// A write-up's own page (see src/content/writeups.ts): back to its project, the title, and the
// text in the `.deep-dive` prose styles from globals.css, ending with a card back to the project.
export default function WriteUpPage({ path, children }: { path: string; children: ReactNode }) {
  const writeUp = writeUpAt(path);
  if (!writeUp) throw new Error(`No write-up registered for ${path}`);
  const project = [...EXPERIENCE, ...PROJECTS].find(entry => entry.path === writeUp.project);
  const projectTitle = project?.title ?? 'project';
  return (
    <main className="min-h-page p-8 pt-24 md:p-16 md:pt-32 lg:p-24 lg:pt-40">
      <article className="max-w-2xl mx-auto">
        <div className="mb-6 sm:mb-8">
          <Link href={writeUp.project} className="tap-area text-muted hover:text-accent transition-colors hover-underline">
            ← Back to {projectTitle}
          </Link>
        </div>

        <p className="text-xs font-mono uppercase tracking-wider text-accent">Write-up · {writeUp.minutes} min read</p>
        <h1 className={`mt-3 text-4xl md:text-6xl font-serif font-normal text-balance mb-8 sm:mb-12 ${headingGradient}`}>{writeUp.title}</h1>

        <div className="deep-dive">{children}</div>

        <nav aria-label="Back to the project" className="mt-14 pt-8 border-t border-[var(--card-border)]">
          <Link href={writeUp.project} className="group rounded-lg p-4 sm:p-5 flex flex-col gap-1">
            <span className="text-xs font-mono uppercase tracking-wider text-muted group-hover:text-accent transition-colors">
              ← The project
            </span>
            <span className="text-base sm:text-lg text-primary group-hover:text-accent transition-colors">{projectTitle}</span>
          </Link>
        </nav>
      </article>
    </main>
  );
}
