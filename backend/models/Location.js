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

module.exports = { upsert, findByUserId };
