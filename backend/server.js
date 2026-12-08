const fs = require('fs');
const path = require('path');
const http = require('http');
const express = require('express');
const cors = require('cors');
const { Server } = require('socket.io');

const { port, allowedOrigins } = require('./config/env');
const db = require('./config/db');
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const meetingRoutes = require('./routes/meetings');
const attachLocationSocket = require('./sockets/locationSocket');

const app = express();

app.disable('x-powered-by');
app.use(cors({ origin: allowedOrigins, methods: ['GET', 'POST', 'PATCH', 'OPTIONS'] }));
app.use(express.json({ limit: '100kb' }));

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: allowedOrigins,
    methods: ['GET', 'POST']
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
  const status = Number.isInteger(error.status) ? error.status : 500;
  res.status(status).json({
    message: status === 500 ? 'Erreur interne du serveur.' : error.message
  });
});

attachLocationSocket(io);

function logStartupError(error) {
  console.error('[GeoMeet] ÉCHEC DE CONNEXION À LA BASE DE DONNÉES.');

  if (error && error.code === 'DB_ENV_MISSING') {
    const missing = Array.isArray(error.missing) ? error.missing.join(', ') : 'inconnues';
    console.error(`[GeoMeet] Variables d'environnement manquantes : ${missing}.`);
    console.error('[GeoMeet] Vérifiez le fichier .env (DB_HOST, DB_USER, DB_NAME, DB_PORT).');
    return;
  }

  console.error('[GeoMeet] Vérifiez les paramètres de connexion et la disponibilité du serveur distant.');
  const details = db.describeDbError(error);
  console.error(`[GeoMeet] Détails : ${details}`);

  if (error && error.code && error.code !== 'DB_ENV_MISSING') {
    console.error(`[GeoMeet] Code erreur : ${error.code}`);
  }
}

async function start() {
  console.log('[GeoMeet] Démarrage du serveur...');
  console.log('[GeoMeet] Vérification de la base de données...');

  try {
    await db.testConnection();
  } catch (error) {
    logStartupError(error);
    await db.closePool();
    process.exit(1);
  }

  console.log('[GeoMeet] Connexion à la base de données réussie.');
  console.log('[GeoMeet] Base de données : MySQL/MariaDB');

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
    console.log(`[GeoMeet] Serveur API disponible sur le port ${port}.`);
  });
}

start();
