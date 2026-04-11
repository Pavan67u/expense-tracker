import { createClerkClient } from '@clerk/clerk-sdk-node';
import { auditSecurity } from './audit.js';

const clerk = createClerkClient({ secretKey: process.env.CLERK_SECRET_KEY });

/**
 * Authenticate request via Clerk session token or Bearer token
 * Extracts validated user_id and injects into req.auth
 */
export default async function authMiddleware(req, res, next) {
  try {
    // Extract token from:
    // 1. Authorization: Bearer <token>
    // 2. Cookie: __session (Clerk default)
    let token = null;
    
    const authHeader = req.headers.authorization;
    if (authHeader?.startsWith('Bearer ')) {
      token = authHeader.slice(7);
    } else if (req.cookies?.__session) {
      token = req.cookies.__session;
    }

    // If no token found, return 401
    if (!token) {
      auditSecurity(req, 'auth_missing_token');
      return res.status(401).json({ error: 'Unauthorized: No token provided' });
    }

    // Verify token with Clerk
    const session = await clerk.verifyToken(token);
    const clerkUserId = session.sub;

    if (!clerkUserId) {
      auditSecurity(req, 'auth_invalid_token_subject');
      return res.status(401).json({ error: 'Unauthorized: Invalid token' });
    }

    // Attach authenticated user info to request
    req.auth = {
      clerkUserId,
      userId: clerkUserId, // Will be mapped to internal user_id below
    };

    next();
  } catch (err) {
    auditSecurity(req, 'auth_token_verification_failed', { reason: err.message });
    console.error('Auth middleware error:', err.message);
    res.status(401).json({ error: 'Unauthorized: Token verification failed' });
  }
}

/**
 * Optional: Map Clerk ID to internal database user_id
 * Call after auth middleware if using internal user IDs
 */
export async function mapUserIdMiddleware(req, res, next) {
  try {
    if (!req.auth?.clerkUserId) {
      return next(); // No auth, skip
    }

    // Try to find local user_id for this Clerk ID
    const { default: pool } = await import('../db.js');
    const result = await pool.query(
      'SELECT id FROM users WHERE clerk_id = $1 LIMIT 1',
      [req.auth.clerkUserId]
    );

    if (result.rowCount > 0) {
      req.auth.userId = String(result.rows[0].id);
    }

    next();
  } catch (err) {
    auditSecurity(req, 'auth_user_mapping_failed', { reason: err.message });
    console.error('User ID mapping error:', err.message);
    next(); // Continue anyway
  }
}
