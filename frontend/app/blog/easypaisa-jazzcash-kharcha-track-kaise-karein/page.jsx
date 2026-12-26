import Link from 'next/link';
import StructuredData from '../../structured-data';
import {
  BLOG_DESCRIPTION,
  BLOG_FAQ,
  BLOG_IMAGE,
  BLOG_IMAGE_ALT,
  BLOG_PATH,
  BLOG_STEPS,
  BLOG_TITLE,
  SITE,
  resolveSiteUrl,
} from '../../../src/seo/content';
import '../../../src/styles/landing.css';

const siteUrl = resolveSiteUrl();
const TITLE = `${BLOG_TITLE} | Ledger PK`;

export const metadata = {
  title: TITLE,
  description: BLOG_DESCRIPTION,
  keywords: [
    'easypaisa kharcha track kaise karein',
    'jazzcash expense track',
    'hisab kitab app Pakistan',
    'ghar ka hisab kitab',
    'monthly budget Pakistan',
    'daily kharcha hisab',
  ],
  ...(siteUrl ? { alternates: { canonical: BLOG_PATH } } : {}),
  openGraph: {
    type: 'article',
    siteName: SITE.name,
    locale: SITE.ogLocale,
    title: TITLE,
    description: BLOG_DESCRIPTION,
    ...(siteUrl
      ? { url: BLOG_PATH, images: [{ url: SITE.image, width: 1200, height: 630, alt: SITE.imageAlt }] }
      : {}),
  },
  twitter: {
    card: 'summary_large_image',
    title: TITLE,
    description: BLOG_DESCRIPTION,
    ...(siteUrl ? { images: [SITE.image] } : {}),
  },
};

const ROWS = [
  ['Bijli ya gas bill pay kiya', 'Expense', 'Bills category, note: EasyPaisa ya JazzCash'],
  ['Mobile load ya package liya', 'Expense', 'Phone category'],
  ['QR se shop par payment ki', 'Expense', 'Jo cheez khareedi, usi category mein'],
  ['Service fee kati', 'Expense', 'Fees ki chhoti entry alag likhein'],
  ['Bank se wallet top-up kiya', 'Expense nahi', 'Sirf paisa move hua hai, dobara na ginein'],
  ['Wallet se cash nikala', 'Expense nahi', 'Cash se khareedi cheez ko expense likhein'],
  ['Dost ko udhaar bheja', 'Kharcha nahi', 'Note mein udhaar likhein taake wapas milna yaad rahe'],
];

export default function WalletKharchaBlogPage() {
  return (
    <div className="fin-landing fin-about-page">
      <StructuredData page="blog" />
      <header className="fin-about-top">
        <Link className="fin-brand" href="/" aria-label="Ledger PK home">
          <span className="fin-brand-mark">L</span>
          <span>LEDGER PK</span>
        </Link>
        <Link className="fin-button fin-button--small" href="/">
          Back to home
        </Link>
      </header>

      <main className="fin-about-main">
        <section className="fin-section" aria-labelledby="blog-title">
          <div className="fin-shell">
            <div className="fin-section-heading">
              <div>
                <span className="fin-eyebrow">Hisab kitab guide · Pakistan</span>
                <h1 id="blog-title">{BLOG_TITLE}</h1>
              </div>
              <p id="blog-answer">
                EasyPaisa aur JazzCash ka kharcha track karne ka sahi tareeqa ye hai: bill, load,
                shopping aur fees ko usi waqt expense likhein, lekin wallet top-up aur cash
                withdrawal ko expense na ginein. Ledger PK mein amount, category aur date add
                karein aur note mein EasyPaisa ya JazzCash likh dein — monthly budget mein saaf
                nazar aayega ke wallet se kitna kharcha hua.
              </p>
            </div>

            <figure className="fin-blog-thumbnail">
              {/* eslint-disable-next-line @next/next/no-img-element -- SVG thumbnail with Urdu text; plain img keeps it crisp at every width. */}
              <img src={BLOG_IMAGE} alt={BLOG_IMAGE_ALT} width="1200" height="630" loading="eager" decoding="async" fetchPriority="high" />
            </figure>

            <div className="fin-about-body">
              <div>
                <h2>Teen asaan steps</h2>
                <ol>
                  {BLOG_STEPS.map((step) => (
                    <li key={step.name}>
                      <strong>{step.name}.</strong> {step.text}
                    </li>
                  ))}
                </ol>
              </div>

              <div>
                <h2>Kaun si payment kharcha hai, kaun si nahi?</h2>
                <div className="fin-compare-wrap">
                  <table className="fin-compare">
                    <thead>
                      <tr>
                        <th scope="col">Wallet entry</th>
                        <th scope="col">Kharcha?</th>
                        <th scope="col">Ledger PK mein kaise likhein</th>
                      </tr>
                    </thead>
                    <tbody>
                      {ROWS.map((row) => (
                        <tr key={row[0]}>
                          <th scope="row">{row[0]}</th>
                          <td>{row[1]}</td>
                          <td>{row[2]}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p>
                  Sab se aam ghalti ek hi paisa do dafa ginna hai: pehle top-up ko kharcha likha,
                  phir usi paisay se bill pay karke dobara. Is se monthly kharcha asal se zyada
                  lagta hai aur ghar ka hisab kitab bigar jata hai.
                </p>
              </div>

              <div>
                <h2>Ghar ka hisab aur monthly budget</h2>
                <p>
                  Jab har wallet payment sahi category mein ho — bills, ration, petrol, load — to
                  month ke akhir mein pata chalta hai paisa kahan gaya. Ledger PK mein monthly
                  budget set karein, category breakdown dekhein, aur salary ke hisab se agle
                  month ka budget behtar banayein. Daily kharcha usi din likhna sab se zaroori
                  aadat hai; chhoti payments hi month ke akhir mein bari rakam banti hain.
                </p>
                <p>
                  Note: Ledger PK EasyPaisa ya JazzCash se auto connect nahi hota. Ye jaan boojh
                  kar aisa hai — koi wallet login share nahi hota, aur har entry aap khud review
                  karke save karte hain. Bill ho to photo scan karke bhi expense ban sakta hai.
                </p>
              </div>

              <div id="blog-faq">
                <h2>Aksar poochay janay walay sawal</h2>
                <div className="fin-faq-list">
                  {BLOG_FAQ.map((item) => (
                    <details className="fin-faq-item" name="blog-faq" key={item.question}>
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
                  Ledger PK mein hisab shuru karein
                </Link>
                <Link className="fin-button" href="/how-to-track-expenses-in-pakistan">
                  Expense tracking guide
                </Link>
                <Link className="fin-button" href="/about">
                  About Ledger PK
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
