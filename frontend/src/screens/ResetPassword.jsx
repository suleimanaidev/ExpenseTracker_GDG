import { useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import api from '../lib/api';
import { useSeo } from '../seo/useSeo';
import '../styles/auth.css';

/**
 * Landing page for the one-time link in a password-reset email. The token lives in
 * the URL, so it is read once here and sent to the server with the new password.
 */
export default function ResetPasswordPage() {
  useSeo({ title: 'Reset password | Ledger', noindex: true });

  const params = useSearchParams();
  const token = params.get('token') || '';
  const router = useRouter();

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setError('');

    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await api.post('/api/auth/reset-password', { token, password });
      setDone(true);
    } catch (err) {
      setError(err.message || 'This reset link is invalid or has expired.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-shell">
      <aside className="auth-aside" aria-label="About Ledger">
        <div className="auth-aside-inner">
          <Link className="auth-brand" href="/" aria-label="Ledger home">
            <span className="auth-mark">L</span>
            <span>LEDGER</span>
          </Link>
          <div className="auth-pitch">
            <h2>One new password, and you are back in.</h2>
            <p>Reset links expire after 30 minutes and can only be used once.</p>
          </div>
          <p className="auth-aside-note">
            Choosing a new password signs out every device that was already signed in.
          </p>
        </div>
      </aside>

      <main className="auth-main">
        <div className="auth-card">
          <Link href="/login" className="auth-back">
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <line x1="19" y1="12" x2="5" y2="12" />
              <polyline points="12 19 5 12 12 5" />
            </svg>
            Back to sign in
          </Link>

          {!token ? (
            <>
              <div className="auth-heading">
                <h1>Link is incomplete</h1>
                <p>This address has no reset token. Open the link from your email again.</p>
              </div>
              <Link href="/login" className="btn btn--primary w-full auth-submit">
                Go to sign in
              </Link>
            </>
          ) : done ? (
            <>
              <div className="auth-heading">
                <h1>Password updated</h1>
                <p>You can sign in with your new password now.</p>
              </div>
              <button
                type="button"
                className="btn btn--primary w-full auth-submit"
                onClick={() => router.push('/login')}
              >
                Go to sign in
              </button>
            </>
          ) : (
            <form onSubmit={submit} className="auth-form" noValidate>
              <div className="auth-heading">
                <h1>Choose a new password</h1>
                <p>At least 8 characters. Use something you do not use elsewhere.</p>
              </div>

              {error && (
                <div className="alert alert--error" role="alert">
                  {error}
                </div>
              )}

              <div className="form-group">
                <label className="form-label" htmlFor="new-password">
                  New password
                </label>
                <div className="password-input-container">
                  <input
                    id="new-password"
                    type={show ? 'text' : 'password'}
                    className="form-input"
                    placeholder="At least 8 characters"
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    className="password-toggle-btn"
                    onClick={() => setShow((value) => !value)}
                    aria-label={show ? 'Hide password' : 'Show password'}
                  >
                    {show ? 'Hide' : 'Show'}
                  </button>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="confirm-password">
                  Confirm password
                </label>
                <input
                  id="confirm-password"
                  type={show ? 'text' : 'password'}
                  className="form-input"
                  placeholder="Re-enter the new password"
                  autoComplete="new-password"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  required
                />
              </div>

              <button
                type="submit"
                className="btn btn--primary w-full auth-submit"
                disabled={submitting}
              >
                {submitting ? 'Saving...' : 'Set new password'}
              </button>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}
