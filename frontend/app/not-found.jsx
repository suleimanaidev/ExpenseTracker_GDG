import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="flex-center min-h-screen">
      <div className="card app-error-card" role="status">
        <div className="page-header-label">Page not found</div>
        <h1>This page is not part of Ledger.</h1>
        <p>Check the address, or return to the Ledger home page.</p>
        <Link className="btn btn--green" href="/">
          Go to home
        </Link>
      </div>
    </main>
  );
}
