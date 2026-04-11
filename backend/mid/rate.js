import { auditSecurity } from "./audit.js";

const WINDOW_MS = Number(process.env.RATE_LIMIT_WINDOW_MS || 60_000);
const MAX_REQUESTS = Number(process.env.RATE_LIMIT_MAX_REQUESTS || 120);
const MAX_REQUESTS_UNAUTH = Number(process.env.RATE_LIMIT_UNAUTH_MAX_REQUESTS || 60);

const buckets = new Map();
let lastSweepAt = 0;

function getClientIp(req) {
  const forwardedFor = req.headers["x-forwarded-for"];

  if (typeof forwardedFor === "string" && forwardedFor.trim()) {
    return forwardedFor.split(",")[0].trim();
  }

  return req.socket?.remoteAddress || "unknown";
}

function getRateKey(req) {
  const userId = req.auth?.userId;

  if (userId) {
    return `user:${String(userId)}`;
  }

  return `ip:${getClientIp(req)}`;
}

function sweepExpired(now) {
  if (now - lastSweepAt < WINDOW_MS) {
    return;
  }

  for (const [key, bucket] of buckets.entries()) {
    if (now - bucket.windowStart >= WINDOW_MS) {
      buckets.delete(key);
    }
  }

  lastSweepAt = now;
}

export default function rateLimiter(req, res, next) {
  const now = Date.now();
  const key = getRateKey(req);
  const isUserBucket = key.startsWith("user:");
  const limit = isUserBucket ? MAX_REQUESTS : MAX_REQUESTS_UNAUTH;

  sweepExpired(now);

  let bucket = buckets.get(key);

  if (!bucket || now - bucket.windowStart >= WINDOW_MS) {
    bucket = {
      windowStart: now,
      count: 0,
    };
  }

  bucket.count += 1;
  buckets.set(key, bucket);

  const remaining = Math.max(0, limit - bucket.count);
  const resetAt = bucket.windowStart + WINDOW_MS;

  res.setHeader("X-RateLimit-Limit", String(limit));
  res.setHeader("X-RateLimit-Remaining", String(remaining));
  res.setHeader("X-RateLimit-Reset", String(Math.ceil(resetAt / 1000)));

  if (bucket.count > limit) {
    auditSecurity(req, "rate_limit_exceeded", {
      keyType: isUserBucket ? "user" : "ip",
      limit,
      windowMs: WINDOW_MS,
    });

    return res.status(429).json({
      error: "Too many requests. Please try again later.",
      retry_after_ms: Math.max(0, resetAt - now),
    });
  }

  return next();
}

