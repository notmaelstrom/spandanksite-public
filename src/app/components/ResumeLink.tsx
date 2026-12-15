import Link from 'next/link';

// The Resume pill beside the Experience heading, on the home page and /work.
export default function ResumeLink() {
  return (
    <Link
      href="/resume"
      className="group/resume inline-flex items-center gap-2 px-4 py-2 rounded-full bg-pill text-pill-text border border-accent hover:bg-pill-hover text-sm sm:text-base transition-colors shrink-0"
    >
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="text-accent shrink-0" aria-hidden="true">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <polyline points="14 2 14 8 20 8" />
        <line x1="16" y1="13" x2="8" y2="13" />
        <line x1="16" y1="17" x2="8" y2="17" />
      </svg>
      Resume
      <span aria-hidden="true" className="text-accent group-hover/resume:translate-x-0.5 motion-reduce:group-hover/resume:translate-x-0 transition-transform">→</span>
    </Link>
  );
}
