/**
 * Single source of truth for everything search engines, answer engines and AI
 * assistants read about Ledger.
 *
 * The landing page renders this data, the build injects the same data into
 * Next.js page metadata, structured data and `llms.txt` are generated from it.
 * Keeping one copy means the visible FAQ and structured data can never drift
 * apart, which search engines penalise.
 *
 * Plain ESM with no JSX or aliases so server-side route handlers can import it.
 * Every statement here is checked against what the app actually does. Pricing,
 * certifications and security claims the code cannot back up are left out.
 */

export const SITE = {
  name: 'Ledger',
  alternateName: 'Ledger Pakistan',
  title: 'Ledger | Expense Tracker for Pakistan with AI Bill Scanning',
  tagline: 'Track expenses in PKR, scan Pakistani bills and ask AI about your money.',
  description:
    'Free expense tracker for Pakistan: track spending in PKR, set budgets and scan bills with AI. Ask questions in English, Roman Urdu or Urdu.',
  keywords: [
    'expense tracker Pakistan',
    'expense tracker app Pakistan',
    'money tracker Pakistan',
    'expense manager app Pakistan',
    'budget app Pakistan',
    'bill scanner app',
    'receipt scanner',
    'AI receipt scanner',
    'PKR expense tracker',
    'Urdu expense tracker',
    'Roman Urdu finance assistant',
    'personal finance app',
  ],
  /** BCP 47 tag for the page language; the market is Pakistan. */
  locale: 'en-PK',
  /** Open Graph locales use underscores, not hyphens. */
  ogLocale: 'en_PK',
  /** Primary market. Used in structured data and the llms.txt files. */
  country: 'Pakistan',
  countryCode: 'PK',
  /** Default currency shown in the app and used for the free offer. */
  currency: 'PKR',
  themeColor: '#2b2d33',
  image: '/og-image.png',
  imageAlt: 'Ledger dashboard showing spending, budget progress and a scanned bill',
  heroImage: '/images/ledger-bill-hero-warm.webp',
  /** Schema.org application category. Matches what the product actually is. */
  applicationCategory: 'FinanceApplication',
  applicationSubCategory: 'Personal expense tracker',
  /** Written last time the public copy changed. Used for JSON-LD freshness. */
  datePublished: '2026-01-15',
  dateModified: '2026-12-10',
  dateModifiedLabel: 'December 2026',
};

/** One-sentence definition, written to be quoted as a direct answer. */
export const DEFINITION =
  'Ledger is a personal finance web app built for Pakistan that tracks expenses in PKR, scans bills and invoices with AI, and answers questions about spending in English, Roman Urdu or Urdu.';

/**
 * Short, factual facts written to be lifted into an AI answer or a featured
 * snippet. They are rendered as a visible definition list on the landing page
 * and reused in structured data, so the page and the markup always agree.
 */
export const AT_A_GLANCE = [
  {
    label: 'What it is',
    value: 'A web app for expense tracking, monthly budgeting and AI bill scanning.',
  },
  {
    label: 'Built for',
    value: 'Pakistan: PKR is the default currency and Pakistani bill formats are supported.',
  },
  {
    label: 'Best for',
    value:
      'Individuals in Pakistan who want a clear monthly picture without building a spreadsheet.',
  },
  {
    label: 'Bill files',
    value: 'JPG, PNG, WEBP or PDF, up to 4 MB per bill.',
  },
  {
    label: 'Currencies',
    value: 'PKR, USD, EUR, GBP and INR, with PKR as the default.',
  },
  {
    label: 'Languages',
    value: 'English, Roman Urdu and Urdu, typed or spoken.',
  },
  {
    label: 'Where it runs',
    value: 'Any modern desktop or mobile web browser, with nothing to install.',
  },
  {
    label: 'Your data',
    value: 'Records are tied to your account and other users cannot read them.',
  },
];

/** Who the product is actually useful for. Kept short and concrete. */
export const WHO_FOR = [
  'People in Pakistan who want to record daily spending in PKR in a few seconds.',
  'Anyone with paper utility bills, receipts or invoices who wants them searchable and linked to expenses.',
  'Users who budget monthly and want a warning before they overspend.',
  'Urdu or Roman Urdu speakers who would rather ask a question than fill a form.',
];

export const FEATURES = [
  'PKR-first expense tracking with USD, EUR, GBP and INR support',
  'Expense tracking with categories, notes and dates',
  'Monthly budgets with progress and over-budget warnings',
  'AI bill and invoice scanning from JPG, PNG, WEBP or PDF',
  'Bill reading tuned for Pakistani-style documents with "Rs" amounts and day-first dates',
  'Duplicate bill protection',
  'Spending analytics: daily trend, category breakdown, month comparison, weekday heatmap',
  'Ledger AI assistant for questions about your spending, in English, Roman Urdu or Urdu',
  'Light and dark themes',
];

export const FAQ = [
  {
    id: 'what-is-ledger',
    question: 'What is Ledger?',
    answer:
      'Ledger is a personal finance web app built for Pakistan. It tracks your expenses in PKR, keeps your bills and invoices in one place, shows how you are doing against a monthly budget, and has an AI assistant that answers questions about your spending.',
  },
  {
    id: 'pakistan',
    question: 'Is Ledger available in Pakistan?',
    answer:
      'Yes. Ledger is a browser-based web app built for Pakistan: PKR is the default currency, bill scanning reads Pakistani-style documents such as utility bills, receipts and invoices, and the AI assistant understands English, Roman Urdu and Urdu. There is nothing to install.',
  },
  {
    id: 'pakistani-bills',
    question: 'Does Ledger support Pakistani bills and PKR amounts?',
    answer:
      'Yes. Amounts are recorded in PKR by default, and scanning understands "Rs" amounts and the day-first dates common on Pakistani bills. Upload a JPG, PNG, WEBP or PDF up to 4 MB, review the extracted vendor, date, line items and total, then save one bill with one linked expense.',
  },
  {
    id: 'how-bill-scanning-works',
    question: 'How does AI bill scanning work?',
    answer:
      'Upload a photo or PDF of a bill, receipt or invoice. Ledger reads the vendor, dates, currency, line items, tax and total and fills in the form for you. You review and edit every field, and nothing is saved until you confirm. Files that are not bills are rejected with an explanation.',
  },
  {
    id: 'which-files-and-currencies',
    question: 'Which file types and currencies are supported?',
    answer:
      'Bills can be uploaded as JPG, PNG, WEBP or PDF files up to 4 MB. Amounts can be recorded in PKR, USD, EUR, GBP or INR.',
  },
  {
    id: 'duplicate-bills',
    question: 'Can Ledger count the same bill twice?',
    answer:
      'No. The server blocks a bill when the same vendor and invoice number already exist, or when the vendor, total and issue date match an existing bill. Each saved bill creates exactly one linked expense.',
  },
  {
    id: 'ledger-ai',
    question: 'What can the Ledger AI assistant do?',
    answer:
      'You can ask it about your spending, budget and bills in English, Roman Urdu or Urdu, by typing or by voice. For example: how much did I spend on food this month, or how much budget is left. The assistant is read-only: it never creates or changes expenses.',
  },
  {
    id: 'urdu',
    question: 'Can I use Ledger in Urdu or Roman Urdu?',
    answer:
      'Yes. The Ledger AI assistant understands English, Roman Urdu and Urdu, typed or spoken. Ask how much you spent on food this month, how much budget is left, or what a bill was for, and it answers from your own records.',
  },
  {
    id: 'free',
    question: 'Is Ledger free to use?',
    answer:
      'Yes. Ledger has no paid tier or subscription: creating an account gives you expense tracking, monthly budgets, bill scanning, analytics and the AI assistant.',
  },
  {
    id: 'free-expense-tracker-pakistan',
    question: 'Is there a free expense tracker app for Pakistan?',
    answer:
      'Yes. Ledger is a free, browser-based expense tracker and money tracker for Pakistan. PKR is the default currency, bills can be scanned with AI, and you can ask questions in English, Roman Urdu or Urdu. There is no app to install and no subscription.',
  },
  {
    // "bill scanner" searches in Pakistan mostly mean utility-bill checking;
    // this answer keeps the product's expense-scanning intent unambiguous.
    id: 'utility-bill-checker',
    question: 'Is Ledger a utility bill checker?',
    answer:
      'No. Ledger is not an online MEPCO, GEPCO or K-Electric bill checker and does not look up bill amounts from a utility. It scans a photo or PDF of a bill you already have, extracts the vendor, dates, line items and total, and saves it as one reviewed expense.',
  },
  {
    id: 'excel-comparison',
    question: 'Does Ledger replace an Excel expense tracker?',
    answer:
      'Ledger is an app rather than a spreadsheet: it stores expenses and bills, tracks a monthly budget, scans paper bills and answers questions about your spending. You do not have to maintain formulas or copy rows, and the same record is visible on desktop and mobile.',
  },
  {
    id: 'privacy',
    question: 'Is my financial data private?',
    answer:
      'Every record is tied to your account and other users cannot read it. Passwords are hashed, sign-in uses a short-lived token with a protected refresh cookie, uploads are checked by their file signature, and bill documents can only be downloaded by their owner. AI features send the relevant spending data or the document you upload to Google Gemini to produce an answer.',
  },
  {
    id: 'devices',
    question: 'Does Ledger work on my phone?',
    answer:
      'Yes. Ledger runs in any modern web browser on desktop and mobile, with light and dark themes. If the server cannot be reached, the app falls back to a local demo mode stored in your browser.',
  },
];

export const BILL_STEPS = [
  {
    name: 'Upload the bill',
    text: 'Open Transactions, choose Add Bill and drop in a photo or PDF of a bill, receipt or invoice. "Rs" amounts and day-first dates are read as written.',
  },
  {
    name: 'Review the details',
    text: 'Ledger fills in the vendor, dates, currency, line items and total. Check each field and edit anything that is wrong.',
  },
  {
    name: 'Save once',
    text: 'Confirm to save one bill with one linked expense. Duplicate protection blocks the same bill from being added twice.',
  },
];

/** Public, indexable pages. Everything behind sign-in is deliberately absent. */
export const PUBLIC_PAGES = [
  {
    path: '/',
    title: 'Home',
    description: 'What Ledger does, how bill scanning works and answers to common questions.',
    changefreq: 'monthly',
    priority: '1.0',
  },
  {
    path: '/about',
    title: 'About Ledger',
    description:
      'Ledger for Pakistan: who it is for, what it does, how PKR bill scanning works, supported formats and how account data is handled.',
    changefreq: 'monthly',
    priority: '0.7',
  },
];

/** App routes that need a session. Disallowed in robots.txt and marked noindex. */
export const PRIVATE_PATHS = [
  '/login',
  '/overview',
  '/transactions',
  '/bills',
  '/insights',
  '/analytics',
  '/settings',
  '/admin',
  '/reset-password',
  '/api',
];

/** Crawlers that feed search and AI assistants. Allowed explicitly so the intent is on record. */
export const AI_CRAWLERS = [
  'GPTBot',
  'OAI-SearchBot',
  'ChatGPT-User',
  'ClaudeBot',
  'Claude-User',
  'PerplexityBot',
  'Perplexity-User',
  'Google-Extended',
  'Applebot-Extended',
  'Amazonbot',
  'Meta-ExternalAgent',
  'MistralAI-User',
  'DuckAssistBot',
  'CCBot',
];

/**
 * Resolves the public origin for canonical links, sitemaps and structured data.
 *
 * `NEXT_PUBLIC_SITE_URL` is the explicit setting. On Vercel the production URL
 * is provided automatically. Local development falls back to localhost so the
 * sitemap and canonical tags can be tested. In a non-Vercel production build
 * with no configured URL the function returns an empty string, which makes the
 * routes omit absolute URLs instead of publishing a wrong canonical.
 */
export const resolveSiteUrl = () => {
  const explicit = (process.env.NEXT_PUBLIC_SITE_URL || process.env.SITE_URL || '').trim();
  if (explicit) return explicit.replace(/\/+$/, '');

  const vercel = (
    process.env.VERCEL_PROJECT_PRODUCTION_URL ||
    process.env.VERCEL_URL ||
    process.env.NEXT_PUBLIC_VERCEL_URL ||
    ''
  ).trim();
  if (vercel) return `https://${vercel.replace(/^https?:\/\//, '').replace(/\/+$/, '')}`;

  if (process.env.NODE_ENV !== 'production') return 'http://localhost:3000';

  return '';
};

export const absoluteUrl = (siteUrl, path = '/') => {
  if (!siteUrl) return path;
  const base = siteUrl.replace(/\/+$/, '');
  if (!path || path === '/') return base;
  return `${base}${path.startsWith('/') ? path : `/${path}`}`;
};

/** Primary market, reused by every entity that can carry an area. */
const COUNTRY = { '@type': 'Country', name: SITE.country };

export const faqJsonLd = () => ({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  inLanguage: SITE.locale,
  mainEntity: FAQ.map((item) => ({
    '@type': 'Question',
    name: item.question,
    acceptedAnswer: { '@type': 'Answer', text: item.answer },
  })),
});

export const howToJsonLd = () => ({
  '@context': 'https://schema.org',
  '@type': 'HowTo',
  name: 'How to scan a bill with Ledger',
  description:
    'Turn a photo or PDF of a Pakistani bill into a reviewed record and one linked expense.',
  inLanguage: SITE.locale,
  totalTime: 'PT1M',
  tool: [{ '@type': 'HowToTool', name: 'A web browser' }],
  step: BILL_STEPS.map((step, index) => ({
    '@type': 'HowToStep',
    position: index + 1,
    name: step.name,
    text: step.text,
  })),
});

/** Structured data present on every page: who and what Ledger is. */
export const siteJsonLd = (siteUrl) => {
  const url = siteUrl ? absoluteUrl(siteUrl, '/') : undefined;
  const logo = siteUrl ? absoluteUrl(siteUrl, '/icon.svg') : undefined;
  const screenshot = siteUrl ? absoluteUrl(siteUrl, SITE.image) : undefined;
  const organizationId = url ? `${url}#organization` : undefined;
  const websiteId = url ? `${url}#website` : undefined;
  const applicationId = url ? `${url}#application` : undefined;

  return [
    {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      ...(organizationId ? { '@id': organizationId } : {}),
      name: SITE.name,
      alternateName: SITE.alternateName,
      ...(url ? { url } : {}),
      ...(logo ? { logo } : {}),
      description: SITE.description,
      slogan: SITE.tagline,
      areaServed: COUNTRY,
      knowsLanguage: ['en-PK', 'ur'],
      knowsAbout: [
        'Expense tracking in Pakistan',
        'Personal budgeting',
        'Bill and invoice scanning',
        'PKR amounts and Pakistani bill formats',
        'Urdu and Roman Urdu finance questions',
        'Spending analytics',
      ],
    },
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      ...(websiteId ? { '@id': websiteId } : {}),
      name: SITE.name,
      alternateName: SITE.alternateName,
      ...(url ? { url } : {}),
      description: SITE.tagline,
      inLanguage: SITE.locale,
      ...(organizationId ? { publisher: { '@id': organizationId } } : {}),
    },
    {
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      ...(applicationId ? { '@id': applicationId } : {}),
      name: SITE.name,
      alternateName: SITE.alternateName,
      applicationCategory: SITE.applicationCategory,
      applicationSubCategory: SITE.applicationSubCategory,
      operatingSystem: 'Web',
      browserRequirements: 'Requires a modern web browser with JavaScript enabled.',
      description: DEFINITION,
      featureList: FEATURES,
      inLanguage: SITE.locale,
      availableLanguage: ['English', 'Urdu', 'Roman Urdu'],
      areaServed: COUNTRY,
      isAccessibleForFree: true,
      // The code contains no billing or paid tier, so the app is free to use.
      offers: { '@type': 'Offer', price: '0', priceCurrency: SITE.currency },
      ...(url ? { url } : {}),
      ...(screenshot ? { screenshot } : {}),
      ...(websiteId ? { isPartOf: { '@id': websiteId } } : {}),
      ...(organizationId ? { publisher: { '@id': organizationId } } : {}),
    },
  ];
};

/** The home page as a document, linked to the site and app entities above. */
export const webPageJsonLd = (siteUrl) => {
  const url = siteUrl ? absoluteUrl(siteUrl, '/') : undefined;
  const image = siteUrl ? absoluteUrl(siteUrl, SITE.image) : undefined;

  return {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    ...(url ? { '@id': `${url}#webpage`, url } : {}),
    name: SITE.title,
    description: SITE.description,
    inLanguage: SITE.locale,
    keywords: SITE.keywords.join(', '),
    datePublished: SITE.datePublished,
    dateModified: SITE.dateModified,
    ...(image
      ? { primaryImageOfPage: { '@type': 'ImageObject', url: image, width: 1200, height: 630 } }
      : {}),
    // AEO: mark the answer-first blocks so assistants can quote them directly.
    speakable: {
      '@type': 'SpeakableSpecification',
      cssSelector: ['#hero-title', '#what-is-ledger p', '#faq summary h3'],
    },
    ...(url
      ? { isPartOf: { '@id': `${url}#website` }, about: { '@id': `${url}#application` } }
      : {}),
  };
};

/** About page as a document with its own URL. */
export const aboutPageJsonLd = (siteUrl) => {
  const url = siteUrl ? absoluteUrl(siteUrl, '/about') : undefined;

  return {
    '@context': 'https://schema.org',
    '@type': 'AboutPage',
    ...(url ? { '@id': `${url}#webpage`, url } : {}),
    name: 'About Ledger',
    description: PUBLIC_PAGES[1].description,
    inLanguage: SITE.locale,
    keywords: SITE.keywords.join(', '),
    datePublished: SITE.datePublished,
    dateModified: SITE.dateModified,
    speakable: {
      '@type': 'SpeakableSpecification',
      cssSelector: ['#about-title'],
    },
    ...(siteUrl
      ? {
          isPartOf: { '@id': `${absoluteUrl(siteUrl, '/')}#website` },
          about: { '@id': `${absoluteUrl(siteUrl, '/')}#application` },
        }
      : {}),
  };
};

/** Home > About breadcrumb, only emitted when absolute URLs exist. */
export const aboutBreadcrumbJsonLd = (siteUrl) => {
  if (!siteUrl) return null;

  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: absoluteUrl(siteUrl, '/') },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'About Ledger',
        item: absoluteUrl(siteUrl, '/about'),
      },
    ],
  };
};
