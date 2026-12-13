/*
 * GeoMeet - import des données depuis l'ancienne base MySQL vers PostgreSQL.
 *
 * Ce script ne se connecte PAS à MySQL (aucune dépendance MySQL requise).
 * Il importe des fichiers JSON exportés au préalable depuis MySQL.
 *
 * Emplacement attendu : database/backup/
 *   users.json, friendships.json, meeting_requests.json,
 *   meeting_sessions.json, locations.json
 *
 * Usage :
 *   DATABASE_URL="postgresql://..." node database/scripts/import-json.js
 *
 * Le script :
 *   - conserve les identifiants d'origine ;
 *   - convertit les types incompatibles (statuts, booléens, dates) ;
 *   - ignore les doublons (ON CONFLICT DO NOTHING) ;
 *   - réinitialise les séquences IDENTITY ;
 *   - affiche le nombre de lignes importées et vérifie les relations.
 *
 * À exécuter APRÈS `npm run db:migrate`.
 */

const fs = require('fs');
const path = require('path');
const db = require('../../backend/config/db');

const BACKUP_DIR = path.join(__dirname, '..', 'backup');

const TABLES = [
  {
    file: 'users.json',
    table: 'users',
    columns: ['id', 'nom', 'prenom', 'email', 'telephone', 'password', 'photo', 'created_at', 'updated_at'],
    transform: (row) => row
  },
  {
    file: 'friendships.json',
    table: 'friendships',
    columns: ['id', 'user_id', 'friend_id', 'status', 'created_at', 'updated_at'],
    transform: (row) => ({ ...row, status: row.status || 'pending' })
  },
  {
    file: 'meeting_requests.json',
    table: 'meeting_requests',
    columns: ['id', 'sender_id', 'receiver_id', 'status', 'created_at', 'updated_at'],
    transform: (row) => ({ ...row, status: row.status || 'pending' })
  },
  {
    file: 'meeting_sessions.json',
    table: 'meeting_sessions',
    columns: ['id', 'user1_id', 'user2_id', 'request_id', 'is_active', 'started_at', 'ended_at'],
    transform: (row) => ({
      ...row,
      is_active: row.is_active === 0 || row.is_active === '0' ? false : Boolean(row.is_active ?? true)
    })
  },
  {
    file: 'locations.json',
    table: 'locations',
    columns: ['id', 'user_id', 'latitude', 'longitude', 'accuracy', 'updated_at'],
    transform: (row) => row
  }
];

function readJson(file) {
  const full = path.join(BACKUP_DIR, file);
  if (!fs.existsSync(full)) return null;
  return JSON.parse(fs.readFileSync(full, 'utf8'));
}

function emptyToNull(value) {
  return value === '' || value === undefined ? null : value;
}

async function importTable(client, spec) {
  const rows = readJson(spec.file);
  if (!rows) {
    console.log(`[import] ${spec.file} absent : table ${spec.table} ignorée.`);
    return { table: spec.table, imported: 0, source: 0 };
  }

  const placeholders = spec.columns.map((_, i) => `$${i + 1}`).join(', ');
  const sql = `INSERT INTO ${spec.table} (${spec.columns.join(', ')})
               VALUES (${placeholders})
               ON CONFLICT DO NOTHING`;

  let imported = 0;
  for (const raw of rows) {
    const row = spec.transform(raw);
    const values = spec.columns.map((column) => emptyToNull(row[column]));
    const { rowCount } = await client.query(sql, values);
    imported += rowCount;
  }

  console.log(`[import] ${spec.table} : ${imported}/${rows.length} ligne(s) importée(s).`);
  return { table: spec.table, imported, source: rows.length };
}

async function resetSequences(client) {
  for (const spec of TABLES) {
    const seq = await client.query('SELECT pg_get_serial_sequence($1, $2) AS seq', [spec.table, 'id']);
    const sequence = seq.rows[0]?.seq;
    if (!sequence) continue;
    await client.query(
      `SELECT setval($1, COALESCE((SELECT MAX(id) FROM ${spec.table}), 1),
        (SELECT COUNT(*) > 0 FROM ${spec.table}))`,
      [sequence]
    );
    console.log(`[import] Séquence ${spec.table}.id réinitialisée.`);
  }
}

async function verifyRelations(client) {
  const checks = [
    ['meeting_requests -> users(sender)', 'SELECT COUNT(*) FROM meeting_requests mr LEFT JOIN users u ON u.id = mr.sender_id WHERE u.id IS NULL'],
    ['meeting_requests -> users(receiver)', 'SELECT COUNT(*) FROM meeting_requests mr LEFT JOIN users u ON u.id = mr.receiver_id WHERE u.id IS NULL'],
    ['meeting_sessions -> users(user1)', 'SELECT COUNT(*) FROM meeting_sessions ms LEFT JOIN users u ON u.id = ms.user1_id WHERE u.id IS NULL'],
    ['meeting_sessions -> users(user2)', 'SELECT COUNT(*) FROM meeting_sessions ms LEFT JOIN users u ON u.id = ms.user2_id WHERE u.id IS NULL'],
    ['locations -> users', 'SELECT COUNT(*) FROM locations l LEFT JOIN users u ON u.id = l.user_id WHERE u.id IS NULL']
  ];

  for (const [label, sql] of checks) {
    const { rows } = await client.query(sql);
    const orphans = Number(rows[0].count);
    console.log(`[import] Relation ${label} : ${orphans === 0 ? 'OK' : `${orphans} orphelin(s)`}.`);
  }
}

async function main() {
  const client = await db.connect();
  const results = [];
  try {
    await client.query('BEGIN');
    for (const spec of TABLES) {
      results.push(await importTable(client, spec));
    }
    await resetSequences(client);
    await verifyRelations(client);
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }

  const total = results.reduce((sum, item) => sum + item.imported, 0);
  console.log(`[import] Terminé : ${total} ligne(s) importée(s) au total.`);
  await db.closePool();
}

main().catch(async (error) => {
  console.error(`[import] Échec : ${error.message}`);
  await db.closePool();
  process.exit(1);
});
