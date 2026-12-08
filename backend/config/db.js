const mysql = require('mysql2/promise');
require('dotenv').config();

const REQUIRED_DB_ENV = ['DB_HOST', 'DB_USER', 'DB_NAME'];

function getMissingDbEnv() {
  return REQUIRED_DB_ENV.filter((name) => {
    const value = process.env[name];
    return typeof value !== 'string' || value.trim() === '';
  });
}

function getDbConfig() {
  return {
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'geomeet',
    port: Number(process.env.DB_PORT || 3306),
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    connectTimeout: 10000
  };
}

const pool = mysql.createPool(getDbConfig());

function describeDbError(error) {
  if (!error || typeof error !== 'object') {
    return 'Erreur inconnue lors de la connexion à la base de données.';
  }

  const code = error.code || '';
  const message = String(error.message || '');

  if (code === 'ECONNREFUSED') {
    return 'Connexion refusée par le serveur MySQL/MariaDB (hôte ou port incorrect, service arrêté, ou accès bloqué).';
  }
  if (code === 'ETIMEDOUT' || code === 'ENETUNREACH' || code === 'EHOSTUNREACH') {
    return "Délai dépassé ou serveur MySQL/MariaDB inaccessible (réseau, hôte, pare-feu ou port).";
  }
  if (code === 'ENOTFOUND') {
    return "Hôte de base de données introuvable (nom d'hôte/DNS incorrect).";
  }
  if (code === 'ER_ACCESS_DENIED_ERROR' || code === 'ER_ACCESS_DENIED_NO_PASSWORD_ERROR') {
    return "Accès refusé : identifiants de base de données incorrects.";
  }
  if (code === 'ER_BAD_DB_ERROR') {
    return "Base de données inexistante ou nom de base incorrect.";
  }
  if (code === 'ER_DBACCESS_DENIED_ERROR') {
    return "Accès refusé à la base de données demandée.";
  }

  if (code === 'ER_PARSE_ERROR' || code === 'ER_NO_SUCH_TABLE' || code === 'ER_BAD_FIELD_ERROR') {
    return "Erreur de requête SQL lors de la vérification de la base de données.";
  }
  if (code === 'ER_CON_COUNT_ERROR') {
    return "Le serveur MySQL/MariaDB refuse la connexion (trop de connexions)."; 
  }
  if (code === 'ECONNRESET' || code === 'PROTOCOL_CONNECTION_LOST') {
    return "Connexion au serveur MySQL/MariaDB interrompue."; 
  }

  const lower = message.toLowerCase();
  if (lower.includes('ssl') || lower.includes('tls') || lower.includes('certificate') || lower.includes('public key retrieval')) {
    return "Problème SSL/TLS lors de la connexion à la base de données. Vérifiez la configuration SSL du serveur MySQL."; 
  }
  if (lower.includes('timeout') || code === 'ETIMEDOUT') {
    return "Délai de connexion dépassé lors de la tentative de connexion à la base de données.";
  }
  if (lower.includes('access denied')) {
    return "Accès refusé : identifiants de base de données incorrects.";
  }
  if (lower.includes('unknown database')) {
    return "Base de données inexistante ou nom de base incorrect.";
  }
  if (lower.includes('getaddrinfo') || lower.includes('enotfound')) {
    return "Hôte de base de données introuvable (nom d'hôte/DNS incorrect).";
  }

  return "Erreur inattendue lors de la vérification de la connexion à la base de données.";
}

async function testConnection() {
  const missing = getMissingDbEnv();
  if (missing.length > 0) {
    const err = new Error(`Variables d'environnement manquantes: ${missing.join(', ')}`);
    err.code = 'DB_ENV_MISSING';
    err.missing = missing;
    throw err;
  }

  let connection;
  try {
    connection = await pool.getConnection();
    await connection.query('SELECT 1 AS ok');
  } finally {
    if (connection) connection.release();
  }

  return {
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 3306),
    database: process.env.DB_NAME,
    user: process.env.DB_USER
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
