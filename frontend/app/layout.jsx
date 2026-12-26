import { SITE, resolveSiteUrl } from '../src/seo/content';
import './globals.css';
import Providers from './providers';

const siteUrl = resolveSiteUrl();

export const metadata = {
  ...(siteUrl ? { metadataBase: new URL(siteUrl) } : {}),
  title: SITE.title,
  description: SITE.description,
  keywords: SITE.keywords,
  applicationName: SITE.name,
  authors: [{ name: SITE.name }],
  creator: SITE.name,
  publisher: SITE.name,
  category: 'Finance',
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  openGraph: {
    type: 'website',
    siteName: SITE.name,
    locale: SITE.ogLocale,
    title: SITE.title,
    description: SITE.description,
    ...(siteUrl
      ? {
          url: '/',
          images: [{ url: SITE.image, width: 1200, height: 630, alt: SITE.imageAlt }],
        }
      : {}),
  },
  twitter: {
    card: 'summary_large_image',
    title: SITE.title,
    description: SITE.description,
    ...(siteUrl ? { images: [SITE.image] } : {}),
  },
  icons: {
    icon: [
      { url: '/icon', sizes: '512x512', type: 'image/png' },
      { url: '/icon.svg', type: 'image/svg+xml' },
    ],
    shortcut: '/icon',
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
  manifest: '/manifest.webmanifest',
};

/**
 * Viewport and theme color belong to the viewport export, not metadata
 * (the `themeColor` metadata field is deprecated since Next.js 14).
 */
export const viewport = {
  themeColor: SITE.themeColor,
  colorScheme: 'dark light',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en-PK" data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,100..900;1,9..144,100..900&family=Inter:wght@100..900&family=Outfit:wght@100..900&display=swap"
          rel="stylesheet"
        />
        {/* Machine-readable site index for answer engines (llms.txt convention). */}
        <link rel="alternate" type="text/plain" href="/llms.txt" title="llms.txt" />
        <link rel="alternate" type="text/plain" href="/llms-full.txt" title="llms-full.txt" />
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try { document.documentElement.setAttribute('data-theme', localStorage.getItem('theme') === 'light' ? 'light' : 'dark'); } catch { document.documentElement.setAttribute('data-theme', 'dark'); }",
          }}
        />
      </head>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
