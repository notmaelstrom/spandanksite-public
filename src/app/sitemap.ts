import type { MetadataRoute } from 'next';
import { RECIPES } from '@/content/recipes';
import { SITE_URL } from '@/content/site';
import { ENTRY_SKILLS } from '@/content/skills';
import { WRITEUPS } from '@/content/writeups';

// /sitemap.xml. Detail pages come from ENTRY_SKILLS (every Experience and Projects card has an
// entry there), write-ups from WRITEUPS and recipes from RECIPES, so new pages are listed without touching this file.
export default function sitemap(): MetadataRoute.Sitemap {
  const paths = [
    '/',
    '/work',
    '/resume',
    ...Object.keys(ENTRY_SKILLS),
    ...WRITEUPS.map(({ path }) => path),
    '/gallery',
    '/jukebox',
    '/recipes',
    ...RECIPES.map(({ slug }) => `/recipes/${slug}`),
  ];
  return paths.map(path => ({ url: `${SITE_URL}${path === '/' ? '' : path}` }));
}
