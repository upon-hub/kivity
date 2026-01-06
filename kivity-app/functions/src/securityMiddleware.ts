/**
 * Security Middleware for Cloud Functions
 * Provides rate limiting and security checks
 */

import * as functions from 'firebase-functions';
import * as admin from 'firebase-admin';

interface RateLimitEntry {
  count: number;
  resetTime: number;
  blocked: boolean;
  blockUntil?: number;
}

// In-memory rate limit store (for production, use Redis or Firestore)
const rateLimitStore = new Map<string, RateLimitEntry>();

const SECURITY_CONFIG = {
  maxAttempts: 10,
  windowMs: 60 * 1000, // 1 minute
  blockDurationMs: 15 * 60 * 1000, // 15 minutes
  maxRequestsPerMinute: 60,
};

/**
 * Get client IP from request
 */
const getClientIP = (req: functions.https.Request): string => {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string') {
    return forwarded.split(',')[0].trim();
  }
  return req.ip || req.connection?.remoteAddress || 'unknown';
};

/**
 * Check rate limit
 */
const checkRateLimit = (identifier: string, action: string): { allowed: boolean; retryAfter?: number } => {
  const now = Date.now();
  const key = `${action}:${identifier}`;
  const entry = rateLimitStore.get(key);

  // Cleanup expired entries
  if (entry && entry.resetTime < now && (!entry.blockUntil || entry.blockUntil < now)) {
    rateLimitStore.delete(key);
    return { allowed: true };
  }

  // Check if blocked
  if (entry?.blocked && entry.blockUntil && entry.blockUntil > now) {
    const retryAfter = Math.ceil((entry.blockUntil - now) / 1000);
    return { allowed: false, retryAfter };
  }

  // Check if within rate limit window
  if (entry && entry.resetTime > now) {
    if (entry.count >= SECURITY_CONFIG.maxAttempts) {
      const blockUntil = now + SECURITY_CONFIG.blockDurationMs;
      rateLimitStore.set(key, {
        ...entry,
        blocked: true,
        blockUntil,
      });
      const retryAfter = Math.ceil(SECURITY_CONFIG.blockDurationMs / 1000);
      return { allowed: false, retryAfter };
    }

    if (entry.count >= SECURITY_CONFIG.maxRequestsPerMinute) {
      const retryAfter = Math.ceil((entry.resetTime - now) / 1000);
      return { allowed: false, retryAfter };
    }
  }

  return { allowed: true };
};

/**
 * Record request
 */
const recordRequest = (identifier: string, action: string, success: boolean): void => {
  const now = Date.now();
  const key = `${action}:${identifier}`;
  const entry = rateLimitStore.get(key);

  if (success) {
    // Reset on success
    rateLimitStore.delete(key);
  } else {
    // Increment on failure
    if (entry && entry.resetTime > now) {
      rateLimitStore.set(key, {
        ...entry,
        count: entry.count + 1,
      });
    } else {
      rateLimitStore.set(key, {
        count: 1,
        resetTime: now + SECURITY_CONFIG.windowMs,
        blocked: false,
      });
    }
  }
};

/**
 * Security middleware wrapper for Cloud Functions
 */
export const withSecurity = (
  handler: (data: any, context: functions.https.CallableContext) => Promise<any>,
  action: string = 'api'
) => {
  return functions.https.onCall(async (data, context) => {
    // Verify authentication
    if (!context.auth) {
      throw new functions.https.HttpsError('unauthenticated', 'User must be authenticated');
    }

    // Get client IP
    const clientIP = context.rawRequest ? getClientIP(context.rawRequest) : 'unknown';

    // Check rate limit
    const rateLimit = checkRateLimit(clientIP, action);
    if (!rateLimit.allowed) {
      throw new functions.https.HttpsError(
        'resource-exhausted',
        `Rate limit exceeded. Please try again in ${Math.ceil((rateLimit.retryAfter || 60) / 60)} minutes.`
      );
    }

    try {
      // Execute handler
      const result = await handler(data, context);
      
      // Record successful request
      recordRequest(clientIP, action, true);
      
      return result;
    } catch (error: any) {
      // Record failed request
      recordRequest(clientIP, action, false);
      
      throw error;
    }
  });
};

/**
 * Validate request size
 */
export const validateRequestSize = (data: any, maxSize: number = 100000): void => {
  const size = JSON.stringify(data).length;
  if (size > maxSize) {
    throw new functions.https.HttpsError(
      'invalid-argument',
      `Request too large. Maximum size: ${maxSize} bytes.`
    );
  }
};

/**
 * Sanitize input
 */
export const sanitizeInput = (input: string): string => {
  return input
    .trim()
    .replace(/[<>]/g, '')
    .substring(0, 1000);
};
