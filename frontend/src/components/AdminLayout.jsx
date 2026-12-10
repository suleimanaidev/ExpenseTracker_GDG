'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { useAuth } from '../lib/AuthContext';
import { useSeo } from '../seo/useSeo';

const items = [
  ['Overview', '/admin'],
  ['Users', '/admin/users'],
  ['Expenses', '/admin/expenses'],
  ['Bills', '/admin/bills'],
  ['Categories', '/admin/categories'],
  ['AI Usage', '/admin/ai-usage'],
  ['Audit log', '/admin/audit-log'],
  ['System', '/admin/system'],
  ['Settings', '/admin/settings'],
];

export default function AdminLayout({ children }) {
  const { user, loading } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  useSeo({ title: 'Admin | Ledger', noindex: true });

  useEffect(() => {
    if (!loading && !user) router.replace('/login');
    else if (!loading && user && !(user.isAdmin || user.is_admin)) router.replace('/overview');
  }, [loading, user, router]);

  if (loading || !user || !(user.isAdmin || user.is_admin)) {
    return (
      <div
        className="flex-center min-h-screen"
        role="status"
        aria-label="Checking administrator access"
      >
        <div className="loading-spinner" />
      </div>
    );
  }

  return (
    <div className="app-layout admin-layout">
      <aside className="sidebar admin-sidebar">
        <div className="sidebar-header">
          <div className="sidebar-brand">
            <div>
              <div className="sidebar-brand-label">LEDGER</div>
              <div className="sidebar-brand-sub">Admin Console</div>
            </div>
          </div>
        </div>
        <nav className="sidebar-nav" aria-label="Admin navigation">
          {items.map(([label, href]) => {
            const isActive = href === '/admin' ? pathname === href : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                className={`sidebar-link ${isActive ? 'sidebar-link--active' : ''}`}
              >
                <span className="sidebar-link-label">{label}</span>
              </Link>
            );
          })}
        </nav>
        <Link href="/overview" className="sidebar-link">
          Back to Ledger
        </Link>
      </aside>
      <main className="main-content" id="main-content">
        {children}
      </main>
    </div>
  );
}
