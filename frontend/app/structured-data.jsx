import {
  aboutBreadcrumbJsonLd,
  blogBreadcrumbJsonLd,
  blogFaqJsonLd,
  blogHowToJsonLd,
  blogPageJsonLd,
  aboutPageJsonLd,
  faqJsonLd,
  guideBreadcrumbJsonLd,
  guideFaqJsonLd,
  guidePageJsonLd,
  howToJsonLd,
  resolveSiteUrl,
  siteJsonLd,
  trackingHowToJsonLd,
  webPageJsonLd,
} from '../src/seo/content';

/**
 * Server-rendered JSON-LD. Search engines and AI crawlers see this in the
 * initial HTML, without waiting for React to hydrate.
 */
export default function StructuredData({ page = 'home' }) {
  const siteUrl = resolveSiteUrl();
  const documents = (
    page === 'about'
      ? [
          ...siteJsonLd(siteUrl),
          aboutPageJsonLd(siteUrl),
          aboutBreadcrumbJsonLd(siteUrl),
          howToJsonLd(),
        ]
      : page === 'blog'
        ? [
            ...siteJsonLd(siteUrl),
            blogPageJsonLd(siteUrl),
            blogBreadcrumbJsonLd(siteUrl),
            blogFaqJsonLd(siteUrl),
            blogHowToJsonLd(siteUrl),
          ]
        : page === 'guide'
        ? [
            ...siteJsonLd(siteUrl),
            guidePageJsonLd(siteUrl),
            guideBreadcrumbJsonLd(siteUrl),
            guideFaqJsonLd(siteUrl),
            trackingHowToJsonLd(siteUrl),
          ]
        : [...siteJsonLd(siteUrl), webPageJsonLd(siteUrl), faqJsonLd(siteUrl), howToJsonLd()]
  ).filter(Boolean);

  return documents.map((document, index) => (
    <script
      key={index}
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(document).replace(/</g, '\\u003c') }}
    />
  ));
}
