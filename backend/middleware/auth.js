import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';

// Secrets are read at call time rather than at module evaluation. That keeps the
// values correct regardless of when dotenv ran, and lets tests exercise the
// environment without reloading this module.
const DEFAULT_ACCESS_SECRET = 'ledger_jwt_access_secret_key_default_3821';
const DEFAULT_REFRESH_SECRET = 'ledger_jwt_refresh_secret_key_default_9482';

export const getAccessTokenSecret = () =>
  process.env.JWT_ACCESS_SECRET || DEFAULT_ACCESS_SECRET;

export const getRefreshTokenSecret = () =>
  process.env.JWT_REFRESH_SECRET || DEFAULT_REFRESH_SECRET;

export const ACCESS_TOKEN_EXPIRY = '15m';
export const REFRESH_TOKEN_EXPIRY = '7d';

/**
 * Generates an access token (15 minutes).
 */
export const generateAccessToken = (user) => {
  return jwt.sign(
    {
      id: user._id.toString(),
      email: user.email,
    },
    getAccessTokenSecret(),
    { expiresIn: ACCESS_TOKEN_EXPIRY }
  );
};

/**
 * Generates a refresh token (7 days).
 */
export const generateRefreshToken = (user) => {
  return jwt.sign(
    {
      id: user._id.toString(),
    },
    getRefreshTokenSecret(),
    { expiresIn: REFRESH_TOKEN_EXPIRY }
  );
};

/**
 * Middleware: Authenticate request using JWT Access Token.
 */
export const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        error: 'Missing or invalid authorization header',
        code: 'UNAUTHORIZED',
      });
    }

    const token = authHeader.split(' ')[1];
    if (!token) {
      return res.status(401).json({
        error: 'Authorization token not provided',
        code: 'UNAUTHORIZED',
      });
    }

    let decoded;
    try {
      decoded = jwt.verify(token, getAccessTokenSecret());
    } catch (jwtErr) {
      if (jwtErr.name === 'TokenExpiredError') {
        return res.status(401).json({
          error: 'Access token expired',
          code: 'TOKEN_EXPIRED',
        });
      }
      return res.status(401).json({
        error: 'Invalid access token',
        code: 'INVALID_TOKEN',
      });
    }

    // Load user from database to ensure fresh state and existence
    const user = await User.findById(decoded.id);
    if (!user) {
      return res.status(401).json({
        error: 'User account not found',
        code: 'USER_NOT_FOUND',
      });
    }

    // A password reset signs out every device: tokens issued before the change are dead.
    if (
      user.passwordChangedAt &&
      decoded.iat &&
      decoded.iat * 1000 < user.passwordChangedAt.getTime()
    ) {
      return res.status(401).json({
        error: 'Your password changed. Please sign in again.',
        code: 'TOKEN_REVOKED',
      });
    }

    if (user.isSuspended) {
      return res.status(403).json({
        error: 'This account is suspended. Please contact an administrator.',
        code: 'ACCOUNT_SUSPENDED',
      });
    }

    req.user = user;
    next();
  } catch (err) {
    console.error('Authentication middleware error:', err);
    return res.status(500).json({ error: 'Internal server error during authentication' });
  }
};
