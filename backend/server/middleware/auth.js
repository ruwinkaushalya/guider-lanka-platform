const { auth, isFirebaseAdminInitialized, db } = require('../firebaseAdmin');
const crypto = require('crypto');

// Dev mode API key from environment
const DEV_API_KEY = process.env.DEV_API_KEY || 'guider-lanka-dev-key';

/**
 * Generate a simple dev token for demo mode.
 * This mimics a JWT but is a simple signed token.
 * NOTE: This is NOT secure - use Firebase Auth for production.
 */
function generateDevToken(user) {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const payload = Buffer.from(JSON.stringify({
    uid: user.id,
    email: user.email,
    role: user.role,
    name: user.name,
    status: user.status,
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + 86400, // 24 hours
  })).toString('base64url');
  const signature = crypto.createHmac('sha256', DEV_API_KEY).update(`${header}.${payload}`).digest('base64url');
  return `${header}.${payload}.${signature}`;
}

/**
 * Verify a dev token.
 */
function verifyDevToken(token) {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;

    const expectedSig = crypto.createHmac('sha256', DEV_API_KEY).update(`${parts[0]}.${parts[1]}`).digest('base64url');
    if (parts[2] !== expectedSig) return null;

    const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString());
    if (payload.exp && payload.exp < Math.floor(Date.now() / 1000)) return null;

    return payload;
  } catch {
    return null;
  }
}

/**
 * Verify Firebase ID token from the Authorization header.
 * Falls back to dev token verification if Firebase Admin is not configured.
 * Attaches `req.user` with the decoded token payload if valid.
 */
async function verifyFirebaseToken(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.split('Bearer ')[1] : null;

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Unauthorized. No token provided.',
      code: 'NO_TOKEN',
    });
  }

  // Try dev token first (works when Firebase Admin is not configured)
  const devUser = verifyDevToken(token);
  if (devUser) {
    req.user = devUser;
    req.isDevMode = true;
    return next();
  }

  // Try Firebase token
  if (isFirebaseAdminInitialized && auth) {
    try {
      const decodedToken = await auth.verifyIdToken(token);
      req.user = decodedToken;
      req.isDevMode = false;
      return next();
    } catch (error) {
      console.error('[Auth Middleware] Firebase token verification failed:', error.message);
      return res.status(401).json({
        success: false,
        message: 'Invalid or expired token.',
        code: 'INVALID_TOKEN',
      });
    }
  }

  return res.status(401).json({
    success: false,
    message: 'Invalid token. Please login again.',
    code: 'INVALID_TOKEN',
  });
}

/**
 * Optional token verification.
 * Attaches `req.user` if a valid token is present, otherwise continues.
 */
async function optionalAuth(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.split('Bearer ')[1] : null;

  if (!token) return next();

  // Try dev token
  const devUser = verifyDevToken(token);
  if (devUser) {
    req.user = devUser;
    req.isDevMode = true;
    return next();
  }

  // Try Firebase token
  if (isFirebaseAdminInitialized && auth) {
    try {
      const decodedToken = await auth.verifyIdToken(token);
      req.user = decodedToken;
      req.isDevMode = false;
    } catch {
      // Silently ignore invalid optional tokens
    }
  }
  next();
}

/**
 * Require admin role.
 * Must be used AFTER verifyFirebaseToken so req.user is set.
 */
function requireAdmin(req, res, next) {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required.',
      code: 'NO_AUTH',
    });
  }

  const role = req.user.role || (req.user.admin ? 'admin' : null);

  if (role !== 'admin') {
    return res.status(403).json({
      success: false,
      message: 'Access denied. Admin privileges required.',
      code: 'FORBIDDEN',
    });
  }

  next();
}

module.exports = { verifyFirebaseToken, optionalAuth, requireAdmin, generateDevToken, verifyDevToken };
