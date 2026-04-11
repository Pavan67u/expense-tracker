function getClientIp(req) {
  const forwardedFor = req.headers["x-forwarded-for"];

  if (typeof forwardedFor === "string" && forwardedFor.trim()) {
    return forwardedFor.split(",")[0].trim();
  }

  return req.socket?.remoteAddress || "unknown";
}

export function auditSecurity(req, event, extra = {}) {
  const payload = {
    event,
    at: new Date().toISOString(),
    method: req.method,
    path: req.originalUrl || req.url,
    ip: getClientIp(req),
    userAgent: req.headers["user-agent"] || "unknown",
    ...extra,
  };

  console.warn(`[SECURITY_AUDIT] ${JSON.stringify(payload)}`);
}
