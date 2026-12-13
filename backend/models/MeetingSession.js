const db = require('../config/db');

async function create(user1Id, user2Id, requestId, client = db) {
  const { rows } = await client.query(
    `INSERT INTO meeting_sessions (user1_id, user2_id, request_id)
     VALUES ($1, $2, $3)
     RETURNING id`,
    [user1Id, user2Id, requestId]
  );
  return findById(rows[0].id, client);
}

async function findById(id, client = db) {
  const { rows } = await client.query(
    `SELECT ms.*,
      u1.nom AS user1_nom, u1.prenom AS user1_prenom, u1.photo AS user1_photo,
      u2.nom AS user2_nom, u2.prenom AS user2_prenom, u2.photo AS user2_photo
     FROM meeting_sessions ms
     JOIN users u1 ON u1.id = ms.user1_id
     JOIN users u2 ON u2.id = ms.user2_id
     WHERE ms.id = $1`,
    [id]
  );
  return rows[0];
}

// Session active entre deux utilisateurs, quel que soit leur ordre.
async function findActiveBetween(userAId, userBId, client = db) {
  const { rows } = await client.query(
    `SELECT ms.*,
      u1.nom AS user1_nom, u1.prenom AS user1_prenom, u1.photo AS user1_photo,
      u2.nom AS user2_nom, u2.prenom AS user2_prenom, u2.photo AS user2_photo
     FROM meeting_sessions ms
     JOIN users u1 ON u1.id = ms.user1_id
     JOIN users u2 ON u2.id = ms.user2_id
     WHERE ms.is_active
       AND LEAST(ms.user1_id, ms.user2_id) = LEAST($1::int, $2::int)
       AND GREATEST(ms.user1_id, ms.user2_id) = GREATEST($1::int, $2::int)
     LIMIT 1`,
    [userAId, userBId]
  );
  return rows[0] || null;
}

async function findActiveForUser(id, userId, client = db) {
  const { rows } = await client.query(
    `SELECT ms.*,
      u1.nom AS user1_nom, u1.prenom AS user1_prenom, u1.photo AS user1_photo,
      u2.nom AS user2_nom, u2.prenom AS user2_prenom, u2.photo AS user2_photo
     FROM meeting_sessions ms
     JOIN users u1 ON u1.id = ms.user1_id
     JOIN users u2 ON u2.id = ms.user2_id
     WHERE ms.id = $1
       AND ms.is_active = TRUE
       AND (ms.user1_id = $2 OR ms.user2_id = $2)`,
    [id, userId]
  );
  return rows[0];
}

async function listActiveForUser(userId, client = db) {
  const { rows } = await client.query(
    `SELECT ms.*,
      u1.nom AS user1_nom, u1.prenom AS user1_prenom, u1.photo AS user1_photo,
      u2.nom AS user2_nom, u2.prenom AS user2_prenom, u2.photo AS user2_photo
     FROM meeting_sessions ms
     JOIN users u1 ON u1.id = ms.user1_id
     JOIN users u2 ON u2.id = ms.user2_id
     WHERE ms.is_active = TRUE AND (ms.user1_id = $1 OR ms.user2_id = $1)
     ORDER BY ms.started_at DESC`,
    [userId]
  );
  return rows;
}

async function end(id, userId, client = db) {
  // Sécurité : on vérifie que l'utilisateur appartient réellement à la session
  // et qu'elle est encore active. Si l'UPDATE ne touche aucune ligne
  // (rowCount === 0), la session est inconnue, déjà terminée ou l'utilisateur
  // n'est PAS participant : on renvoie null pour que le contrôleur réponde 404.
  const { rowCount } = await client.query(
    `UPDATE meeting_sessions
     SET is_active = FALSE, ended_at = now()
     WHERE id = $1
       AND (user1_id = $2 OR user2_id = $2)
       AND is_active = TRUE`,
    [id, userId]
  );
  if (rowCount === 0) {
    return null;
  }
  return findById(id, client);
}

module.exports = { create, findById, findActiveBetween, findActiveForUser, listActiveForUser, end };
