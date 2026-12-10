import AppShell from '../../src/components/AppShell';

export const metadata = { robots: { index: false, follow: false } };

export default function DashboardLayout({ children }) {
  return <AppShell>{children}</AppShell>;
}
