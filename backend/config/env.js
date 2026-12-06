require('dotenv').config();

const port = Number(process.env.PORT || 5400);
const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';

// Le client Vite est toujours autorisé en développement, même si FRONTEND_URL
// contient encore l'ancienne URL du monolithe. Les autres origines sont
// configurées exclusivement via FRONTEND_URL (séparées par des virgules).
const allowedOrigins = Array.from(
  new Set([
    ...frontendUrl.split(',').map((origin) => origin.trim()).filter(Boolean),
    'http://localhost:5173',
    'http://127.0.0.1:5173'
  ])
);

const apiUrl = process.env.API_URL || `http://localhost:${port}`;

module.exports = { port, frontendUrl, allowedOrigins, apiUrl };
