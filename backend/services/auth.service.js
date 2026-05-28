const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { supabase } = require('../config/db');
const logger = require('../utils/logger');

const BCRYPT_ROUNDS = 12;
const jwtSecret = process.env.JWT_SECRET;
const jwtRefreshSecret = process.env.JWT_REFRESH_SECRET || jwtSecret;

if (!jwtSecret) {
  logger.error('Missing JWT_SECRET in environment variables');
  throw new Error('Missing JWT_SECRET in environment variables');
}

if (!process.env.JWT_REFRESH_SECRET) {
  logger.warn('JWT_REFRESH_SECRET not set — falling back to JWT_SECRET. Set a separate secret for production.');
}

/**
 * Custom Authentication Error Class.
 */
class AuthError extends Error {
  constructor(message, statusCode = 500, code = 'AUTH_ERROR') {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.name = 'AuthError';
  }
}

/**
 * Helper to generate signed access tokens (15m expiry).
 */
function generateAccessToken(userId) {
  return jwt.sign({ userId, type: 'access' }, jwtSecret, {
    expiresIn: process.env.JWT_ACCESS_EXPIRES || '15m',
    algorithm: 'HS256',
  });
}

/**
 * Helper to generate signed refresh tokens (7d expiry).
 */
function generateRefreshToken(userId) {
  return jwt.sign({ userId, type: 'refresh' }, jwtRefreshSecret, {
    expiresIn: process.env.JWT_REFRESH_EXPIRES || '7d',
    algorithm: 'HS256',
  });
}

/**
 * Helper to calculate session expiry date based on environment settings.
 */
function getRefreshTokenExpiryDate() {
  let days = 7;
  const expiryStr = process.env.JWT_REFRESH_EXPIRES || '7d';
  if (expiryStr.endsWith('d')) {
    days = parseInt(expiryStr.slice(0, -1), 10) || 7;
  }
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000);
}

/**
 * Register a new user and return user object + session tokens.
 */
async function register(email, password) {
  // Validate inputs
  if (!email || !password) {
    throw new AuthError('Email and password are required', 400, 'VALIDATION_ERROR');
  }

  // Basic email formatting validation
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    throw new AuthError('Invalid email format', 400, 'VALIDATION_ERROR');
  }

  if (password.length < 8) {
    throw new AuthError('Password must be at least 8 characters long', 400, 'VALIDATION_ERROR');
  }

  // Hash password
  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

  // Insert user into Supabase users table
  const { data: user, error: insertError } = await supabase
    .from('users')
    .insert({
      email,
      password_hash: passwordHash,
    })
    .select('id, email, created_at')
    .single();

  if (insertError) {
    if (insertError.code === '23505') {
      throw new AuthError('Email already exists', 409, 'EMAIL_EXISTS');
    }
    logger.error({ err: insertError.message }, 'Failed to insert user during registration');
    throw new AuthError('Database error during registration', 500, 'DATABASE_ERROR');
  }

  // Generate tokens
  const accessToken = generateAccessToken(user.id);
  const refreshToken = generateRefreshToken(user.id);
  const expiresAt = getRefreshTokenExpiryDate();

  // Store refresh token in sessions table
  const { error: sessionError } = await supabase
    .from('sessions')
    .insert({
      user_id: user.id,
      refresh_token: refreshToken,
      expires_at: expiresAt.toISOString(),
    });

  if (sessionError) {
    logger.error({ err: sessionError.message }, 'Failed to insert session during registration');
    throw new AuthError('Failed to establish session during registration', 500, 'DATABASE_ERROR');
  }

  return {
    user: {
      id: user.id,
      email: user.email,
      created_at: user.created_at,
    },
    accessToken,
    refreshToken,
  };
}

/**
 * Authenticate a user by credentials and return user object + session tokens.
 */
async function login(email, password) {
  if (!email || !password) {
    throw new AuthError('Email and password are required', 400, 'VALIDATION_ERROR');
  }

  // Fetch user by email
  const { data: user, error } = await supabase
    .from('users')
    .select('id, email, password_hash')
    .eq('email', email)
    .single();

  if (error || !user) {
    throw new AuthError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
  }

  // Compare passwords
  const isPasswordCorrect = await bcrypt.compare(password, user.password_hash);
  if (!isPasswordCorrect) {
    throw new AuthError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
  }

  // Generate tokens
  const accessToken = generateAccessToken(user.id);
  const refreshToken = generateRefreshToken(user.id);
  const expiresAt = getRefreshTokenExpiryDate();

  // Store refresh token in sessions table
  const { error: sessionError } = await supabase
    .from('sessions')
    .insert({
      user_id: user.id,
      refresh_token: refreshToken,
      expires_at: expiresAt.toISOString(),
    });

  if (sessionError) {
    logger.error({ err: sessionError.message }, 'Failed to insert session during login');
    throw new AuthError('Failed to establish session during login', 500, 'DATABASE_ERROR');
  }

  return {
    user: {
      id: user.id,
      email: user.email,
    },
    accessToken,
    refreshToken,
  };
}

/**
 * Refresh expired access tokens via refresh token rotation.
 */
async function refresh(refreshToken) {
  if (!refreshToken) {
    throw new AuthError('Refresh token is required', 400, 'VALIDATION_ERROR');
  }

  // 1. Verify refreshToken JWT signature and type claim
  let decoded;
  try {
    decoded = jwt.verify(refreshToken, jwtRefreshSecret, { algorithms: ['HS256'] });
    if (!decoded || decoded.type !== 'refresh') {
      throw new Error('Malformed refresh token or incorrect type claim');
    }
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      throw new AuthError('Refresh token has expired', 401, 'REFRESH_TOKEN_EXPIRED');
    }
    throw new AuthError('Refresh token is invalid', 401, 'REFRESH_TOKEN_INVALID');
  }

  // 2. Atomically consume (delete) the session in the database to prevent TOCTOU race conditions
  const { data: deletedSessions, error: deleteError } = await supabase
    .from('sessions')
    .delete()
    .eq('refresh_token', refreshToken)
    .select();

  const session = deletedSessions && deletedSessions[0];

  if (deleteError || !session) {
    // Replay attack / compromise detection:
    // If token has valid signature but does not exist in our DB, nuke all active sessions for this user
    if (decoded && decoded.userId) {
      logger.warn({ userId: decoded.userId }, 'Reused/Invalid refresh token detected. Revoking all active sessions for user.');
      await supabase
        .from('sessions')
        .delete()
        .eq('user_id', decoded.userId);
    }
    throw new AuthError('Refresh token is invalid or has already been used', 401, 'REFRESH_TOKEN_INVALID');
  }

  // 3. Verify expiry dates
  if (new Date(session.expires_at) < new Date()) {
    throw new AuthError('Refresh token has expired', 401, 'REFRESH_TOKEN_EXPIRED');
  }

  // 4. Generate new pair
  const newAccessToken = generateAccessToken(session.user_id);
  const newRefreshToken = generateRefreshToken(session.user_id);
  const newExpiresAt = getRefreshTokenExpiryDate();

  // Store new refresh token
  const { error: insertError } = await supabase
    .from('sessions')
    .insert({
      user_id: session.user_id,
      refresh_token: newRefreshToken,
      expires_at: newExpiresAt.toISOString(),
    });

  if (insertError) {
    logger.error({ err: insertError.message }, 'Failed to persist rotated session in database');
    throw new AuthError('Failed to rotate session in database', 500, 'DATABASE_ERROR');
  }

  return {
    accessToken: newAccessToken,
    refreshToken: newRefreshToken,
  };
}

/**
 * Revoke the current refresh token to logout user.
 */
async function logout(userId, refreshToken) {
  if (!refreshToken) {
    throw new AuthError('Refresh token is required to log out', 400, 'VALIDATION_ERROR');
  }

  const { error } = await supabase
    .from('sessions')
    .delete()
    .match({
      user_id: userId,
      refresh_token: refreshToken,
    });

  if (error) {
    logger.error({ err: error.message }, 'Database error during logout');
    throw new AuthError('Database error during logout', 500, 'DATABASE_ERROR');
  }

  return { message: 'Logged out' };
}

module.exports = {
  AuthError,
  register,
  login,
  refresh,
  logout,
};
