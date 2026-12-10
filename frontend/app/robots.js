import { AI_CRAWLERS, PRIVATE_PATHS, absoluteUrl, resolveSiteUrl } from '../src/seo/content';

export default function robots() {
  const siteUrl = resolveSiteUrl();

  return {
    rules: [
      { userAgent: '*', allow: '/', disallow: PRIVATE_PATHS },
      // Named AI crawlers are allowed on the same public pages, so the intent
      // is explicit in the file instead of relying on the wildcard.
      { userAgent: AI_CRAWLERS, allow: '/', disallow: PRIVATE_PATHS },
    ],
    ...(siteUrl ? { sitemap: absoluteUrl(siteUrl, '/sitemap.xml'), host: siteUrl } : {}),
  };
}
