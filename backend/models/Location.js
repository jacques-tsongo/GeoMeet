const db = require('../config/db');

async function upsert({ userId, latitude, longitude, accuracy }) {
  await db.query(
    `INSERT INTO locations (user_id, latitude, longitude, accuracy)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (user_id) DO UPDATE SET
       latitude = EXCLUDED.latitude,
       longitude = EXCLUDED.longitude,
       accuracy = EXCLUDED.accuracy,
       updated_at = now()`,
    [userId, latitude, longitude, accuracy || null]
  );
}

async function findByUserId(userId) {
  const { rows } = await db.query('SELECT * FROM locations WHERE user_id = $1', [userId]);
  return rows[0];
}

// Position uniquement si elle est récente (par défaut 120 secondes).
async function findRecentByUserId(userId, maxAgeSeconds = 120) {
  const { rows } = await db.query(
    `SELECT *
     FROM locations
     WHERE user_id = $1
       AND updated_at > now() - ($2::int * interval '1 second')`,
    [userId, maxAgeSeconds]
  );
  return rows[0] || null;
}

// Supprime la position d'un utilisateur s'il n'a plus AUCUNE session active
// (il peut avoir une autre rencontre en cours avec quelqu'un d'autre).
async function deleteIfNoOtherActiveSession(userId, client = db) {
  await client.query(
    `DELETE FROM locations
     WHERE user_id = $1
       AND NOT EXISTS (
         SELECT 1
         FROM meeting_sessions
         WHERE is_active
           AND (user1_id = $1 OR user2_id = $1)
       )`,
    [userId]
  );
}

module.exports = { upsert, findByUserId, findRecentByUserId, deleteIfNoOtherActiveSession };
