import LandingPage from './landing-page';
import StructuredData from './structured-data';
import { resolveSiteUrl } from '../src/seo/content';

const siteUrl = resolveSiteUrl();

export const metadata = {
  ...(siteUrl ? { alternates: { canonical: '/' } } : {}),
};

export default function HomePage() {
  return (
    <>
      <StructuredData />
      <LandingPage />
    </>
  );
}
