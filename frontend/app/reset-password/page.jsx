import RoutePage from '../route-page';

export const metadata = {
  title: 'Reset password | Ledger',
  robots: { index: false, follow: false },
};

export default function ResetPasswordRoute() {
  return <RoutePage page="ResetPassword" />;
}
