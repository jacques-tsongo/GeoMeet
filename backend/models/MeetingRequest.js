const db = require('../config/db');

async function create(senderId, receiverId, client = db) {
  const { rows } = await client.query(
    `INSERT INTO meeting_requests (sender_id, receiver_id)
     VALUES ($1, $2)
     RETURNING id`,
    [senderId, receiverId]
  );
  return findById(rows[0].id, client);
}

async function findById(id, client = db) {
  const { rows } = await client.query(
    `SELECT mr.*,
      sender.nom AS sender_nom, sender.prenom AS sender_prenom, sender.photo AS sender_photo,
      receiver.nom AS receiver_nom, receiver.prenom AS receiver_prenom, receiver.photo AS receiver_photo
     FROM meeting_requests mr
     JOIN users sender ON sender.id = mr.sender_id
     JOIN users receiver ON receiver.id = mr.receiver_id
     WHERE mr.id = $1`,
    [id]
  );
  return rows[0];
}

// Change le statut UNIQUEMENT si la demande est encore en attente et si
// l'utilisateur est bien le destinataire. Retourne la ligne mise à jour,
// ou null si aucune ligne n'a été modifiée (demande déjà traitée ou inconnue).
async function updateStatus(id, status, receiverId, client = db) {
  const { rows } = await client.query(
    `UPDATE meeting_requests
     SET status = $1
     WHERE id = $2
       AND receiver_id = $3
       AND status = 'pending'
     RETURNING *`,
    [status, id, receiverId]
  );
  return rows[0] || null;
}

async function listForUser(userId, client = db) {
  const { rows } = await client.query(
    `SELECT mr.*,
      sender.nom AS sender_nom, sender.prenom AS sender_prenom, sender.photo AS sender_photo,
      receiver.nom AS receiver_nom, receiver.prenom AS receiver_prenom, receiver.photo AS receiver_photo
     FROM meeting_requests mr
     JOIN users sender ON sender.id = mr.sender_id
     JOIN users receiver ON receiver.id = mr.receiver_id
     WHERE mr.sender_id = $1 OR mr.receiver_id = $1
     ORDER BY mr.created_at DESC`,
    [userId]
  );
  return rows;
}

// Vérifie qu'aucune demande PENDANTE n'existe déjà entre les deux utilisateurs
// (dans un sens OU dans l'autre) : évite que l'utilisateur B reçoive plusieurs
// demandes identiques affichées en double dans le tableau de bord.
async function findPendingBetween(userAId, userBId, client = db) {
  const { rows } = await client.query(
    `SELECT *
     FROM meeting_requests
     WHERE status = 'pending'
       AND ((sender_id = $1 AND receiver_id = $2) OR (sender_id = $2 AND receiver_id = $1))
     LIMIT 1`,
    [userAId, userBId]
  );
  return rows[0] || null;
}

module.exports = { create, findById, updateStatus, listForUser, findPendingBetween };
