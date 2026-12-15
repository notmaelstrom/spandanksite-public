// Class names used by more than one page or component.

// Titles fade from the primary text color to `--heading-end`.
export const gradientText = 'inline-block bg-gradient-to-r from-primary to-heading-end bg-clip-text text-transparent';
export const headingGradient = `hover-underline ${gradientText}`;

// The short accent line under a page's title.
export const accentRule = 'mx-auto mt-8 h-px w-24 bg-gradient-to-r from-transparent via-accent to-transparent';

// A section of the home page or /work.
export const sectionClass = 'mb-12 hover:translate-y-[-5px] transition-transform scroll-mt-24';

// A keycap in the search button's tooltip and the command palette.
export const kbdClass = 'inline-flex items-center justify-center rounded border border-[var(--card-border)] bg-pill px-1.5 py-0.5 font-mono text-[10px] leading-none text-body';
