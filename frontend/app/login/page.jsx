import RoutePage from '../route-page';

export const metadata = {
  title: 'Sign in | Ledger',
  description: 'Sign in to your Ledger account or create one.',
  robots: { index: false, follow: false },
};

export default function LoginRoute() {
  return <RoutePage page="Login" />;
}
