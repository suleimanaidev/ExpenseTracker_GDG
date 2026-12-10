'use client';

import './globals.css';

export default function GlobalError({ retry }) {
  return (
    <html lang="en">
      <body>
        <main className="flex-center min-h-screen" role="alert">
          <div className="card app-error-card">
            <div className="page-header-label">Something went wrong</div>
            <h1>Ledger could not display this page.</h1>
            <p>Your data is safe. Try rendering the page again or reload the application.</p>
            <div className="form-actions">
              <button className="btn btn--ghost" type="button" onClick={retry}>
                Try again
              </button>
              <button
                className="btn btn--gold"
                type="button"
                onClick={() => window.location.reload()}
              >
                Reload app
              </button>
            </div>
          </div>
        </main>
      </body>
    </html>
  );
}
