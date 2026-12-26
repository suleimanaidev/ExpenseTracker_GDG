import Link from 'next/link';
import StructuredData from '../structured-data';
import {
  EXPENSE_TRACKER_MEANING,
  GUIDE_FAQ,
  PUBLIC_PAGES,
  SITE,
  TRACKING_STEPS,
  resolveSiteUrl,
} from '../../src/seo/content';
import '../../src/styles/landing.css';

const siteUrl = resolveSiteUrl();
const page = PUBLIC_PAGES.find((item) => item.path === '/how-to-track-expenses-in-pakistan');

const TITLE = 'How to Track Expenses in Pakistan (Free Guide) | Ledger';

export const metadata = {
  title: TITLE,
  description: page.description,
  keywords: SITE.keywords,
  ...(siteUrl ? { alternates: { canonical: page.path } } : {}),
  openGraph: {
    type: 'article',
    siteName: SITE.name,
    locale: SITE.ogLocale,
    title: TITLE,
    description: page.description,
    ...(siteUrl
      ? {
          url: page.path,
          images: [{ url: SITE.image, width: 1200, height: 630, alt: SITE.imageAlt }],
        }
      : {}),
  },
  twitter: {
    card: 'summary_large_image',
    title: TITLE,
    description: page.description,
    ...(siteUrl ? { images: [SITE.image] } : {}),
  },
};

const COMPARISON = [
  {
    label: 'Setup',
    spreadsheet: 'Build your own rows, columns and formulas.',
    ledger: 'Create a free account and start with a ready layout.',
  },
  {
    label: 'Recording an expense',
    spreadsheet: 'Type a row and keep the formulas working.',
    ledger: 'Add amount, category and date, or scan a bill and review it.',
  },
  {
    label: 'Bills and receipts',
    spreadsheet: 'Keep separate files or folders outside the sheet.',
    ledger: 'Each bill is stored with its one linked expense.',
  },
  {
    label: 'Budget warning',
    spreadsheet: 'Add conditional formatting or your own formulas.',
    ledger: 'Monthly budget with progress and an over-budget warning.',
  },
  {
    label: 'Asking questions',
    spreadsheet: 'Not available; you read the numbers yourself.',
    ledger: 'Ledger AI answers in English, Roman Urdu or Urdu.',
  },
  {
    label: 'Bank connection',
    spreadsheet: 'None. You enter everything yourself.',
    ledger: 'None. Ledger does not link to a bank or wallet.',
  },
  {
    label: 'Cost',
    spreadsheet: 'Depends on the software you use.',
    ledger: 'Free, with no subscription.',
  },
];

export default function TrackExpensesGuidePage() {
  return (
    <div className="fin-landing fin-about-page">
      <StructuredData page="guide" />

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
        <section className="fin-section" aria-labelledby="guide-title">
          <div className="fin-shell">
            <div className="fin-section-heading">
              <div>
                <span className="fin-eyebrow">Expense tracking guide</span>
                <h1 id="guide-title">How to track expenses in Pakistan</h1>
              </div>
              <p id="guide-answer">
                To track expenses in Pakistan, record every purchase in PKR in one place, group it
                by category, and compare the month with a budget. Ledger does this in a browser: add
                an expense or scan a bill, and the dashboard shows the daily trend, category
                breakdown and what is left to spend.
              </p>
            </div>

            <div className="fin-about-body">
              <div>
                <h2>Expense tracker kya hota hai?</h2>
                <p>{EXPENSE_TRACKER_MEANING}</p>
                <p>
                  In daily use that means three things: one list of what you spent, a category on
                  each entry, and a monthly total you can compare with your income or budget. Ledger
                  keeps expenses and bills in the same account, so a scanned utility bill and a
                  hand-typed chai are part of the same picture.
                </p>
              </div>

              <div>
                <h2>Track expenses in three steps</h2>
                <ol>
                  {TRACKING_STEPS.map((step) => (
                    <li key={step.name}>
                      <strong>{step.name}.</strong> {step.text}
                    </li>
                  ))}
                </ol>
                <p>
                  The aim is consistency, not a perfect spreadsheet. A short entry added on the day
                  of the purchase is more useful than a detailed one you reconstruct at the end of
                  the month.
                </p>
              </div>

              <div>
                <h2>Ledger compared with a spreadsheet</h2>
                <div className="fin-compare-wrap">
                  <table className="fin-compare">
                    <thead>
                      <tr>
                        <th scope="col">What you need</th>
                        <th scope="col">Spreadsheet</th>
                        <th scope="col">Ledger</th>
                      </tr>
                    </thead>
                    <tbody>
                      {COMPARISON.map((row) => (
                        <tr key={row.label}>
                          <th scope="row">{row.label}</th>
                          <td>{row.spreadsheet}</td>
                          <td>{row.ledger}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p>
                  A spreadsheet is flexible and familiar. Ledger is for people who would rather not
                  maintain formulas, and who want a scanned bill, its expense and a monthly budget
                  in one place on phone and desktop.
                </p>
              </div>

              <div>
                <h2>No bank sync, no bank login</h2>
                <p>
                  Ledger does not connect to a bank, card or wallet and does not import transactions
                  automatically. You add expenses yourself or scan a bill, then review the vendor,
                  date and total before saving. Nothing is read from your bank account, so there are
                  no bank credentials to share and no surprise imports to clean up.
                </p>
              </div>

              <div>
                <h2>Built for Pakistani bills and PKR</h2>
                <p>
                  PKR is the default currency and USD is also supported. Bill scanning reads
                  Pakistani-style documents, including &quot;Rs&quot; amounts and the day-first
                  dates common on local bills. Upload a JPG, PNG, WEBP or PDF up to 4 MB, check the
                  extracted details and save one bill with one linked expense. Duplicate protection
                  blocks the same vendor and invoice number from being counted twice.
                </p>
              </div>

              <div>
                <h2>What Ledger is not</h2>
                <p>
                  Ledger is a personal expense tracker. It is not an online MEPCO, GEPCO or
                  K-Electric bill checker, not accounting or tax software, and not a bank. It does
                  not move money, look up utility amounts or give investment advice. If you need to
                  check a utility bill, use your distribution company&apos;s official portal.
                </p>
              </div>

              <div id="guide-faq">
                <h2>Questions about tracking expenses</h2>
                <div className="fin-faq-list">
                  {GUIDE_FAQ.map((item) => (
                    <details className="fin-faq-item" name="guide-faq" key={item.id}>
                      <summary>
                        <h3>{item.question}</h3>
                        <span className="fin-faq-icon" aria-hidden="true" />
                      </summary>
                      <p>{item.answer}</p>
                    </details>
                  ))}
                </div>
              </div>

              <p className="fin-updated">
                Last updated <time dateTime={SITE.dateModified}>{SITE.dateModifiedLabel}</time>.
              </p>

              <div className="fin-about-links">
                <Link className="fin-button fin-button--primary" href="/login?mode=signup">
                  Start tracking in Ledger
                </Link>
                <Link className="fin-button" href="/">
                  See what Ledger does
                </Link>
                <Link className="fin-button" href="/about">
                  About Ledger PK
                </Link>
                <Link className="fin-button" href="/blog/easypaisa-jazzcash-kharcha-track-kaise-karein">
                  EasyPaisa/JazzCash kharcha guide
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
