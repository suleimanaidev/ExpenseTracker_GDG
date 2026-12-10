import { PUBLIC_PAGES, SITE, absoluteUrl, resolveSiteUrl } from '../src/seo/content';

export default function sitemap() {
  const siteUrl = resolveSiteUrl();
  // Without a configured public URL there is no valid absolute location, so the
  // sitemap stays empty rather than advertising localhost or a wrong domain.
  if (!siteUrl) return [];

  const lastModified = new Date(SITE.dateModified);
  const homeImages = [SITE.image, SITE.heroImage].map((image) => absoluteUrl(siteUrl, image));

  return PUBLIC_PAGES.map((page) => ({
    url: absoluteUrl(siteUrl, page.path),
    lastModified,
    changeFrequency: page.changefreq,
    priority: Number(page.priority),
    ...(page.path === '/' ? { images: homeImages } : {}),
  }));
}
