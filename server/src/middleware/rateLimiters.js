import rateLimit from 'express-rate-limit';

const json = (message) => ({ error: message });

function build({ windowMs, limit, message, skipSuccessfulRequests = false }) {
  return rateLimit({
    windowMs,
    limit,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    skipSuccessfulRequests,
    message: json(message),
  });
}

/** Brute-force protection: 10 failed attempts per 15 minutes per IP. */
export const loginLimiter = build({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  message: 'Too many sign-in attempts. Please wait 15 minutes and try again.',
  skipSuccessfulRequests: true,
});

/** Registration is cheap to spam, so keep it tight but usable for a society. */
export const registerLimiter = build({
  windowMs: 60 * 60 * 1000,
  limit: 20,
  message: 'Too many registration attempts from this network. Please try again later.',
});

/** Directory search is the hot path; generous but bounded. */
export const searchLimiter = build({
  windowMs: 60 * 1000,
  limit: 120,
  message: 'Too many searches. Please slow down for a moment.',
});

export const writeLimiter = build({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  message: 'Too many changes in a short time. Please try again shortly.',
});

export const reportLimiter = build({
  windowMs: 60 * 60 * 1000,
  limit: 20,
  message: 'Too many reports submitted. Please try again later.',
});
