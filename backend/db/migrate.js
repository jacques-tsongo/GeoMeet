const fs = require('fs');
const path = require('path');
const db = require('../config/db');

const MIGRATIONS_DIR = path.join(__dirname, '..', '..', 'database', 'migrations');
const LOCK_KEY = 918273645; // clé advisory lock arbitraire mais stable

function listMigrationFiles() {
  if (!fs.existsSync(MIGRATIONS_DIR)) return [];
  return fs
    .readdirSync(MIGRATIONS_DIR)
    .filter((name) => /^\d+_.+\.sql$/i.test(name))
    .sort((a, b) => a.localeCompare(b, 'en'));
}

async function ensureMigrationTable(client) {
  await client.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version TEXT PRIMARY KEY,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `);
}

async function getAppliedVersions(client) {
  const { rows } = await client.query('SELECT version FROM schema_migrations');
  return new Set(rows.map((row) => row.version));
}

async function runMigrations({ log = console.log } = {}) {
  const files = listMigrationFiles();
  if (files.length === 0) {
    log('[GeoMeet] Aucune migration à appliquer.');
    return { applied: [], skipped: [] };
  }

  const client = await db.connect();
  const appliedNow = [];
  const skipped = [];

  try {
    // Verrou advisory : évite que deux instances appliquent en même temps.
    await client.query('SELECT pg_advisory_lock($1)', [LOCK_KEY]);
    await ensureMigrationTable(client);
    const applied = await getAppliedVersions(client);

    for (const file of files) {
      const version = file.replace(/\.sql$/i, '');
      if (applied.has(version)) {
        skipped.push(version);
        continue;
      }

      const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, file), 'utf8');
      log(`[GeoMeet] Application de la migration ${version}...`);

      try {
        await client.query('BEGIN');
        await client.query(sql);
        await client.query('INSERT INTO schema_migrations (version) VALUES ($1)', [version]);
        await client.query('COMMIT');
        appliedNow.push(version);
        log(`[GeoMeet] Migration ${version} appliquée.`);
      } catch (error) {
        await client.query('ROLLBACK');
        error.message = `Migration ${version} échouée : ${error.message}`;
        throw error;
      }
    }
  } finally {
    try {
      await client.query('SELECT pg_advisory_unlock($1)', [LOCK_KEY]);
    } catch (_) {
      // ignore
    }
    client.release();
  }

  return { applied: appliedNow, skipped };
}

module.exports = { runMigrations, listMigrationFiles };

if (require.main === module) {
  runMigrations()
    .then(({ applied }) => {
      if (applied.length === 0) {
        console.log('[GeoMeet] Base de données déjà à jour.');
      } else {
        console.log(`[GeoMeet] ${applied.length} migration(s) appliquée(s).`);
      }
      return db.closePool();
    })
    .then(() => process.exit(0))
    .catch(async (error) => {
      console.error(`[GeoMeet] Échec des migrations : ${error.message}`);
      await db.closePool();
      process.exit(1);
    });
}
