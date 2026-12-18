const db = require('../config/db');
const Location = require('../models/Location');
const MeetingRequest = require('../models/MeetingRequest');
const MeetingSession = require('../models/MeetingSession');
const User = require('../models/User');

function meetingRoom(sessionId) {
  return `meeting_${sessionId}`;
}

function getPeer(session, userId) {
  const isUser1 = Number(session.user1_id) === Number(userId);
  return {
    id: isUser1 ? session.user2_id : session.user1_id,
    nom: isUser1 ? session.user2_nom : session.user1_nom,
    prenom: isUser1 ? session.user2_prenom : session.user1_prenom,
    photo: isUser1 ? session.user2_photo : session.user1_photo
  };
}

// Harmonise les états de la session avec une valeur calculée unique ('state').
// La structure existante utilise un booléen is_active : on le traduit en
// état lisible par le frontend pour afficher proprement le cycle de vie.
function serializeSession(session, userId) {
  return {
    ...session,
    state: session.is_active ? 'ACTIVE' : 'ENDED',
    peer: getPeer(session, userId)
  };
}

function serializeRequest(request, userId) {
  const isReceiver = Number(request.receiver_id) === Number(userId);
  return {
    ...request,
    state: request.status === 'pending' ? 'PENDING' : request.status === 'accepted' ? 'ACCEPTED' : 'REJECTED',
    peer: {
      id: isReceiver ? request.sender_id : request.receiver_id,
      nom: isReceiver ? request.sender_nom : request.receiver_nom,
      prenom: isReceiver ? request.sender_prenom : request.receiver_prenom,
      photo: isReceiver ? request.sender_photo : request.receiver_photo
    }
  };
}

async function createRequest(req, res) {
  try {
    const senderId = req.user.id;
    const receiverId = Number(req.body.receiver_id);
    if (!Number.isInteger(receiverId) || receiverId <= 0 || receiverId === Number(senderId)) {
      return res.status(400).json({ message: 'Destinataire invalide.' });
    }

    const receiver = await User.findById(receiverId);
    if (!receiver) {
      return res.status(404).json({ message: 'Utilisateur introuvable.' });
    }

    // Une rencontre est déjà active avec cette personne : inutile de créer
    // une nouvelle demande.
    const activeSession = await MeetingSession.findActiveBetween(senderId, receiverId);
    if (activeSession) {
      return res.status(409).json({ message: 'Une rencontre est déjà active avec cet utilisateur.' });
    }

    // Une demande est déjà en attente entre ces deux utilisateurs : on refuse
    // le doublon pour que le destinataire ne voie pas de demandes répétées.
    const existing = await MeetingRequest.findPendingBetween(senderId, receiverId);
    if (existing) {
      return res.status(409).json({ message: 'Une demande est déjà en attente avec cet utilisateur.' });
    }

    const request = await MeetingRequest.create(senderId, receiverId);
    const io = req.app.get('io');
    io.to(`user:${receiverId}`).emit('meeting:request', request);
    return res.status(201).json(request);
  } catch (error) {
    return res.status(500).json({ message: 'Erreur lors de la demande.' });
  }
}

async function respondToRequest(req, res) {
  const id = Number(req.params.id);
  const { status } = req.body;
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ message: 'Demande invalide.' });
  }
  if (!['accepted', 'rejected'].includes(status)) {
    return res.status(400).json({ message: 'Statut invalide.' });
  }

  let client;
  try {
    client = await db.connect();
  } catch (error) {
    return res.status(500).json({ message: 'Erreur lors de la réponse.' });
  }

  let updated;
  let session = null;

  try {
    await client.query('BEGIN');

    // Mise à jour atomique : seule une demande encore "pending" et destinée
    // à cet utilisateur peut être traitée. Deux clics simultanés ne peuvent
    // donc pas produire deux sessions.
    const claimed = await MeetingRequest.updateStatus(id, status, req.user.id, client);
    if (!claimed) {
      await client.query('ROLLBACK');
      return res.status(409).json({ message: 'Cette demande a déjà été traitée.' });
    }

    if (status === 'accepted') {
      const activeSession = await MeetingSession.findActiveBetween(
        claimed.sender_id,
        claimed.receiver_id,
        client
      );
      if (activeSession) {
        await client.query('ROLLBACK');
        return res.status(409).json({ message: 'Une rencontre est déjà active avec cet utilisateur.' });
      }

      try {
        session = await MeetingSession.create(
          claimed.sender_id,
          claimed.receiver_id,
          claimed.id,
          client
        );
      } catch (error) {
        // Filet de sécurité de l'index unique partiel (uniq_active_session_pair).
        if (error && error.code === '23505') {
          await client.query('ROLLBACK');
          return res.status(409).json({ message: 'Une rencontre est déjà active avec cet utilisateur.' });
        }
        throw error;
      }
    }

    updated = await MeetingRequest.findById(id, client);
    await client.query('COMMIT');
  } catch (error) {
    try {
      await client.query('ROLLBACK');
    } catch (_) {
      // La transaction est peut-être déjà annulée : on ignore.
    }
    return res.status(500).json({ message: 'Erreur lors de la réponse.' });
  } finally {
    client.release();
  }

  // Les événements ne sont émis qu'APRÈS le COMMIT : jamais si la transaction
  // a échoué.
  const io = req.app.get('io');
  io.to(`user:${updated.sender_id}`).emit('meeting:response', { request: updated, session });
  io.to(`user:${updated.receiver_id}`).emit('meeting:response', { request: updated, session });

  if (status === 'accepted' && session) {
    io.to(`user:${updated.sender_id}`).emit('meeting:started', {
      session,
      peer: getPeer(session, updated.sender_id)
    });
    io.to(`user:${updated.receiver_id}`).emit('meeting:started', {
      session,
      peer: getPeer(session, updated.receiver_id)
    });
  }

  return res.json({ request: updated, session });
}

async function dashboard(req, res) {
  try {
    const [requests, sessions] = await Promise.all([
      MeetingRequest.listForUser(req.user.id),
      MeetingSession.listActiveForUser(req.user.id)
    ]);

    return res.json({
      received: requests.filter((request) => Number(request.receiver_id) === Number(req.user.id)).map((request) => serializeRequest(request, req.user.id)),
      sent: requests.filter((request) => Number(request.sender_id) === Number(req.user.id)).map((request) => serializeRequest(request, req.user.id)),
      activeSessions: sessions.map((session) => serializeSession(session, req.user.id))
    });
  } catch (error) {
    return res.status(500).json({ message: 'Erreur tableau de bord.' });
  }
}

async function getSession(req, res) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ message: 'Session invalide.' });
    }
    const session = await MeetingSession.findById(id);
    if (!session || !session.is_active) {
      return res.status(404).json({ message: 'Session introuvable.' });
    }
    if (![session.user1_id, session.user2_id].map(Number).includes(Number(req.user.id))) {
      return res.status(403).json({ message: 'Accès refusé.' });
    }
    return res.json(serializeSession(session, req.user.id));
  } catch (error) {
    return res.status(500).json({ message: 'Erreur session.' });
  }
}

async function endSession(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ message: 'Session invalide.' });
  }

  let client;
  try {
    client = await db.connect();
  } catch (error) {
    return res.status(500).json({ message: 'Erreur fin de session.' });
  }

  let session;
  try {
    await client.query('BEGIN');

    session = await MeetingSession.end(id, req.user.id, client);
    if (!session) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'Session introuvable.' });
    }

    // Nettoie les positions des deux participants, sauf si l'un d'eux a une
    // autre session active avec quelqu'un d'autre. Fait AVANT le COMMIT et
    // donc avant l'émission de meeting:ended.
    await Location.deleteIfNoOtherActiveSession(session.user1_id, client);
    await Location.deleteIfNoOtherActiveSession(session.user2_id, client);

    await client.query('COMMIT');
  } catch (error) {
    try {
      await client.query('ROLLBACK');
    } catch (_) {
      // La transaction est peut-être déjà annulée : on ignore.
    }
    return res.status(500).json({ message: 'Erreur fin de session.' });
  } finally {
    client.release();
  }

  const io = req.app.get('io');
  // Notifie la room (participants présents sur la page rencontre) ET les
  // rooms personnelles des deux utilisateurs : ainsi, même un utilisateur
  // resté sur le tableau de bord est informé immédiatement de la fin.
  io.to(meetingRoom(id)).emit('meeting:ended', session);
  io.to(`user:${session.user1_id}`).emit('meeting:ended', session);
  io.to(`user:${session.user2_id}`).emit('meeting:ended', session);
  return res.json(session);
}

module.exports = { createRequest, respondToRequest, dashboard, getSession, endSession };
