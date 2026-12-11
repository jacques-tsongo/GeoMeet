const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
require('dotenv').config();

const REQUIRED_DB_ENV = ['DB_HOST', 'DB_USER', 'DB_NAME'];
const CA_FILE_PATH = path.join(__dirname, '..', 'certs', 'ca.pem');
const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '::1']);

// État SSL résolu une seule fois au démarrage. Il n'est jamais journalisé
// avec la valeur du certificat : uniquement la source et le chemin.
const sslState = {
  enabled: false,
  caLoaded: false,
  source: null,
  error: null
};

function getMissingDbEnv() {
  return REQUIRED_DB_ENV.filter((name) => {
    const value = process.env[name];
    return typeof value !== 'string' || value.trim() === '';
  });
}

function normalizePem(value) {
  if (typeof value !== 'string') return null;
  // Certaines plateformes injectent les retours à la ligne littéraux "\n".
  const pem = value.replace(/\\n/g, '\n').trim();
  return pem.includes('BEGIN CERTIFICATE') ? pem : null;
}

function readCaFromFile() {
  try {
    if (!fs.existsSync(CA_FILE_PATH)) return null;
    return normalizePem(fs.readFileSync(CA_FILE_PATH, 'utf8'));
  } catch (error) {
    sslState.error = `Impossible de lire le certificat ${CA_FILE_PATH}.`;
    return null;
  }
}

function resolveSsl() {
  const host = String(process.env.DB_HOST || 'localhost').trim();
  const isLocalHost = LOCAL_HOSTS.has(host.toLowerCase());
  const explicit = String(process.env.DB_SSL || '').trim().toLowerCase();

  // 1) Priorité au contenu PEM fourni par la plateforme (Render : DB_SSL_CA).
  // 2) Repli sur le fichier local backend/certs/ca.pem (développement).
  const envCa = normalizePem(process.env.DB_SSL_CA);
  let ca = envCa;
  let source = envCa ? 'env:DB_SSL_CA' : null;

  if (!ca) {
    ca = readCaFromFile();
    if (ca) source = `file:${CA_FILE_PATH}`;
  }

  // Décision d'activation :
  // - DB_SSL=false  -> jamais (cas d'un MySQL local sans TLS).
  // - DB_SSL=true   -> toujours.
  // - non défini    -> activé pour tout hôte distant, désactivé pour localhost.
  let enabled;
  if (explicit === 'false') {
    enabled = false;
  } else if (explicit === 'true') {
    enabled = true;
  } else {
    enabled = !isLocalHost;
  }

  const ssl = enabled
    ? {
        rejectUnauthorized: true,
        minVersion: 'TLSv1.2',
        ...(ca ? { ca } : {}),
        // Optionnel : utile si le certificat serveur ne correspond pas
        // exactement au nom d'hôte fourni par FreeDB.
        ...(process.env.DB_SSL_SERVERNAME ? { servername: process.env.DB_SSL_SERVERNAME } : {})
      }
    : null;

  sslState.enabled = enabled;
  sslState.caLoaded = Boolean(ca);
  sslState.source = enabled ? source || 'systeme' : (ca ? source : null);

  if (enabled && !ca) {
    sslState.error =
      'TLS activé mais aucun certificat CA fourni (DB_SSL_CA ou backend/certs/ca.pem).';
  }

  return ssl;
}

function buildDbConfig() {
  const ssl = resolveSsl();
  return {
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'geomeet',
    port: Number(process.env.DB_PORT || 3306),
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    connectTimeout: 10000,
    enableKeepAlive: true,
    keepAliveInitialDelay: 0,
    charset: 'utf8mb4',
    ...(ssl ? { ssl } : {})
  };
}

const pool = mysql.createPool(buildDbConfig());

function getSslInfo() {
  return {
    enabled: sslState.enabled,
    caLoaded: sslState.caLoaded,
    source: sslState.source,
    error: sslState.error
  };
}

function describeDbError(error) {
  if (!error || typeof error !== 'object') {
    return 'Erreur inconnue lors de la connexion à la base de données.';
  }

  const code = String(error.code || '');
  const errno = error.errno;
  const message = String(error.message || '');
  const lower = message.toLowerCase();

  // --- Problèmes de certificat / TLS ---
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
  if (tlsCodes.has(code)) {
    return 'Problème de certificat SSL/TLS. Le certificat serveur n’est pas reconnu par le CA fourni (vérifiez DB_SSL_CA / backend/certs/ca.pem, la date et le nom d’hôte).';
  }

  // --- caching_sha2_password sans TLS ---
  if (
    code === 'ER_NOT_SUPPORTED_AUTH_MODE' ||
    lower.includes('caching_sha2_password') ||
    lower.includes('public key retrieval') ||
    code === 'PUBLIC_KEY_RETRIEVAL_NOT_ALLOWED'
  ) {
    return 'Authentification caching_sha2_password impossible sans TLS. Activez SSL/TLS avec le certificat CA officiel de FreeDB (ne pas utiliser allowPublicKeyRetrieval).';
  }

  if (code === 'ECONNREFUSED') {
    return 'Connexion refusée par le serveur MySQL/MariaDB (hôte ou port incorrect, service arrêté, ou accès bloqué).';
  }
  if (code === 'ETIMEDOUT' || code === 'ENETUNREACH' || code === 'EHOSTUNREACH' || errno === 'ETIMEDOUT') {
    return 'Délai dépassé ou serveur MySQL/MariaDB inaccessible (réseau, hôte, pare-feu ou port).';
  }
  if (code === 'ENOTFOUND') {
    return "Hôte de base de données introuvable (nom d'hôte/DNS incorrect).";
  }
  if (code === 'ER_ACCESS_DENIED_ERROR' || code === 'ER_ACCESS_DENIED_NO_PASSWORD_ERROR') {
    return 'Accès refusé : identifiants de base de données incorrects.';
  }
  if (code === 'ER_BAD_DB_ERROR') {
    return 'Base de données inexistante ou nom de base incorrect.';
  }
  if (code === 'ER_DBACCESS_DENIED_ERROR') {
    return 'Accès refusé à la base de données demandée.';
  }
  if (code === 'ER_PARSE_ERROR' || code === 'ER_NO_SUCH_TABLE' || code === 'ER_BAD_FIELD_ERROR') {
    return 'Erreur de requête SQL lors de la vérification de la base de données.';
  }
  if (code === 'ER_CON_COUNT_ERROR') {
    return 'Le serveur MySQL/MariaDB refuse la connexion (trop de connexions).';
  }
  if (code === 'ECONNRESET' || code === 'PROTOCOL_CONNECTION_LOST') {
    return 'Connexion au serveur MySQL/MariaDB interrompue.';
  }

  if (lower.includes('certificate') || lower.includes('ssl') || lower.includes('tls')) {
    return 'Problème SSL/TLS lors de la connexion à la base de données. Vérifiez le certificat CA et la configuration TLS du serveur MySQL.';
  }
  if (lower.includes('timeout')) {
    return 'Délai de connexion dépassé lors de la tentative de connexion à la base de données.';
  }
  if (lower.includes('access denied')) {
    return 'Accès refusé : identifiants de base de données incorrects.';
  }
  if (lower.includes('unknown database')) {
    return 'Base de données inexistante ou nom de base incorrect.';
  }
  if (lower.includes('getaddrinfo') || lower.includes('enotfound')) {
    return "Hôte de base de données introuvable (nom d'hôte/DNS incorrect).";
  }

  return 'Erreur inattendue lors de la vérification de la connexion à la base de données.';
}

async function testConnection() {
  const missing = getMissingDbEnv();
  if (missing.length > 0) {
    const err = new Error(`Variables d'environnement manquantes: ${missing.join(', ')}`);
    err.code = 'DB_ENV_MISSING';
    err.missing = missing;
    throw err;
  }

  // Sur Render, la variable DB_SSL_CA doit contenir le PEM complet. Si elle
  // est absente et que le fichier local n'existe pas non plus, on prévient
  // sans jamais exposer de secret.
  if (sslState.error) {
    const err = new Error(sslState.error);
    err.code = 'DB_SSL_CA_MISSING';
    throw err;
  }

  let connection;
  try {
    connection = await pool.getConnection();
    // Vérification réelle : on n'annonce jamais un succès sans requête SQL.
    await connection.query('SELECT 1 AS ok');
  } finally {
    if (connection) connection.release();
  }

  return {
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 3306),
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    ssl: sslState.enabled,
    sslSource: sslState.source
  };
}

async function closePool() {
  try {
    await pool.end();
  } catch (_) {
    // Ignore les erreurs de fermeture: le processus va s'arrêter.
  }
}

module.exports = pool;
module.exports.testConnection = testConnection;
module.exports.closePool = closePool;
module.exports.describeDbError = describeDbError;
module.exports.getMissingDbEnv = getMissingDbEnv;
module.exports.getSslInfo = getSslInfo;
