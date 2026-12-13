const db = require('../config/db');

async function create({ nom, prenom, email, telephone, password, photo }) {
  const { rows } = await db.query(
    `INSERT INTO users (nom, prenom, email, telephone, password, photo)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING id`,
    [nom, prenom, email, telephone, password, photo || null]
  );
  return findById(rows[0].id);
}

async function findByEmail(email) {
  const { rows } = await db.query('SELECT * FROM users WHERE email = $1', [email]);
  return rows[0];
}

async function findById(id) {
  const { rows } = await db.query(
    'SELECT id, nom, prenom, email, telephone, photo, created_at, updated_at FROM users WHERE id = $1',
    [id]
  );
  return rows[0];
}

async function search(query, currentUserId) {
  const like = `%${query}%`;
  const { rows } = await db.query(
    `SELECT id, nom, prenom, email, telephone, photo
     FROM users
     WHERE id <> $1 AND (nom ILIKE $2 OR prenom ILIKE $2 OR email ILIKE $2)
     ORDER BY prenom, nom
     LIMIT 20`,
    [currentUserId, like]
  );
  return rows;
}

module.exports = { create, findByEmail, findById, search };
