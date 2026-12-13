const fs = require('fs');
const path = require('path');
const http = require('http');
const express = require('express');
const cors = require('cors');
const { Server } = require('socket.io');

const { port, isProduction, allowedOrigins, isOriginAllowed } = require('./config/env');
const db = require('./config/db');
const { runMigrations } = require('./db/migrate');
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const meetingRoutes = require('./routes/meetings');
const attachLocationSocket = require('./sockets/locationSocket');

const app = express();

app.disable('x-powered-by');
// Render place l'application derrière un proxy : nécessaire pour l'IP et le
// protocole réels (utile aux logs, rate-limit et cookies éventuels).
app.set('trust proxy', 1);

const corsOptions = {
  origin(origin, callback) {
    // On répond "pas d'en-tête CORS" plutôt qu'une erreur 500 pour une
    // origine non autorisée : le navigateur bloque, le serveur reste propre.
    callback(null, isOriginAllowed(origin));
  },
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  exposedHeaders: ['Content-Length'],
  credentials: false,
  optionsSuccessStatus: 204,
  maxAge: 86400
};

app.use(cors(corsOptions));

// Aucune réponse de l'API ne doit être mise en cache par le navigateur ni par
// un proxy : les données d'un utilisateur ne doivent jamais survivre à une
// déconnexion via l'historique ou le cache.
app.use((req, res, next) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  next();
});

app.use(express.json({ limit: '100kb' }));

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin(origin, callback) {
      callback(null, isOriginAllowed(origin));
    },
    methods: ['GET', 'POST'],
    credentials: false
  }
});

app.set('io', io);

app.get('/health', (req, res) => {
  res.json({ status: 'ok', name: 'GeoMeet' });
});

app.get('/api/docs', (req, res) => {
  const file = path.join(__dirname, 'docs', 'openapi.yaml');
  fs.readFile(file, 'utf8', (error, content) => {
    if (error) {
      return res.status(404).json({ message: 'Documentation indisponible.' });
    }
    return res.type('application/yaml').send(content);
  });
});

app.use('/api', authRoutes);
app.use('/api', userRoutes);
app.use('/api', meetingRoutes);

app.use((req, res) => {
  res.status(404).json({ message: 'Route introuvable.' });
});

app.use((error, req, res, next) => {
  if (error && error.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Corps de requête JSON invalide.' });
  }
  if (error && error.type === 'entity.too.large') {
    return res.status(413).json({ message: 'Requête trop volumineuse.' });
  }

  const status = Number.isInteger(error.status) ? error.status : 500;
  if (status >= 500) {
    console.error(`[GeoMeet] Erreur serveur : ${error.message || error}`);
  }
  return res.status(status).json({
    message: status === 500 ? 'Erreur interne du serveur.' : error.message
  });
});

attachLocationSocket(io);

function logStartupError(error) {
  console.error('[GeoMeet] ÉCHEC DE CONNEXION À POSTGRESQL.');

  if (error && error.code === 'DB_ENV_MISSING') {
    const missing = Array.isArray(error.missing) ? error.missing.join(', ') : 'inconnues';
    console.error(`[GeoMeet] Variables d'environnement manquantes : ${missing}.`);
    console.error('[GeoMeet] Renseignez DATABASE_URL dans le fichier .env.');
    return;
  }

  if (error && error.code === 'DB_URL_INVALID') {
    console.error('[GeoMeet] DATABASE_URL invalide ou absente.');
    console.error('[GeoMeet] Local : External Database URL Render. Render : Internal Database URL.');
    return;
  }

  const details = db.describeDbError(error);
  console.error(`[GeoMeet] Détails : ${details}`);

  if (error && error.code) {
    console.error(`[GeoMeet] Code erreur : ${error.code}`);
  }

  const ssl = db.getSslInfo();
  console.error(
    `[GeoMeet] Hôte PostgreSQL : ${ssl.host || 'inconnu'} (${
      ssl.local ? 'local' : ssl.internal ? 'interne' : 'externe'
    }), TLS : ${ssl.enabled ? 'activé' : 'désactivé'}.`
  );
}

async function start() {
  // En production, un secret JWT absent ou par défaut annulerait toute la
  // sécurité des tokens : on refuse de démarrer plutôt que de fonctionner
  // avec une valeur connue publiquement.
  const insecureSecrets = ['dev_secret', 'change_this_secret_in_production'];
  if (isProduction && (!process.env.JWT_SECRET || insecureSecrets.includes(process.env.JWT_SECRET))) {
    console.error('[GeoMeet] JWT_SECRET absent ou par défaut en production. Démarrage refusé.');
    console.error('[GeoMeet] Définissez une valeur longue et aléatoire pour JWT_SECRET.');
    process.exit(1);
  }

  if (isProduction && allowedOrigins.length === 0) {
    console.warn(
      "[GeoMeet] FRONTEND_URL n'est pas défini en production : toutes les requêtes cross-origin seront bloquées."
    );
  }

  console.log('[GeoMeet] Démarrage du serveur...');
  console.log('[GeoMeet] Vérification de PostgreSQL...');

  let info;
  try {
    info = await db.testConnection();
  } catch (error) {
    logStartupError(error);
    await db.closePool();
    process.exit(1);
  }

  console.log('[GeoMeet] Connexion à PostgreSQL réussie.');
  console.log('[GeoMeet] Base de données : PostgreSQL');
  if (info) {
    console.log(
      `[GeoMeet] Hôte : ${info.host} (${
        info.local ? 'local' : info.internal ? 'interne' : 'externe'
      }), TLS : ${info.ssl ? 'activé' : 'désactivé'}.`
    );
  }

  // Applique les migrations versionnées (idempotent, non destructif).
  // Désactivable avec AUTO_MIGRATE=false si les migrations sont gérées à part.
  if (String(process.env.AUTO_MIGRATE || 'true').toLowerCase() !== 'false') {
    try {
      const { applied } = await runMigrations();
      if (applied.length > 0) {
        console.log(`[GeoMeet] ${applied.length} migration(s) PostgreSQL appliquée(s).`);
      }
    } catch (error) {
      console.error(`[GeoMeet] Échec des migrations PostgreSQL : ${error.message}`);
      await db.closePool();
      process.exit(1);
    }
  }

  server.on('error', async (error) => {
    if (error && error.code === 'EADDRINUSE') {
      console.error(`[GeoMeet] Le port ${port} est déjà utilisé. Impossible de démarrer le serveur API.`);
    } else {
      console.error(`[GeoMeet] Erreur au démarrage du serveur : ${error.message || error}`);
    }
    await db.closePool();
    process.exit(1);
  });

  server.listen(port, '0.0.0.0', () => {
    console.log('[GeoMeet] Serveur API disponible.');
    console.log(`[GeoMeet] Port : ${port}.`);
  });

  // Arrêt propre (Render envoie SIGTERM) : on cesse d'accepter des requêtes,
  // on ferme Socket.IO puis le pool PostgreSQL.
  let shuttingDown = false;
  async function shutdown(signal) {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log(`[GeoMeet] Arrêt du serveur (${signal})...`);
    io.close();
    server.close(async () => {
      await db.closePool();
      process.exit(0);
    });
    // Filet de sécurité si des connexions restent ouvertes.
    setTimeout(async () => {
      await db.closePool();
      process.exit(0);
    }, 10000).unref();
  }

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

start();
