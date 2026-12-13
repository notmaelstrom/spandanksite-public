import type { Metadata } from 'next';
import BackLink from '../components/BackLink';
import ResumeViewer from '../components/ResumeViewer';

export const metadata: Metadata = {
  title: 'Resume',
  description: 'Electrical Engineering resumes for Spandan Kottakota — Digital Design & RTL and Embedded & Hardware.',
};

const headingGradient = 'hover-underline inline-block bg-gradient-to-r from-primary to-heading-end bg-clip-text text-transparent';

export default function ResumePage() {
  return (
    <main className="min-h-screen p-8 pt-24 md:p-16 md:pt-32 lg:p-24 lg:pt-40">
      <div className="max-w-4xl mx-auto">
        <div className="mb-8">
          <BackLink
            fallback={{ href: '/', label: 'Back to home' }}
            fromWork={{ href: '/work#experience', label: 'Back to experience' }}
          />
        </div>

        <header className="text-center mb-10 md:mb-12">
          <h1 className={`text-5xl md:text-7xl font-serif font-normal ${headingGradient}`}>Resume</h1>
          <div className="mx-auto mt-8 h-px w-24 bg-gradient-to-r from-transparent via-accent to-transparent" aria-hidden="true" />
        </header>

        <ResumeViewer />
      </div>
    </main>
  );
}
