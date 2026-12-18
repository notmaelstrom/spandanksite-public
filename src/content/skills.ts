// Skills /work can be filtered by (components/SkillFilter.tsx). These are broad on
// purpose: the tags shown on each card are specific and worded for ATS keyword matching, so they
// stay as written and aren't what the filter uses.

export const SKILLS = [
  { id: 'digital-design', label: 'Digital Design' },
  { id: 'verification', label: 'Verification' },
  { id: 'fpga', label: 'FPGA' },
  { id: 'asic', label: 'ASIC' },
  { id: 'embedded', label: 'Embedded Systems' },
  { id: 'hardware', label: 'PCB & Hardware' },
  { id: 'robotics', label: 'Robotics' },
  { id: 'software', label: 'Software' },
] as const;

export type SkillId = (typeof SKILLS)[number]['id'];

// The skills each card on /work counts under, keyed by the card's detail page path. Every card
// in WorkCards.tsx needs an entry here, and its FilterItem uses the same path.
export const ENTRY_SKILLS: Record<string, SkillId[]> = {
  '/experience/general-atomics': ['robotics', 'embedded', 'hardware', 'software'],
  '/experience/ee-research': ['digital-design', 'fpga'],
  '/experience/project-engineering-success': ['digital-design', 'asic', 'verification'],
  '/experience/callhealth': ['software'],
  '/experience/spartan-racing': ['hardware'],
  '/projects/risc-v-soc': ['digital-design', 'verification', 'fpga'],
  '/projects/webcam-studio': ['software'],
  '/projects/platen': ['software'],
  '/projects/room-aware-music-controller': ['embedded', 'software'],
  '/projects/airpods-case-detector': ['embedded', 'software'],
  '/projects/retromp3': ['embedded', 'hardware'],
  '/projects/airamp': ['embedded', 'hardware'],
  '/projects/buck-power-supply': ['hardware'],
  '/projects/togobot': ['robotics', 'embedded'],
  '/projects/newsnetwork': ['software'],
};
