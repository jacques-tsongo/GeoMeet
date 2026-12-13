const { Pool } = require('pg');
require('dotenv').config();

// Configuration PostgreSQL centralisée.
//
// Une SEULE variable pilote la connexion : DATABASE_URL.
//   - En local (ordinateur)      : External Database URL Render (+ TLS).
//   - En production (Render)     : Internal Database URL Render (réseau privé).
//
// Aucun identifiant n'est écrit dans le code : tout vient de l'environnement.

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '::1']);

// État résolu une seule fois au démarrage (jamais journalisé avec le secret).
const state = {
  configured: false,
  host: null,
  database: null,
  local: false,
  internal: false,
  ssl: false,
  error: null
};

function getDatabaseUrl() {
  const url = process.env.DATABASE_URL;
  if (typeof url !== 'string' || url.trim() === '') return null;
  return url.trim();
}

function parseDatabaseUrl(raw) {
  let parsed;
  try {
    parsed = new URL(raw);
  } catch (_) {
    return null;
  }

  const host = parsed.hostname || '';
  const isLocalHost = LOCAL_HOSTS.has(host.toLowerCase());
  // Render : l'URL interne utilise un nom d'hôte court sans domaine
  // (ex. dpg-xxxxx-a). L'URL externe utilise un FQDN public
  // (ex. dpg-xxxxx-a.oregon-postgres.render.com).
  const internal = !isLocalHost && !host.includes('.');
  const hasSslMode = parsed.searchParams.has('sslmode');

  return {
    connectionString: parsed.toString(),
    host,
    database: parsed.pathname ? parsed.pathname.replace(/^\//, '') : null,
    isLocalHost,
    internal,
    hasSslMode
  };
}

function buildPoolConfig() {
  const raw = getDatabaseUrl();
  if (!raw) {
    state.error =
      "DATABASE_URL est absent. Renseignez l'External Database URL (local) ou l'Internal Database URL (Render).";
    return null;
  }

  const info = parseDatabaseUrl(raw);
  if (!info) {
    state.error = "DATABASE_URL n'est pas une URL PostgreSQL valide.";
    return null;
  }

  const config = {
    connectionString: info.connectionString,
    max: Number(process.env.DB_POOL_MAX || 10),
    idleTimeoutMillis: Number(process.env.DB_IDLE_TIMEOUT_MS || 30000),
    connectionTimeoutMillis: Number(process.env.DB_CONNECT_TIMEOUT_MS || 10000),
    statement_timeout: Number(process.env.DB_STATEMENT_TIMEOUT_MS || 15000),
    query_timeout: Number(process.env.DB_QUERY_TIMEOUT_MS || 15000),
    application_name: 'geomeet',
    keepAlive: true
  };

  // Gestion TLS :
  // - Si la chaîne de connexion contient déjà un paramètre sslmode, on laisse
  //   pg l'appliquer tel quel (on ne remplace JAMAIS un réglage explicite).
  // - Sinon, on active TLS uniquement pour un hôte externe (Render externe).
  //   L'URL interne Render et localhost restent sans TLS (réseau privé/local).
  if (!info.hasSslMode && !info.isLocalHost && !info.internal) {
    config.ssl = { rejectUnauthorized: false };
  }

  state.configured = true;
  state.host = info.host;
  state.database = info.database;
  state.local = info.isLocalHost;
  state.internal = info.internal;
  state.ssl = Boolean(config.ssl) || info.hasSslMode;

  return config;
}

const poolConfig = buildPoolConfig();
const pool = new Pool(poolConfig || {});

// Une erreur sur un client inactif du pool ne doit jamais crasher le process :
// on la journalise (sans secret) et on laisse le pool remplacer le client.
pool.on('error', (error) => {
  console.error(`[GeoMeet] Erreur inattendue du pool PostgreSQL : ${describeDbError(error)}`);
});

function getDbEnvMissing() {
  return getDatabaseUrl() ? [] : ['DATABASE_URL'];
}

function getSslInfo() {
  return {
    enabled: state.ssl,
    host: state.host,
    local: state.local,
    internal: state.internal
  };
}

function describeDbError(error) {
  if (!error || typeof error !== 'object') {
    return 'Erreur inconnue lors de la connexion à la base de données.';
  }

  const code = String(error.code || '');
  const message = String(error.message || '');
  const lower = message.toLowerCase();

  // --- TLS / certificats ---
  const tlsCodes = new Set([
    'DEPTH_ZERO_SELF_SIGNED_CERT',
    'SELF_SIGNED_CERT_IN_CHAIN',
    'UNABLE_TO_VERIFY_LEAF_SIGNATURE',
    'UNABLE_TO_GET_ISSUER_CERT',
    'UNABLE_TO_GET_ISSUER_CERT_LOCALLY',
    'CERT_HAS_EXPIRED',
    'CERT_NOT_YET_VALID',
    'ERR_TLS_CERT_ALTNAME_INVALID',
    'ERR_SSL_WRONG_VERSION_NUMBER',
    'ERR_SSL_TLSV1_ALERT_UNKNOWN_CA',
    'EPROTO'
  ]);
  if (tlsCodes.has(code) || lower.includes('certificate') || lower.includes('ssl') || lower.includes('tls')) {
    return "Problème SSL/TLS avec PostgreSQL. Vérifiez que l'URL externe Render contient ?sslmode=require (ou que DATABASE_URL est correcte).";
  }

  // --- Réseau ---
  if (code === 'ECONNREFUSED') {
    return 'Connexion refusée par PostgreSQL (hôte/port incorrect ou service indisponible).';
  }
  if (code === 'ETIMEDOUT' || code === 'ENETUNREACH' || code === 'EHOSTUNREACH') {
    return 'Délai dépassé ou serveur PostgreSQL inaccessible (réseau, pare-feu ou port).';
  }
  if (code === 'ENOTFOUND' || lower.includes('getaddrinfo')) {
    return "Hôte PostgreSQL introuvable (nom d'hôte/DNS incorrect).";
  }
  if (code === 'ECONNRESET') {
    return 'Connexion à PostgreSQL interrompue.';
  }

  // --- Authentification / base ---
  if (code === '28P01') {
    return 'Accès refusé : mot de passe PostgreSQL incorrect.';
  }
  if (code === '28000') {
    return 'Accès refusé : authentification PostgreSQL refusée.';
  }
  if (code === '3D000') {
    return 'Base de données inexistante ou nom de base incorrect.';
  }
  if (code === '42501') {
    return "Privilèges insuffisants sur la base de données pour l'utilisateur PostgreSQL.";
  }
  if (code === '42P01') {
    return 'Table introuvable : le schéma doit être initialisé (npm run db:migrate).';
  }
  if (code === '57P03') {
    return 'PostgreSQL démarre ou refuse temporairement les connexions. Réessayez dans quelques secondes.';
  }
  if (code === '53300') {
    return 'Trop de connexions PostgreSQL (pool saturé).';
  }

  if (lower.includes('timeout')) {
    return 'Délai de connexion dépassé lors de la tentative de connexion à PostgreSQL.';
  }
  if (lower.includes('password') || lower.includes('authentication')) {
    return 'Authentification PostgreSQL refusée : identifiants incorrects.';
  }
  if (lower.includes('does not exist')) {
    return "La base de données ou l'objet demandé n'existe pas.";
  }

  return 'Erreur inattendue lors de la vérification de la connexion PostgreSQL.';
}

async function testConnection() {
  const missing = getDbEnvMissing();
  if (missing.length > 0) {
    const err = new Error(`Variables d'environnement manquantes : ${missing.join(', ')}`);
    err.code = 'DB_ENV_MISSING';
    err.missing = missing;
    throw err;
  }
  if (state.error) {
    const err = new Error(state.error);
    err.code = 'DB_URL_INVALID';
    throw err;
  }

  // Vérification réelle : on n'annonce jamais un succès sans requête SQL.
  const result = await pool.query('SELECT 1 AS ok');
  if (!result.rows.length || Number(result.rows[0].ok) !== 1) {
    throw new Error('La vérification PostgreSQL (SELECT 1) a échoué.');
  }

  return {
    host: state.host,
    database: state.database,
    local: state.local,
    internal: state.internal,
    ssl: state.ssl
  };
}

async function closePool() {
  try {
    await pool.end();
  } catch (_) {
    // Ignore : le processus s'arrête de toute façon.
  }
}

module.exports = pool;
module.exports.testConnection = testConnection;
module.exports.closePool = closePool;
module.exports.describeDbError = describeDbError;
module.exports.getDbEnvMissing = getDbEnvMissing;
module.exports.getSslInfo = getSslInfo;
