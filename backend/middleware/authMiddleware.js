const jwt = require('jsonwebtoken');
const { isTokenRevoked } = require('../config/tokenStore');

const JWT_SECRET = process.env.JWT_SECRET || 'dev_secret';

function extractBearerToken(req) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  return token || null;
}

function authMiddleware(req, res, next) {
  const token = extractBearerToken(req);

  if (!token) {
    return res.status(401).json({ message: 'Token manquant.' });
  }

  let decoded;
  try {
    decoded = jwt.verify(token, JWT_SECRET);
  } catch (error) {
    if (error && error.name === 'TokenExpiredError') {
      return res.status(401).json({ message: 'Session expirée. Veuillez vous reconnecter.' });
    }
    return res.status(401).json({ message: 'Token invalide.' });
  }

  // Un token révoqué (déconnexion) ne doit plus jamais être accepté, même
  // s'il n'a pas encore expiré.
  if (isTokenRevoked(decoded.jti)) {
    return res.status(401).json({ message: 'Session terminée. Veuillez vous reconnecter.' });
  }

  req.user = decoded;
  req.auth = decoded;
  req.token = token;
  return next();
}

module.exports = authMiddleware;
module.exports.extractBearerToken = extractBearerToken;
