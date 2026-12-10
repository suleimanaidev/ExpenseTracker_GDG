import {
  aboutBreadcrumbJsonLd,
  aboutPageJsonLd,
  faqJsonLd,
  howToJsonLd,
  resolveSiteUrl,
  siteJsonLd,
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
      : [...siteJsonLd(siteUrl), webPageJsonLd(siteUrl), faqJsonLd(), howToJsonLd()]
  ).filter(Boolean);

  return documents.map((document, index) => (
    <script
      key={index}
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(document).replace(/</g, '\\u003c') }}
    />
  ));
}
