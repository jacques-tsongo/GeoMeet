require('dotenv').config();

const port = Number(process.env.PORT || 5900);

const isProduction = String(process.env.NODE_ENV || '').toLowerCase() === 'production';

// Le secret JWT est validé UNE SEULE fois, au chargement de ce module, dans
// tous les environnements. Aucun fonctionnement avec une valeur par défaut.
const FORBIDDEN_SECRETS = new Set([
  'dev_secret',
  'change_this_secret_in_production'
]);

function resolveJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (
    typeof secret !== 'string' ||
    secret.trim() === '' ||
    secret.length < 32 ||
    FORBIDDEN_SECRETS.has(secret)
  ) {
    console.error('JWT_SECRET absent ou trop faible (32 caractères minimum). Voir .env.example.');
    process.exit(1);
  }
  return secret;
}

const jwtSecret = resolveJwtSecret();

// FRONTEND_URL accepte plusieurs origines séparées par des virgules
// (ex : production Vercel + domaines Preview).
const frontendOrigins = String(process.env.FRONTEND_URL || '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

// Le client Vite local n'est autorisé qu'en dehors de la production.
const devOrigins = isProduction
  ? []
  : ['http://localhost:5173', 'http://127.0.0.1:5173'];

const allowedOrigins = Array.from(new Set([...frontendOrigins, ...devOrigins]));

// Autorisation optionnelle des URL de Preview Vercel (https://xxx.vercel.app).
// Désactivée par défaut : il faut explicitement ALLOW_VERCEL_PREVIEWS=true.
const allowVercelPreviews =
  String(process.env.ALLOW_VERCEL_PREVIEWS || '').toLowerCase() === 'true';
const vercelPreviewPattern = /^https:\/\/[a-z0-9-]+\.vercel\.app$/i;

// Une requête sans Origin (curl, health-check Render, same-origin) est
// toujours autorisée. Sinon l'origine doit figurer dans la liste exacte.
function isOriginAllowed(origin) {
  if (!origin) return true;
  if (allowedOrigins.includes(origin)) return true;
  if (allowVercelPreviews && vercelPreviewPattern.test(origin)) return true;
  return false;
}

module.exports = {
  port,
  isProduction,
  allowedOrigins,
  isOriginAllowed,
  jwtSecret
};
