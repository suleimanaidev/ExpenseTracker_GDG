'use client';

import ErrorBoundary from '../src/components/ErrorBoundary';
import { AuthProvider } from '../src/lib/AuthContext';
import { DataProvider } from '../src/lib/DataContext';
import { ToastProvider } from '../src/lib/ToastContext';

export default function Providers({ children }) {
  return (
    <ErrorBoundary>
      <ToastProvider>
        <AuthProvider>
          <DataProvider>{children}</DataProvider>
        </AuthProvider>
      </ToastProvider>
    </ErrorBoundary>
  );
}
