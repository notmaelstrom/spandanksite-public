// Long-form write-ups, each on its own page under its project (`<project>/write-up`). The project's
// detail page finds its write-up here by path and links to it; the sitemap lists them too. The
// write-up text itself lives in each write-up's page.tsx.
export type WriteUp = {
  path: string;
  project: string; // the detail page it belongs to
  title: string;
  description: string; // metadata description, about 100–140 characters
  teaser: string; // one line shown on the project page's link card
  minutes: number; // reading time
};

export const WRITEUPS: WriteUp[] = [
  {
    path: '/experience/project-engineering-success/write-up',
    project: '/experience/project-engineering-success',
    title: 'Why the 4-Bit Multiplication Failed',
    description: 'Tracking down why my Tiny Tapeout stochastic multiplier failed at 4 bits, from a cycle-by-cycle model of the fabricated design.',
    teaser: 'Two bugs in how the inputs become bitstreams, found by modeling the chip that was actually fabricated.',
    minutes: 4,
  },
  {
    path: '/experience/general-atomics/write-up',
    project: '/experience/general-atomics',
    title: 'Making the First Magnetic Map',
    description: 'How the rover turned 278,611 OPM readings into a first magnetic map of a test field, and why it still shows the rover itself.',
    teaser: 'From 278,611 OPM readings to a map, and why the rover still shows up in it.',
    minutes: 3,
  },
  {
    path: '/projects/room-aware-music-controller/write-up',
    project: '/projects/room-aware-music-controller',
    title: 'Why Typing Set Off the Knock Detector',
    description: 'Why typing and podcasts set off my on-device knock detector, what the two-window rule fixed, and what I would change next.',
    teaser: 'Why typing and podcasts caused false pauses, and why loudness had nothing to do with it.',
    minutes: 3,
  },
];

export const writeUpFor = (project: string) => WRITEUPS.find(w => w.project === project);
export const writeUpAt = (path: string) => WRITEUPS.find(w => w.path === path);
