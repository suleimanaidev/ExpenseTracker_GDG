import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '../lib/AuthContext';
import { FAQ, SITE, AT_A_GLANCE, DEFINITION, WHO_FOR } from '../seo/content';
import { useSeo } from '../seo/useSeo';
import GlanceTable from '../components/GlanceTable';
import '../styles/landing.css';

const Check = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="m5 12 4 4L19 6" />
  </svg>
);
const Arrow = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);

// The guidance video sits far below the fold. Its poster (about 93 KB) and
// the video file itself are only attached once the player is near the
// viewport, so first paint does not pay for either.
function LazyGuideVideo() {
  const wrapRef = useRef(null);
  const [nearViewport, setNearViewport] = useState(false);

  useEffect(() => {
    const node = wrapRef.current;
    if (!node || nearViewport) return undefined;
    if (typeof IntersectionObserver === 'undefined') {
      setNearViewport(true);
      return undefined;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) setNearViewport(true);
      },
      { rootMargin: '400px 0px' },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [nearViewport]);

  return (
    <div className="fin-guide-player" ref={wrapRef}>
      <video
        controls
        preload="none"
        poster={nearViewport ? '/videos/ledger-guidance-poster.jpg' : undefined}
        aria-label="Ledger guidance video in Urdu: how to use Ledger step by step"
      >
        {nearViewport && <source src="/videos/ledger-guidance.mp4" type="video/mp4" />}
      </video>
    </div>
  );
}

export default function LandingPage() {
  const router = useRouter();
  const { user } = useAuth();
  const enterApp = () => router.push(user ? '/overview' : '/login?mode=signup');

  useSeo({ title: SITE.title, description: SITE.description });

  return (
    <div className="fin-landing">
      <header className="fin-nav">
        <div className="fin-shell fin-nav-inner">
          <a className="fin-brand" href="#top" aria-label="Ledger home">
            <span className="fin-brand-mark">L</span>
            <span>LEDGER</span>
          </a>
          <nav className="fin-links" aria-label="Landing page navigation">
            <a href="#features">Features</a>
            <a href="#bills">Bill scan</a>
            <a href="#security">Security</a>
            <a href="#faq">FAQ</a>
            <Link href="/about">About</Link>
          </nav>
          <div className="fin-nav-actions">
            {(user?.isAdmin || user?.is_admin) && (
              <Link className="fin-admin-chip" href="/admin">
                Admin
              </Link>
            )}
            {!user && (
              <Link className="fin-nav-signin" href="/login">
                Sign in
              </Link>
            )}
            <button className="fin-button fin-button--small" onClick={enterApp}>
              {user ? 'Open dashboard' : 'Create account'}
            </button>
          </div>
        </div>
      </header>

      <main id="top">
        <section className="fin-hero" aria-labelledby="hero-title">
          <div className="fin-shell fin-hero-grid">
            <div className="fin-hero-copy">
              <div className="fin-kicker">Expense tracker for Pakistan</div>
              <h1 id="hero-title">
                See where
                <br />
                your money goes.
              </h1>
              <p>
                Ledger is an expense tracker for Pakistan. Track spending in PKR, set a monthly
                budget, scan bills, and ask Ledger AI about your money—all in one place.
              </p>
              <div className="fin-hero-actions">
                <button className="fin-button fin-button--primary" onClick={enterApp}>
                  {user ? 'Open dashboard' : 'Create account'} <Arrow />
                </button>
                <a className="fin-text-link" href="#bills">
                  See bill scanning
                </a>
              </div>
              <div className="fin-trust-row">
                <span>
                  <Check /> Built for Pakistan, PKR first
                </span>
                <span>
                  <Check /> Review every scan
                </span>
              </div>
            </div>

            <div className="fin-hero-visual">
              <img
                className="fin-hero-image"
                src="/images/ledger-bill-hero-warm.webp"
                width="1200"
                height="675"
                fetchPriority="high"
                decoding="async"
                alt="A receipt scanner beside a Ledger spending dashboard in warm desk light"
              />
            </div>
          </div>
        </section>

        <section className="fin-proof">
          <div className="fin-shell fin-proof-grid">
            <div>
              <strong>One view</strong>
              <span>Expenses, bills &amp; budgets</span>
            </div>
            <div>
              <strong>One scan</strong>
              <span>Document to reviewed record</span>
            </div>
            <div>
              <strong>One source</strong>
              <span>Bill and expense stay linked</span>
            </div>
          </div>
        </section>

        <section
          id="what-is-ledger"
          className="fin-section fin-overview"
          aria-labelledby="what-is-ledger-title"
        >
          <div className="fin-shell">
            <div className="fin-section-heading">
              <div>
                <span className="fin-eyebrow">The short answer</span>
                <h2 id="what-is-ledger-title">What is Ledger?</h2>
              </div>
              <p>{DEFINITION}</p>
            </div>
            <div className="fin-overview-grid">
              <div className="fin-overview-copy">
                <h3>Who it is for</h3>
                <ul>
                  {WHO_FOR.map((item) => (
                    <li key={item}>
                      <Check />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
                <p className="fin-updated">
                  Last updated <time dateTime={SITE.dateModified}>{SITE.dateModifiedLabel}</time>.
                </p>
              </div>
              <GlanceTable items={AT_A_GLANCE} caption="Ledger at a glance" />
            </div>
            <Link className="fin-guide-link" href="/how-to-track-expenses-in-pakistan">
              <span className="fin-guide-link-copy">
                <strong>New to expense tracking?</strong>
                <span>Read the free guide for Pakistan</span>
              </span>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </Link>
          </div>
        </section>

        <section id="features" className="fin-section">
          <div className="fin-shell">
            <div className="fin-section-heading">
              <div>
                <span className="fin-eyebrow">Everyday money, in one place</span>
                <h2>
                  Less sorting.
                  <br />
                  More understanding.
                </h2>
              </div>
              <p>
                Record spending, keep bills together, and check your monthly budget without piecing
                the details together by hand.
              </p>
            </div>
            <div className="fin-feature-grid">
              <article className="fin-feature-card">
                <div className="fin-feature-icon">
                  <svg viewBox="0 0 24 24">
                    <path d="M4 19V5M4 19h16M8 15l3-4 3 2 5-7" />
                  </svg>
                </div>
                <span>01</span>
                <h3>Expense tracking</h3>
                <p>Record spending quickly and organize every transaction by category and date.</p>
              </article>
              <article className="fin-feature-card">
                <div className="fin-feature-icon">
                  <svg viewBox="0 0 24 24">
                    <path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3ZM9 8h6M9 12h6" />
                  </svg>
                </div>
                <span>02</span>
                <h3>AI bill scanning</h3>
                <p>Upload a bill, review the details, and create its linked expense in one flow.</p>
              </article>
              <article className="fin-feature-card">
                <div className="fin-feature-icon">
                  <svg viewBox="0 0 24 24">
                    <path d="M12 3 4 7v5c0 5 3.4 8.7 8 10 4.6-1.3 8-5 8-10V7l-8-4Z" />
                    <path d="m9 12 2 2 4-5" />
                  </svg>
                </div>
                <span>03</span>
                <h3>Duplicate protection</h3>
                <p>
                  Server-side checks stop the same invoice from creating another bill or expense.
                </p>
              </article>
              <article className="fin-feature-card">
                <div className="fin-feature-icon">
                  <svg viewBox="0 0 24 24">
                    <circle cx="12" cy="12" r="9" />
                    <path d="M12 7v5l3 2" />
                  </svg>
                </div>
                <span>04</span>
                <h3>Budget guidance</h3>
                <p>See what remains, receive warnings, and know what is safe to spend today.</p>
              </article>
              <article className="fin-feature-card">
                <div className="fin-feature-icon">
                  <svg viewBox="0 0 24 24">
                    <path d="m12 3-2 6-6 2 6 2 2 6 2-6 6-2-6-2-2-6Z" />
                  </svg>
                </div>
                <span>05</span>
                <h3>Ledger AI</h3>
                <p>Ask about your spending in English, Roman Urdu or Urdu, by typing.</p>
              </article>
              <article className="fin-feature-card">
                <div className="fin-feature-icon">
                  <svg viewBox="0 0 24 24">
                    <path d="M5 20V10M12 20V4M19 20v-7" />
                  </svg>
                </div>
                <span>06</span>
                <h3>Useful analytics</h3>
                <p>Compare months, explore category pressure, and identify spending patterns.</p>
              </article>
            </div>
          </div>
        </section>

        <section id="bills" className="fin-section fin-bills">
          <div className="fin-shell fin-bills-grid">
            <div className="fin-bill-demo">
              <div className="fin-paper">
                <div className="fin-paper-head">
                  <span>UTILITY BILL</span>
                  <b>PKR</b>
                </div>
                <div className="fin-paper-vendor">K-Electric</div>
                <div className="fin-paper-rule" />
                <div className="fin-paper-row">
                  <span>Billing period</span>
                  <b>October</b>
                </div>
                <div className="fin-paper-row">
                  <span>Amount due</span>
                  <b>8,420.00</b>
                </div>
                <div className="fin-paper-row">
                  <span>Due date</span>
                  <b>18 Oct</b>
                </div>
                <div className="fin-scan-line" />
              </div>
              <div className="fin-data-card">
                <span>Expense created</span>
                <strong>Utilities · PKR 8,420</strong>
                <small>Bill and transaction linked</small>
              </div>
            </div>
            <div className="fin-bills-copy">
              <span className="fin-eyebrow">Receipt and bill scanner</span>
              <h2>
                Upload the bill.
                <br />
                Ledger does the filing.
              </h2>
              <p>
                Add a JPG, PNG, WEBP, or PDF from Transactions → Add Bill. The receipt scanner reads
                vendor, amount, dates and line items—including Rs amounts and day-first dates—then
                you review the details and save one clean bill with one linked expense.
              </p>
              <ol>
                <li>
                  <b>01</b>
                  <div>
                    <strong>Scan intelligently</strong>
                    <span>
                      Vendor, amount, dates, currency, and line items are extracted for review.
                    </span>
                  </div>
                </li>
                <li>
                  <b>02</b>
                  <div>
                    <strong>Stay in control</strong>
                    <span>Edit every field before anything is saved.</span>
                  </div>
                </li>
                <li>
                  <b>03</b>
                  <div>
                    <strong>Never count it twice</strong>
                    <span>
                      Server-side duplicate protection blocks repeat bills across every upload flow.
                    </span>
                  </div>
                </li>
              </ol>
            </div>
          </div>
        </section>

        <section id="security" className="fin-section fin-security">
          <div className="fin-shell fin-security-card">
            <div className="fin-lock">
              <svg viewBox="0 0 24 24">
                <rect x="4" y="10" width="16" height="11" rx="3" />
                <path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3" />
              </svg>
            </div>
            <div>
              <span className="fin-eyebrow">Private to your account</span>
              <h2>Your ledger belongs to you.</h2>
            </div>
            <ul className="fin-security-list">
              <li>
                <strong>Authenticated access</strong>
                <span>Every page and API request needs a signed-in session.</span>
              </li>
              <li>
                <strong>Owner-scoped records</strong>
                <span>
                  Queries are limited to your account, so other users cannot read your data.
                </span>
              </li>
              <li>
                <strong>Validated uploads</strong>
                <span>Files are checked by their signature before anything is stored.</span>
              </li>
              <li>
                <strong>Protected documents</strong>
                <span>Bill attachments can only be downloaded by their owner.</span>
              </li>
            </ul>
          </div>
        </section>

        <section id="guide" className="fin-section fin-guide" aria-labelledby="guide-title">
          <div className="fin-shell">
            <div className="fin-section-heading fin-section-heading--center">
              <div>
                <span className="fin-eyebrow">New to Ledger?</span>
                <h2 id="guide-title">Watch how it works</h2>
              </div>
              <p>
                A short Urdu guide: create your free account, add an expense, scan a bill, set a
                monthly budget, and ask Ledger AI about your money.
              </p>
            </div>
            <LazyGuideVideo />
          </div>
        </section>

        <section id="faq" className="fin-section fin-faq" aria-labelledby="faq-title">
          <div className="fin-shell">
            <div className="fin-section-heading fin-section-heading--center">
              <div>
                <span className="fin-eyebrow">Questions about Ledger</span>
                <h2 id="faq-title">Common questions</h2>
              </div>
              <p>Short, direct answers about how Ledger works and what happens to your data.</p>
            </div>
            <div className="fin-faq-list">
              {FAQ.map((item) => (
                <details className="fin-faq-item" name="faq" key={item.id}>
                  <summary>
                    <h3>{item.question}</h3>
                    <span className="fin-faq-icon" aria-hidden="true" />
                  </summary>
                  <p>{item.answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="fin-cta">
          <div className="fin-shell fin-cta-panel">
            <div className="fin-cta-copy">
              <span className="fin-eyebrow">Start with today</span>
              <h2>Begin with one expense.</h2>
              <p>Build a clearer picture of your month as you go.</p>
              <button className="fin-button fin-button--light" onClick={enterApp}>
                {user ? 'Open your dashboard' : 'Start your ledger'} <Arrow />
              </button>
            </div>
            <div className="fin-cta-path" aria-label="What you can do in Ledger">
              <div>
                <b>01</b>
                <span>
                  <strong>Track today</strong>
                  <small>Record daily spending in seconds</small>
                </span>
                <i>
                  <Check />
                </i>
              </div>
              <div>
                <b>02</b>
                <span>
                  <strong>Scan the paperwork</strong>
                  <small>Turn a reviewed bill into an expense</small>
                </span>
                <i>
                  <Check />
                </i>
              </div>
              <div>
                <b>03</b>
                <span>
                  <strong>Understand the month</strong>
                  <small>See patterns before they become surprises</small>
                </span>
                <i>
                  <Check />
                </i>
              </div>
            </div>
          </div>
        </section>
      </main>
      <footer className="fin-footer fin-foot">
        <div className="fin-shell fin-foot-grid">
          <div className="fin-foot-brand">
            <a className="fin-brand" href="#top" aria-label="Ledger home">
              <span className="fin-brand-mark">L</span>
              <span>LEDGER</span>
            </a>
            <p>
              Track expenses in PKR and USD, scan bills with AI, and understand your monthly
              spending in one place.
            </p>
            <ul className="fin-foot-currencies" aria-label="Supported currencies">
              {['PKR', 'USD'].map((code) => (
                <li key={code}>{code}</li>
              ))}
            </ul>
          </div>

          <nav className="fin-foot-col" aria-label="Product">
            <strong>Product</strong>
            <a href="#features">Features</a>
            <a href="#bills">Bill scanning</a>
            <a href="#security">Security</a>
            <a href="#faq">FAQ</a>
            <Link href="/how-to-track-expenses-in-pakistan">Expense tracking guide</Link>
            <Link href="/about">About Ledger PK</Link>
            <Link href="/blog/easypaisa-jazzcash-kharcha-track-kaise-karein">EasyPaisa/JazzCash kharcha guide</Link>
          </nav>

          <nav className="fin-foot-col" aria-label="Account">
            <strong>Account</strong>
            <button type="button" onClick={() => router.push('/login')}>
              Sign in
            </button>
            <button type="button" onClick={enterApp}>
              {user ? 'Open dashboard' : 'Create account'}
            </button>
            <button type="button" onClick={() => router.push('/overview')}>
              Try demo mode
            </button>
          </nav>

          <div className="fin-foot-col">
            <strong>Your data</strong>
            <span className="fin-foot-fact">Private to your account</span>
            <span className="fin-foot-fact">Passwords are hashed</span>
            <span className="fin-foot-fact">You review every AI scan</span>
          </div>
        </div>

        <div className="fin-shell fin-foot-bottom">
          <small>© 2026 Ledger. Built for Pakistan.</small>
          <a href="#top">
            Back to top <span aria-hidden="true">↑</span>
          </a>
        </div>
      </footer>
    </div>
  );
}
