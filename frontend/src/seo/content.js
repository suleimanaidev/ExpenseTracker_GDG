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
  name: 'Ledger PK',
  alternateName: 'Ledger',
  title: 'Ledger PK | Free Expense Tracker Pakistan & AI Bill Scanner',
  tagline: 'Track expenses in PKR, scan Pakistani bills and ask AI about your money.',
  description:
    'Free online expense tracker for Pakistan: track spending in PKR, set monthly budgets, scan bills with AI, and ask in English, Roman Urdu or Urdu. No bank sync.',
  keywords: [
    'expense tracker Pakistan',
    'free expense tracker Pakistan',
    'online expense tracker Pakistan',
    'expense tracker app Pakistan',
    'expense tracker without bank sync',
    'expense tracker without subscription',
    'expense tracker online free Pakistan',
    'money tracker Pakistan',
    'expense manager app Pakistan',
    'budget app Pakistan',
    'daily expense tracker',
    'expense tracker for daily expenses',
    'bill scanner app',
    'receipt scanner',
    'AI receipt scanner',
    'PKR expense tracker',
    'Urdu expense tracker',
    'kharcha tracker',
    'expense tracker meaning in Urdu',
    'tracking expenses meaning in Urdu',
    'expense sheet kaise banaye',
    'expense tracker kya hota hai',
    'how to track expenses in Pakistan',
    'Roman Urdu finance assistant',
    'personal finance app',
    'easypaisa kharcha track kaise karein',
    'jazzcash expense track',
    'hisab kitab app Pakistan',
    'ghar ka hisab kitab',
    'monthly budget Pakistan',
    'salary budget Pakistan',
    'daily kharcha hisab',
    'bijli bill expense tracker',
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
  dateModified: '2026-12-26',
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
    value: 'PKR and USD, with PKR as the default.',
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
  'Students and first-job earners who want to track daily kharcha in PKR without building an expense sheet.',
  'Urdu or Roman Urdu speakers who would rather ask a question than fill a form.',
];

/**
 * Bilingual definition of the category itself. "Expense tracker kya hota hai"
 * is a real question people type in Pakistan, so the guide page answers it in
 * one sentence before moving on to the how-to.
 */
export const EXPENSE_TRACKER_MEANING =
  'An expense tracker is a record of your spending. "Expense tracker kya hota hai" means "what is an expense tracker": it is a kharcha tracker that groups each purchase by category and date, totals it, and compares the total with a monthly budget so you can see where your money goes.';

/** The how-to that the guide page renders and its HowTo schema describes. */
export const TRACKING_STEPS = [
  {
    name: 'Choose one place to record spending',
    text: 'Keep every expense in one ledger instead of notes, screenshots and memory. Ledger stores expenses and bills together in your account.',
  },
  {
    name: 'Add each expense the same day',
    text: 'Enter the amount in PKR, choose a category and date, and add a note if it helps. A receipt or invoice can be scanned and reviewed instead of typed.',
  },
  {
    name: 'Review the month against a budget',
    text: 'Set a monthly budget, watch the progress and safe-to-spend figure, and use the category breakdown to see which expenses are growing.',
  },
];

export const FEATURES = [
  'PKR-first expense tracking with USD support',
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
    id: 'utility-bill-checker',
    question: 'Is Ledger a utility bill checker?',
    answer:
      'No. Ledger is not an online MEPCO, GEPCO or K-Electric bill checker and does not look up bill amounts from a utility. If you want to check a utility amount, use your distribution company’s official bill portal. Ledger scans a photo or PDF of a bill you already have, extracts the vendor, dates, line items and total, and saves it as one reviewed expense.',
  },
  {
    id: 'privacy',
    question: 'Is my financial data private?',
    answer:
      'Every record is tied to your account and other users cannot read it. Passwords are hashed, sign-in uses a short-lived token with a protected refresh cookie, uploads are checked by their file signature, and bill documents can only be downloaded by their owner. AI features send the relevant spending data or the document you upload to Google Gemini to produce an answer.',
  },
  {
    id: 'kya-hota-hai',
    question: 'Expense tracker kya hota hai? (What does expense tracker mean?)',
    answer:
      'An expense tracker, or kharcha tracker, is a record of what you spend, grouped by category and date so you can see where your money goes. In Ledger you add each expense in PKR or scan a bill, and the app totals it against your monthly budget. It is not a bank account and it does not move money.',
  },
  {
    id: 'urdu-meaning',
    question: 'What does expense tracker mean in Urdu?',
    answer:
      'Expense tracker in Urdu is kharcha tracker: kharcha (خرچہ) means expense, and a tracker keeps a record of it. In Ledger you add each expense in PKR or scan a bill, the app groups spending by category and date, and the monthly total is compared with your budget.',
  },
  {
    id: 'expense-sheet',
    question: 'How do I make an expense sheet in Excel or Google Sheets?',
    answer:
      'An expense sheet is a spreadsheet where each row is one expense with a date, category and amount, plus a formula that totals the month. It works while you keep it updated, but you maintain the formulas and copy each row yourself, and it cannot read a receipt. Ledger is the same idea without the sheet: add the expense or scan a bill, and the totals, categories and budget update together.',
  },
  {
    id: 'daily-expenses',
    question: 'How do I track daily expenses in Pakistan?',
    answer:
      'Pick one place to record every expense, add each purchase on the day it happens, and review the week against a monthly budget. In Ledger, add an expense with a category and date in PKR, or scan a receipt and confirm the details. The daily trend and category breakdown show where the month is going. You do not need Excel or a spreadsheet.',
  },
  {
    id: 'scan-with-phone',
    question: 'How do I scan a bill with my phone?',
    answer:
      'Open Ledger in your phone browser, go to Transactions → Add Bill, and choose or photograph a JPG, PNG, WEBP or PDF up to 4 MB. Ledger reads the vendor, dates, line items and total, you correct anything that is wrong, and nothing is saved until you confirm. It scans a bill you already have; it does not look up an amount from MEPCO, GEPCO or K-Electric.',
  },
  {
    id: 'no-bank-sync',
    question: 'Does Ledger need bank sync or a bank account?',
    answer:
      'No. Ledger does not connect to a bank, wallet or card. You add expenses yourself, or scan a bill and review the extracted vendor, date and total before saving. That means no bank credentials are shared and no transactions are imported automatically.',
  },
];

/**
 * The questions the guide page answers. Kept as ids so the guide, its FAQPage
 * schema and `llms.txt` all render the exact same answers as the landing page.
 */
export const GUIDE_FAQ = [
  'kya-hota-hai',
  'urdu-meaning',
  'daily-expenses',
  'expense-sheet',
  'scan-with-phone',
  'no-bank-sync',
  'utility-bill-checker',
]
  .map((id) => FAQ.find((item) => item.id === id))
  .filter(Boolean);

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

/** The informational guide that supports the product page without competing with it. */
export const GUIDE_PATH = '/how-to-track-expenses-in-pakistan';
export const BLOG_PATH = '/blog/easypaisa-jazzcash-kharcha-track-kaise-karein';
export const BLOG_TITLE = 'EasyPaisa aur JazzCash ka kharcha track kaise karein?';
export const BLOG_IMAGE = '/images/blog-easypaisa-jazzcash-thumbnail.svg';
export const BLOG_IMAGE_ALT = 'ایزی پیسہ اور جاز کیش کا خرچہ کیسے ٹریک کریں؟ Ledger PK thumbnail';
export const BLOG_DESCRIPTION = 'EasyPaisa aur JazzCash kharcha sahi track karein: bill aur load expense likhein, top-up dobara na ginein, Ledger PK mein note ke saath hisab rakhein.';
export const BLOG_FAQ = [
  { question: 'EasyPaisa ka kharcha track kaise karein?', answer: 'Har payment par amount, category aur date Ledger PK mein add karein aur note mein EasyPaisa likhein. Bijli bill, mobile load, shopping aur fees expense hain. Wallet top-up sirf paisa move hona hai, is liye use expense na likhein.' },
  { question: 'JazzCash top-up expense hota hai ya nahi?', answer: 'Nahi. Bank se JazzCash ya EasyPaisa mein paisa bhejna transfer hai. Asal kharcha tab likhein jab us paisay se bill, load ya shopping pay ho, warna ek hi paisa do dafa gin liya jayega.' },
  { question: 'Kya Ledger PK EasyPaisa ya JazzCash se auto connect hota hai?', answer: 'Nahi. Ledger PK kisi bank, card ya wallet se connect nahi hota aur transactions auto import nahi karta. Aap expense khud add karte hain ya bill scan karke review ke baad save karte hain.' },
];
export const BLOG_STEPS = [
  { name: 'Payment ke waqt expense add karein', text: 'Ledger PK mein Transactions khol kar amount in PKR, category aur date add karein. Note mein EasyPaisa ya JazzCash likh dein taake baad mein wallet ka hisab alag nazar aaye.' },
  { name: 'Sirf asal kharcha ginein', text: 'Bill, mobile load, QR shopping aur service fee expense hain. Bank se wallet top-up aur wallet se cash nikalna transfer hai; cash se jo cheez khareedein, sirf wahi expense likhein.' },
  { name: 'Haftay mein ek dafa history mila lein', text: 'EasyPaisa ya JazzCash ki transaction history khol kar Ledger PK ke entries se mila lein. Jo payment reh gayi ho use usi category mein add kar dein.' },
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
  {
    path: GUIDE_PATH,
    title: 'How to Track Expenses in Pakistan',
    description:
      'A practical guide to tracking daily expenses in Pakistan: one place to record spending, PKR categories, monthly budgets and AI bill scanning.',
    changefreq: 'monthly',
    priority: '0.8',
  },
  {
    path: BLOG_PATH,
    title: BLOG_TITLE,
    description: BLOG_DESCRIPTION,
    changefreq: 'monthly',
    priority: '0.8',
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

const faqPage = (items, siteUrl, path) => {
  const url = siteUrl ? absoluteUrl(siteUrl, path) : undefined;

  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    ...(url ? { '@id': `${url}#faq` } : {}),
    inLanguage: SITE.locale,
    mainEntity: items.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: { '@type': 'Answer', text: item.answer },
    })),
  };
};

export const faqJsonLd = (siteUrl = '') => faqPage(FAQ, siteUrl, '/');

export const guideFaqJsonLd = (siteUrl = '') => faqPage(GUIDE_FAQ, siteUrl, GUIDE_PATH);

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
      ? {
          isPartOf: { '@id': `${url}#website` },
          about: { '@id': `${url}#application` },
          // Ties the page to the FAQ block that sits on it, so an answer engine
          // can resolve the questions without re-parsing the accordion.
          mainEntity: { '@id': `${url}#faq` },
        }
      : {}),
  };
};

const pageByPath = (path) => PUBLIC_PAGES.find((page) => page.path === path);

/** About page as a document with its own URL. */
export const aboutPageJsonLd = (siteUrl) => {
  const url = siteUrl ? absoluteUrl(siteUrl, '/about') : undefined;

  return {
    '@context': 'https://schema.org',
    '@type': 'AboutPage',
    ...(url ? { '@id': `${url}#webpage`, url } : {}),
    name: 'About Ledger',
    description: pageByPath('/about')?.description ?? SITE.description,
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

/** The guide as an Article, with its own FAQ and how-to pointing at it. */
export const guidePageJsonLd = (siteUrl) => {
  const url = siteUrl ? absoluteUrl(siteUrl, GUIDE_PATH) : undefined;
  const site = siteUrl ? absoluteUrl(siteUrl, '/') : undefined;
  const image = siteUrl ? absoluteUrl(siteUrl, SITE.image) : undefined;
  const page = pageByPath(GUIDE_PATH);

  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    ...(url ? { '@id': `${url}#article`, url, mainEntityOfPage: url } : {}),
    headline: 'How to Track Expenses in Pakistan',
    description: page?.description ?? SITE.description,
    inLanguage: SITE.locale,
    keywords: SITE.keywords.join(', '),
    datePublished: SITE.datePublished,
    dateModified: SITE.dateModified,
    ...(image ? { image } : {}),
    author: site ? { '@type': 'Organization', '@id': `${site}#organization` } : undefined,
    publisher: site ? { '@type': 'Organization', '@id': `${site}#organization` } : undefined,
    about: site ? { '@id': `${site}#application` } : undefined,
    isPartOf: site ? { '@id': `${site}#website` } : undefined,
    speakable: {
      '@type': 'SpeakableSpecification',
      cssSelector: ['#guide-title', '#guide-answer', '#guide-faq summary h3'],
    },
  };
};

/** HowTo for tracking expenses, rendered as the numbered list on the guide. */
export const trackingHowToJsonLd = (siteUrl = '') => {
  const url = siteUrl ? absoluteUrl(siteUrl, GUIDE_PATH) : undefined;

  return {
    '@context': 'https://schema.org',
    '@type': 'HowTo',
    ...(url ? { '@id': `${url}#howto` } : {}),
    name: 'How to track expenses in Pakistan',
    description:
      'Record daily spending in PKR in one place, review it against a monthly budget, and use categories to see where the money goes.',
    inLanguage: SITE.locale,
    totalTime: 'PT5M',
    tool: [{ '@type': 'HowToTool', name: 'A web browser' }],
    step: TRACKING_STEPS.map((step, index) => ({
      '@type': 'HowToStep',
      position: index + 1,
      name: step.name,
      text: step.text,
    })),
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

/** Home > Guide breadcrumb, only emitted when absolute URLs exist. */
export const guideBreadcrumbJsonLd = (siteUrl) => {
  if (!siteUrl) return null;

  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: absoluteUrl(siteUrl, '/') },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'How to Track Expenses in Pakistan',
        item: absoluteUrl(siteUrl, GUIDE_PATH),
      },
    ],
  };
};

export const blogPageJsonLd = (siteUrl) => {
  const url = siteUrl ? absoluteUrl(siteUrl, BLOG_PATH) : undefined;
  const site = siteUrl ? absoluteUrl(siteUrl, '/') : undefined;
  const image = siteUrl ? absoluteUrl(siteUrl, SITE.image) : undefined;
  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    ...(url ? { '@id': `${url}#article`, url, mainEntityOfPage: url } : {}),
    headline: BLOG_TITLE,
    description: BLOG_DESCRIPTION,
    inLanguage: SITE.locale,
    keywords: 'easypaisa kharcha track, jazzcash expense track, hisab kitab app Pakistan, monthly budget Pakistan',
    datePublished: '2026-12-26',
    dateModified: SITE.dateModified,
    ...(image ? { image } : {}),
    author: site ? { '@type': 'Organization', '@id': `${site}#organization` } : undefined,
    publisher: site ? { '@type': 'Organization', '@id': `${site}#organization` } : undefined,
    about: site ? { '@id': `${site}#application` } : undefined,
    isPartOf: site ? { '@id': `${site}#website` } : undefined,
    speakable: { '@type': 'SpeakableSpecification', cssSelector: ['#blog-title', '#blog-answer', '#blog-faq summary h3'] },
  };
};
export const blogFaqJsonLd = (siteUrl = '') => faqPage(BLOG_FAQ, siteUrl, BLOG_PATH);
export const blogHowToJsonLd = (siteUrl = '') => ({
  '@context': 'https://schema.org',
  '@type': 'HowTo',
  ...(siteUrl ? { '@id': `${absoluteUrl(siteUrl, BLOG_PATH)}#howto` } : {}),
  name: BLOG_TITLE,
  description: BLOG_DESCRIPTION,
  inLanguage: SITE.locale,
  totalTime: 'PT5M',
  tool: [{ '@type': 'HowToTool', name: 'A web browser' }],
  step: BLOG_STEPS.map((step, index) => ({ '@type': 'HowToStep', position: index + 1, name: step.name, text: step.text })),
});
export const blogBreadcrumbJsonLd = (siteUrl) => {
  if (!siteUrl) return null;
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: absoluteUrl(siteUrl, '/') },
      { '@type': 'ListItem', position: 2, name: BLOG_TITLE, item: absoluteUrl(siteUrl, BLOG_PATH) },
    ],
  };
};
