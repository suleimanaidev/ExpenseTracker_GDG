import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  AT_A_GLANCE,
  DEFINITION,
  FAQ,
  GUIDE_FAQ,
  GUIDE_PATH,
  PUBLIC_PAGES,
  SITE,
  WHO_FOR,
  absoluteUrl,
  aboutBreadcrumbJsonLd,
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
} from './content';

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('SEO content', () => {
  it('keeps the answer copy complete and unique', () => {
    expect(DEFINITION.endsWith('.')).toBe(true);
    expect(AT_A_GLANCE.length).toBeGreaterThanOrEqual(5);
    expect(WHO_FOR.length).toBeGreaterThanOrEqual(3);

    const questions = FAQ.map((item) => item.question);
    expect(new Set(questions).size).toBe(questions.length);
    FAQ.forEach((item) => {
      expect(item.question.length).toBeGreaterThan(5);
      expect(item.answer.length).toBeGreaterThan(40);
    });
  });

  it('lists the home page, about page and tracking guide as public', () => {
    const paths = PUBLIC_PAGES.map((page) => page.path);
    expect(paths).toContain('/');
    expect(paths).toContain('/about');
    expect(paths).toContain('/blog/easypaisa-jazzcash-kharcha-track-kaise-karein');
    expect(paths).toContain(GUIDE_PATH);
    PUBLIC_PAGES.forEach((page) => {
      expect(page.title.length).toBeGreaterThan(0);
      expect(page.description.length).toBeGreaterThan(20);
      expect(page.description.length).toBeLessThan(180);
    });
  });

  it('builds absolute URLs without duplicate slashes', () => {
    expect(absoluteUrl('https://ledger.app/', '/about')).toBe('https://ledger.app/about');
    expect(absoluteUrl('https://ledger.app', 'about')).toBe('https://ledger.app/about');
    expect(absoluteUrl('https://ledger.app/', '/')).toBe('https://ledger.app');
    expect(absoluteUrl('', '/about')).toBe('/about');
  });

  it('prefers the explicit site URL and trims the trailing slash', () => {
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'https://ledger.app/');
    expect(resolveSiteUrl()).toBe('https://ledger.app');
  });

  it('falls back to the Vercel production URL', () => {
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', '');
    vi.stubEnv('SITE_URL', '');
    vi.stubEnv('VERCEL_PROJECT_PRODUCTION_URL', 'ledger.vercel.app');
    expect(resolveSiteUrl()).toBe('https://ledger.vercel.app');
  });

  it('uses localhost outside production when nothing is configured', () => {
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', '');
    vi.stubEnv('SITE_URL', '');
    vi.stubEnv('VERCEL_PROJECT_PRODUCTION_URL', '');
    vi.stubEnv('VERCEL_URL', '');
    vi.stubEnv('NEXT_PUBLIC_VERCEL_URL', '');
    expect(resolveSiteUrl()).toBe('http://localhost:3000');
  });

  it('omits absolute URLs in a production build without a configured origin', () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', '');
    vi.stubEnv('SITE_URL', '');
    vi.stubEnv('VERCEL_PROJECT_PRODUCTION_URL', '');
    vi.stubEnv('VERCEL_URL', '');
    vi.stubEnv('NEXT_PUBLIC_VERCEL_URL', '');
    expect(resolveSiteUrl()).toBe('');
    expect(webPageJsonLd('').url).toBeUndefined();
  });

  it('links the page entities to the site and application', () => {
    const [organization, website, application] = siteJsonLd('https://ledger.app');
    expect(organization['@type']).toBe('Organization');
    expect(website['@type']).toBe('WebSite');
    expect(application['@type']).toBe('SoftwareApplication');
    expect(application.offers).toMatchObject({ price: '0' });
    expect(application.isPartOf).toEqual({ '@id': 'https://ledger.app#website' });

    const page = webPageJsonLd('https://ledger.app');
    expect(page.url).toBe('https://ledger.app');
    expect(page.isPartOf).toEqual({ '@id': 'https://ledger.app#website' });
    expect(page.about).toEqual({ '@id': 'https://ledger.app#application' });

    const about = aboutPageJsonLd('https://ledger.app');
    expect(about['@type']).toBe('AboutPage');
    expect(about.url).toBe('https://ledger.app/about');

    const breadcrumb = aboutBreadcrumbJsonLd('https://ledger.app');
    expect(breadcrumb.itemListElement).toHaveLength(2);
    expect(breadcrumb.itemListElement[1].item).toBe('https://ledger.app/about');
    expect(aboutBreadcrumbJsonLd('')).toBeNull();
  });

  it('builds FAQ and HowTo schema from the same visible content', () => {
    const faq = faqJsonLd();
    expect(faq.mainEntity).toHaveLength(FAQ.length);
    expect(faq.mainEntity[0]).toMatchObject({
      '@type': 'Question',
      name: FAQ[0].question,
    });

    const howTo = howToJsonLd();
    expect(howTo['@type']).toBe('HowTo');
    expect(howTo.step).toHaveLength(3);
    expect(howTo.step[0]).toMatchObject({ position: 1 });
  });

  it('targets Pakistan without over-claiming', () => {
    expect(SITE.locale).toBe('en-PK');
    expect(SITE.ogLocale).toBe('en_PK');
    expect(SITE.country).toBe('Pakistan');
    expect(SITE.currency).toBe('PKR');

    const [organization, website, application] = siteJsonLd('https://ledger.app');
    expect(organization.areaServed).toEqual({ '@type': 'Country', name: 'Pakistan' });
    expect(organization.alternateName).toBe('Ledger');
    expect(website.inLanguage).toBe('en-PK');
    expect(application.areaServed).toEqual({ '@type': 'Country', name: 'Pakistan' });
    expect(application.availableLanguage).toEqual(['English', 'Urdu', 'Roman Urdu']);
    expect(application.offers).toMatchObject({ price: '0', priceCurrency: 'PKR' });

    const pakistanQuestions = FAQ.map((item) => item.question);
    expect(pakistanQuestions).toContain('Is Ledger available in Pakistan?');
    expect(pakistanQuestions).toContain('Does Ledger support Pakistani bills and PKR amounts?');
    expect(FAQ.find((item) => item.id === 'utility-bill-checker').answer).toMatch(/not an online/i);
  });

  it('builds the guide schema from the same questions the guide renders', () => {
    expect(GUIDE_FAQ.length).toBeGreaterThanOrEqual(3);
    GUIDE_FAQ.forEach((item) => {
      expect(FAQ.find((faq) => faq.id === item.id)).toBe(item);
    });

    const article = guidePageJsonLd('https://ledger.app');
    expect(article['@type']).toBe('Article');
    expect(article.url).toBe('https://ledger.app/how-to-track-expenses-in-pakistan');
    expect(article.speakable.cssSelector).toContain('#guide-answer');

    const faq = guideFaqJsonLd('https://ledger.app');
    expect(faq['@id']).toBe('https://ledger.app/how-to-track-expenses-in-pakistan#faq');
    expect(faq.mainEntity).toHaveLength(GUIDE_FAQ.length);

    const howTo = trackingHowToJsonLd('https://ledger.app');
    expect(howTo['@type']).toBe('HowTo');
    expect(howTo.step).toHaveLength(3);

    const breadcrumb = guideBreadcrumbJsonLd('https://ledger.app');
    expect(breadcrumb.itemListElement[1].item).toBe(article.url);
    expect(guideBreadcrumbJsonLd('')).toBeNull();
  });

  it('links the home page to the FAQ block it renders', () => {
    const page = webPageJsonLd('https://ledger.app');
    expect(page.mainEntity).toEqual({ '@id': 'https://ledger.app#faq' });
    expect(faqJsonLd('https://ledger.app')['@id']).toBe('https://ledger.app#faq');
  });

  it('marks answer-first blocks as speakable for AEO', () => {
    const page = webPageJsonLd('https://ledger.app');
    expect(page.speakable).toMatchObject({ '@type': 'SpeakableSpecification' });
    expect(page.speakable.cssSelector).toContain('#hero-title');
    expect(page.keywords).toContain('expense tracker Pakistan');
  });
});
