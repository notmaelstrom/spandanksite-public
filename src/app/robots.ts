import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/content/recipes';

// /robots.txt: everything may be crawled; points search engines to the sitemap.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/', disallow: '/api/' },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
