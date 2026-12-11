import Link from 'next/link';
import StructuredData from '../structured-data';
import GlanceTable from '../../src/components/GlanceTable';
import {
  AT_A_GLANCE,
  BILL_STEPS,
  DEFINITION,
  FEATURES,
  PUBLIC_PAGES,
  SITE,
  WHO_FOR,
  FAQ,
  resolveSiteUrl,
} from '../../src/seo/content';
import '../../src/styles/landing.css';

const siteUrl = resolveSiteUrl();
const privacy = FAQ.find((item) => item.id === 'privacy');
const aboutPage = PUBLIC_PAGES.find((item) => item.path === '/about');

export const metadata = {
  title: 'About Ledger | Expense Tracker for Pakistan',
  description: aboutPage.description,
  keywords: SITE.keywords,
  ...(siteUrl ? { alternates: { canonical: '/about' } } : {}),
  openGraph: {
    type: 'article',
    siteName: SITE.name,
    title: 'About Ledger',
    description: aboutPage.description,
    ...(siteUrl
      ? {
          url: '/about',
          images: [{ url: SITE.image, width: 1200, height: 630, alt: SITE.imageAlt }],
        }
      : {}),
  },
  twitter: {
    card: 'summary_large_image',
    title: 'About Ledger',
    description: aboutPage.description,
    ...(siteUrl ? { images: [SITE.image] } : {}),
  },
};

export default function AboutPage() {
  return (
    <div className="fin-landing fin-about-page">
      <StructuredData page="about" />

      <header className="fin-about-top">
        <Link className="fin-brand" href="/" aria-label="Ledger home">
          <span className="fin-brand-mark">L</span>
          <span>LEDGER</span>
        </Link>
        <Link className="fin-button fin-button--small" href="/">
          Back to home
        </Link>
      </header>

      <main className="fin-about-main">
        <section className="fin-section" aria-labelledby="about-title">
          <div className="fin-shell">
            <div className="fin-section-heading">
              <div>
                <span className="fin-eyebrow">About Ledger</span>
                <h1 id="about-title">A calmer place for your money.</h1>
              </div>
              <p>{DEFINITION}</p>
            </div>

            <div className="fin-about-body">
              <div>
                <h2>What Ledger does</h2>
                <ul>
                  {FEATURES.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>

              <div>
                <h2>How bill scanning works</h2>
                <ol>
                  {BILL_STEPS.map((step) => (
                    <li key={step.name}>
                      <strong>{step.name}.</strong> {step.text}
                    </li>
                  ))}
                </ol>
                <p>
                  Nothing is saved until you confirm the review screen, and duplicate protection
                  stops the same invoice from creating a second bill or expense.
                </p>
              </div>

              <div>
                <h2>Built for Pakistan</h2>
                <p>
                  PKR is the default currency, bill scanning understands Rs amounts and the
                  day-first dates common on Pakistani bills, and the assistant answers in English,
                  Roman Urdu or Urdu. Ledger is a browser-based expense tracker and money tracker
                  with no app to install.
                </p>
              </div>

              <div>
                <h2>Who it is for</h2>
                <ul>
                  {WHO_FOR.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>

              <div>
                <h2>At a glance</h2>
                <GlanceTable items={AT_A_GLANCE} caption="What Ledger supports" />
              </div>

              <div>
                <h2>How your data is handled</h2>
                <p>{privacy.answer}</p>
              </div>

              <p className="fin-updated">
                Last updated <time dateTime={SITE.dateModified}>{SITE.dateModifiedLabel}</time>.
              </p>

              <div className="fin-about-links">
                <Link className="fin-button fin-button--primary" href="/login?mode=signup">
                  Create an account
                </Link>
                <Link className="fin-button" href="/">
                  See how Ledger works
                </Link>
                <Link className="fin-button" href="/how-to-track-expenses-in-pakistan">
                  How to track expenses
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
