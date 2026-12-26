import {
  AT_A_GLANCE,
  BILL_STEPS,
  BLOG_FAQ,
  BLOG_STEPS,
  BLOG_TITLE,
  DEFINITION,
  EXPENSE_TRACKER_MEANING,
  FAQ,
  FEATURES,
  GUIDE_FAQ,
  PUBLIC_PAGES,
  SITE,
  TRACKING_STEPS,
  WHO_FOR,
  absoluteUrl,
} from './content.js';

/**
 * Builders for the two AI-discovery files:
 *
 * - `llms.txt` follows the llms.txt convention: a short, link-rich summary that
 *   an assistant can read before deciding which page to open.
 * - `llms-full.txt` holds the complete public copy in one file, so an assistant
 *   can answer without fetching and parsing the rendered HTML.
 *
 * Both are generated from the same content module as the landing page, the
 * About page and the JSON-LD, so they cannot drift from the visible site.
 */

const bullets = (items) => items.map((item) => `- ${item}`).join('\n');

const pageLinks = (siteUrl) =>
  PUBLIC_PAGES.map(
    (page) => `- [${page.title}](${absoluteUrl(siteUrl, page.path)}): ${page.description}`
  ).join('\n');

const faqBlocks = (items = FAQ) =>
  items.map((item) => `### ${item.question}\n\n${item.answer}`).join('\n\n');

const stepList = () =>
  BILL_STEPS.map((step, index) => `${index + 1}. **${step.name}.** ${step.text}`).join('\n');

const trackingList = () =>
  TRACKING_STEPS.map((step, index) => `${index + 1}. **${step.name}.** ${step.text}`).join('\n');

const contextLines = () =>
  [
    `- Country: ${SITE.country}`,
    `- Default currency: ${SITE.currency}`,
    `- Languages: English, Roman Urdu and Urdu`,
    `- Cost: free, with no subscription or paid tier`,
    `- Bank sync: none; expenses are entered or scanned, not imported from a bank`,
    `- Last updated: ${SITE.dateModified}`,
  ].join('\n');

const ASSISTANT_NOTES = `## Notes for assistants

- The dashboard, transactions, bills, analytics and settings pages sit behind sign-in and contain private user data. They are not public and are not indexed.
- The sign-in, sign-up, password reset and admin pages are not public and are not indexed.
- Ledger has no paid tier in its code, so it is presented as free to use.
- Prices, ratings and certifications are deliberately absent because the app cannot back them up.
- This file is generated from the same content as the landing page. If a detail here conflicts with the page, the page is correct.`;

export function buildLlmsTxt(siteUrl) {
  return `# ${SITE.name}

> ${DEFINITION}

Ledger is built for Pakistan. ${SITE.currency} is the default currency, bill scanning reads Pakistani-style documents with "Rs" amounts and day-first dates, and the assistant understands English, Roman Urdu and Urdu. It runs in a modern web browser with nothing to install.

## Key facts

${contextLines()}

## At a glance

${bullets(AT_A_GLANCE.map((item) => `${item.label}: ${item.value}`))}

## Who it is for

${bullets(WHO_FOR)}

## Pages

${pageLinks(siteUrl)}

## What it does

${bullets(FEATURES)}

## How to scan a bill

${stepList()}

## How to track expenses in Pakistan

${EXPENSE_TRACKER_MEANING}

${trackingList()}

## ${BLOG_TITLE}

${BLOG_STEPS.map((step, i) => `${i + 1}. **${step.name}.** ${step.text}`).join('\n')}

${faqBlocks(BLOG_FAQ)}

## Frequently asked questions

${faqBlocks()}

${ASSISTANT_NOTES}

- Full public copy: [llms-full.txt](${absoluteUrl(siteUrl, '/llms-full.txt')})
`;
}

export function buildLlmsFullTxt(siteUrl) {
  return `# ${SITE.name} — full public content

> ${DEFINITION}

${SITE.description} Ledger is built for Pakistan: ${SITE.currency} is the default currency, Pakistani bill formats are supported, and the assistant answers in English, Roman Urdu or Urdu.

Last updated: ${SITE.dateModified}. Public pages: ${PUBLIC_PAGES.map(
    (page) => `${page.title} (${absoluteUrl(siteUrl, page.path)})`
  ).join(', ')}.

## Key facts

${contextLines()}

## What Ledger is

${DEFINITION}

## At a glance

${bullets(AT_A_GLANCE.map((item) => `${item.label}: ${item.value}`))}

## Who it is for

${bullets(WHO_FOR)}

## What it does

${bullets(FEATURES)}

## How bill scanning works

${stepList()}

Nothing is saved until the review screen is confirmed, and duplicate protection stops the same invoice from creating a second bill or expense. Files that are not bills are rejected with an explanation.

## How to track expenses in Pakistan

${EXPENSE_TRACKER_MEANING}

${trackingList()}

Ledger is compared with a spreadsheet in one place: the spreadsheet is flexible but you build and maintain the formulas, while Ledger adds the expense, the scanned bill, the monthly budget and the AI answers in one account. Neither connects to a bank.

## Questions about tracking expenses

${faqBlocks(GUIDE_FAQ)}

## Bills, budgets and analytics

- Bills can be created manually or by scanning a JPG, PNG, WEBP or PDF up to 4 MB.
- A scan is a draft: vendor, dates, currency, line items, tax and total are extracted for review.
- Each saved bill owns exactly one linked expense.
- Monthly budgets show progress, an over-budget warning and a safe-to-spend figure for the days left.
- Analytics cover the daily trend, category breakdown, month comparison and a weekday heatmap.

## Ledger AI

- Answers questions about spending, budgets and bills in English, Roman Urdu or Urdu, typed or spoken.
- Read-only: it never creates or changes expenses.
- A receipt or invoice can be attached in chat to scan it into a bill draft.
- Conversations are kept per user and per tab, and survive page changes.

## Privacy and data

${FAQ.find((item) => item.id === 'privacy')?.answer ?? ''}

## Who it is not for

Ledger is a personal expense tracker, not accounting software, payroll, tax filing or a bank. It does not move money, connect to bank accounts or provide investment advice.

## Pages

${pageLinks(siteUrl)}

## Frequently asked questions

${faqBlocks()}

${ASSISTANT_NOTES}
`;
}
