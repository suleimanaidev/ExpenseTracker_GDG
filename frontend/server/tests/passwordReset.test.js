import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import app from '../server.js';
import { setSupabaseClient } from '../config/db.js';
import { createMockSupabase } from './helpers/mockSupabase.js';
import { User } from '../models/User.js';
import { generateAccessToken } from '../middleware/auth.js';

let warnSpy;

beforeAll(() => {
  setSupabaseClient(createMockSupabase());
});

afterAll(() => {
  setSupabaseClient(null);
});

beforeEach(async () => {
  await User.deleteMany({});
  delete process.env.SMTP_HOST;
  warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
});

const makeUser = async (email) =>
  User.create({ email, passwordHash: await User.hashPassword('Password123!') });

/** The reset link is printed to the log when SMTP is not configured; read the token from there. */
const tokenFromLog = () => {
  const line = warnSpy.mock.calls
    .map((call) => String(call[0]))
    .find((text) => text.includes('reset-password'));
  if (!line) throw new Error('no reset link was logged');
  return new URL(line.match(/https?:\/\/\S+/)[0]).searchParams.get('token');
};

const forgot = (email) => request(app).post('/api/auth/forgot-password').send({ email });

describe('forgot password', () => {
  it('answers the same way for an unknown email and a real one', async () => {
    await makeUser('known@ledger.app');

    const known = await forgot('known@ledger.app');
    const unknown = await forgot('nobody@ledger.app');

    expect(known.status).toBe(200);
    expect(unknown.status).toBe(200);
    expect(unknown.body).toEqual(known.body);
  });

  it('stores only a hash of the token, valid for a limited time', async () => {
    const user = await makeUser('hash@ledger.app');
    await forgot('hash@ledger.app');

    const token = tokenFromLog();
    const stored = await User.findById(user._id).select(
      '+passwordResetTokenHash +passwordResetExpiresAt'
    );
    expect(stored.passwordResetTokenHash).toMatch(/^[a-f0-9]{64}$/);
    expect(stored.passwordResetTokenHash).not.toBe(token);
    expect(stored.passwordResetExpiresAt.getTime()).toBeGreaterThan(Date.now());
  });

  it('rejects an invalid email address without saying anything about accounts', async () => {
    const res = await forgot('not-an-email');
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/valid email/i);
  });
});

describe('reset password', () => {
  it('changes the password, signs out old sessions and rejects a reused token', async () => {
    const user = await makeUser('reset@ledger.app');
    const oldAccessToken = generateAccessToken(user);
    await forgot('reset@ledger.app');
    const token = tokenFromLog();

    const reset = await request(app)
      .post('/api/auth/reset-password')
      .send({ token, password: 'BrandNewPass123!' });
    expect(reset.status).toBe(200);

    // Old password no longer works, the new one does.
    expect(
      (
        await request(app)
          .post('/api/auth/login')
          .send({ email: 'reset@ledger.app', password: 'Password123!' })
      ).status
    ).toBe(401);
    const login = await request(app)
      .post('/api/auth/login')
      .send({ email: 'reset@ledger.app', password: 'BrandNewPass123!' });
    expect(login.status).toBe(200);

    // A token minted before the reset is refused.
    const stale = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${oldAccessToken}`);
    expect(stale.status).toBe(401);
    expect(stale.body.code).toBe('TOKEN_REVOKED');

    // The link cannot be used twice.
    const again = await request(app)
      .post('/api/auth/reset-password')
      .send({ token, password: 'AnotherPass123!' });
    expect(again.status).toBe(400);
    expect(again.body.code).toBe('INVALID_RESET_TOKEN');
  });

  it('rejects an expired or unknown token and a short password', async () => {
    await makeUser('expired@ledger.app');
    await forgot('expired@ledger.app');
    const token = tokenFromLog();

    await User.updateOne(
      { email: 'expired@ledger.app' },
      { $set: { passwordResetExpiresAt: new Date(Date.now() - 1000) } }
    );

    expect(
      (
        await request(app)
          .post('/api/auth/reset-password')
          .send({ token, password: 'LongEnough123!' })
      ).status
    ).toBe(400);
    expect(
      (
        await request(app)
          .post('/api/auth/reset-password')
          .send({ token: 'x'.repeat(40), password: 'LongEnough123!' })
      ).status
    ).toBe(400);
    expect(
      (
        await request(app)
          .post('/api/auth/reset-password')
          .send({ token: 'x'.repeat(40), password: 'short' })
      ).status
    ).toBe(400);
  });

  it('clears an account lockout so a locked-out user can get back in', async () => {
    const user = await makeUser('locked@ledger.app');
    await User.updateOne(
      { _id: user._id },
      { $set: { lockUntil: new Date(Date.now() + 600000), failedLoginCount: 5 } }
    );

    await forgot('locked@ledger.app');
    const token = tokenFromLog();
    expect(
      (
        await request(app)
          .post('/api/auth/reset-password')
          .send({ token, password: 'FreshStart123!' })
      ).status
    ).toBe(200);

    const fresh = await User.findById(user._id);
    expect(fresh.lockUntil).toBeNull();
    expect(fresh.failedLoginCount).toBe(0);
    expect(
      (
        await request(app)
          .post('/api/auth/login')
          .send({ email: 'locked@ledger.app', password: 'FreshStart123!' })
      ).status
    ).toBe(200);
  });
});
