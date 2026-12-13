const { rateLimit, ipKeyGenerator } = require('express-rate-limit');

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const WINDOW_15_MIN = 15 * MINUTE;

function buildHandler(message, windowMs) {
  return (req, res) => {
    const resetTime = req.rateLimit && req.rateLimit.resetTime;
    const retryAfter = resetTime
      ? Math.max(1, Math.ceil((new Date(resetTime).getTime() - Date.now()) / 1000))
      : Math.ceil(windowMs / 1000);
    res.setHeader('Retry-After', String(retryAfter));
    res.status(429).json({ message });
  };
}

function baseOptions(windowMs) {
  return {
    windowMs,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    skip: (req) => req.method === 'OPTIONS'
  };
}

function normalizeEmail(value) {
  return typeof value === 'string' ? value.trim().toLowerCase() : '';
}

// 10 tentatives de connexion échouées / 15 min / couple IP + email.
const loginLimiter = rateLimit({
  ...baseOptions(WINDOW_15_MIN),
  limit: 10,
  skipSuccessfulRequests: true,
  keyGenerator: (req) => `${ipKeyGenerator(req.ip)}:${normalizeEmail(req.body && req.body.email)}`,
  handler: buildHandler('Trop de tentatives de connexion. Réessayez plus tard.', WINDOW_15_MIN)
});

// 10 inscriptions / heure / IP.
const registerLimiter = rateLimit({
  ...baseOptions(HOUR),
  limit: 10,
  handler: buildHandler("Trop d'inscriptions. Réessayez plus tard.", HOUR)
});

// 30 recherches / minute / utilisateur connecté.
const searchLimiter = rateLimit({
  ...baseOptions(MINUTE),
  limit: 30,
  keyGenerator: (req) => String(req.user.id),
  handler: buildHandler('Trop de recherches. Réessayez plus tard.', MINUTE)
});

// 10 demandes de rencontre / heure / utilisateur connecté.
const meetingRequestLimiter = rateLimit({
  ...baseOptions(HOUR),
  limit: 10,
  keyGenerator: (req) => String(req.user.id),
  handler: buildHandler('Trop de demandes envoyées. Réessayez plus tard.', HOUR)
});

// Limite générale de sécurité : 300 requêtes / 15 min / IP.
const apiLimiter = rateLimit({
  ...baseOptions(WINDOW_15_MIN),
  limit: 300,
  handler: buildHandler('Trop de requêtes. Réessayez plus tard.', WINDOW_15_MIN)
});

module.exports = {
  apiLimiter,
  loginLimiter,
  registerLimiter,
  searchLimiter,
  meetingRequestLimiter
};
