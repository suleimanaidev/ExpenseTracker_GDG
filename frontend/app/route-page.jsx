'use client';

import dynamic from 'next/dynamic';
import { Suspense } from 'react';
import PageSkeleton from '../src/components/PageSkeleton';

const loading = () => <PageSkeleton />;
const ROUTES = {
  Admin: dynamic(() => import('../src/screens/Admin'), { loading }),
  Analytics: dynamic(() => import('../src/screens/Analytics'), { loading }),
  Insights: dynamic(() => import('../src/screens/Insights'), { loading }),
  Login: dynamic(() => import('../src/screens/Login'), { loading }),
  Overview: dynamic(() => import('../src/screens/Overview'), { loading }),
  ResetPassword: dynamic(() => import('../src/screens/ResetPassword'), { loading }),
  Settings: dynamic(() => import('../src/screens/Settings'), { loading }),
  Transactions: dynamic(() => import('../src/screens/Transactions'), { loading }),
};

export default function RoutePage({ page }) {
  const Component = ROUTES[page];
  if (!Component) return null;

  if (page === 'Login' || page === 'Transactions' || page === 'ResetPassword') {
    return (
      <Suspense fallback={<PageSkeleton />}>
        <Component />
      </Suspense>
    );
  }

  return <Component />;
}
