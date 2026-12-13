const jwt = require('jsonwebtoken');
const Location = require('../models/Location');
const MeetingSession = require('../models/MeetingSession');
const { isTokenRevoked } = require('../config/tokenStore');
const { jwtSecret } = require('../config/env');

function meetingRoom(sessionId) {
  return `meeting_${sessionId}`;
}

function attachLocationSocket(io) {
  // Authentification par JWT dans le handshake Socket.IO.
  io.use((socket, next) => {
    const token = socket.handshake.auth && socket.handshake.auth.token;
    if (!token) {
      return next(new Error('Token manquant.'));
    }

    let decoded;
    try {
      decoded = jwt.verify(token, jwtSecret);
    } catch (error) {
      return next(new Error('Token invalide.'));
    }

    // Un token révoqué (déconnexion) ne peut plus ouvrir de connexion temps réel.
    if (isTokenRevoked(decoded.jti)) {
      return next(new Error('Session terminée.'));
    }

    socket.user = decoded;
    return next();
  });

  io.on('connection', (socket) => {
    const userId = socket.user.id;
    // Chaque utilisateur est dans son propre "room" : cela permet d'envoyer
    // des événements ciblés (demandes, réponses, états) SANS diffuser à tous.
    socket.join(`user:${userId}`);

    // Limites par socket : anti-spam sans aucun log en fonctionnement normal.
    let lastLocationAcceptedAt = 0;
    let joinWindowStart = 0;
    let joinCount = 0;

    // Demande de rejoindre une session de rencontre.
    // On vérifie que l'utilisateur appartient bien à la session et que la
    // session est active avant de le faire entrer dans le "room" de la rencontre.
    socket.on('meeting:join', async (sessionId, callback) => {
      const now = Date.now();
      if (now - joinWindowStart >= 60000) {
        joinWindowStart = now;
        joinCount = 0;
      }
      if (joinCount >= 10) {
        if (callback) callback({ ok: false, message: 'Trop de tentatives.' });
        return;
      }
      joinCount += 1;

      try {
        const session = await MeetingSession.findActiveForUser(sessionId, userId);
        if (!session) {
          if (callback) callback({ ok: false, message: 'Session introuvable ou non autorisee.' });
          return;
        }

        const roomId = meetingRoom(sessionId);
        socket.join(roomId);

        // Informe l'autre participant qu'un utilisateur vient de rejoindre :
        // il pourra lui envoyer immédiatement sa position courante, de sorte
        // que les DEUX marqueurs soient visibles dès l'ouverture de la carte.
        socket.to(roomId).emit('meeting:peer-joined', { userId, sessionId });

        // Renvoie UNIQUEMENT la position récente du partenaire (ou null).
        // Sa propre position ne vient jamais de la base : le client utilise
        // exclusivement son GPS. Une position de plus de 120 s est considérée
        // comme périmée et n'est pas renvoyée.
        const peerId = Number(session.user1_id) === Number(userId)
          ? session.user2_id
          : session.user1_id;
        const partnerLocation = await Location.findRecentByUserId(peerId, 120);
        const withTimestamp = (loc) => {
          if (!loc) return null;
          const ts = new Date(loc.updated_at).getTime();
          return { ...loc, timestamp: isFinite(ts) ? ts : Date.now() };
        };

        if (callback) {
          callback({
            ok: true,
            roomId,
            session,
            partnerLocation: withTimestamp(partnerLocation)
          });
        }
      } catch (error) {
        if (callback) callback({ ok: false, message: 'Impossible de rejoindre la rencontre.' });
      }
    });

    // Nouvelle position signalée par un participant.
    // Sécurité : on vérifie systématiquement que l'utilisateur connecté
    // appartient bien à la session, puis on émet UNIQUEMENT vers le room de
    // SA session (jamais vers tous les clients connectés).
    socket.on('location:update', async (payload) => {
      try {
        const { sessionId, latitude, longitude, accuracy } = payload || {};
        if (!sessionId || typeof latitude !== 'number' || typeof longitude !== 'number') {
          return;
        }

        // Bornes géographiques : une position hors des valeurs plausibles
        // (latitude -90..90, longitude -180..180) est simplement ignorée.
        if (!isFinite(latitude) || !isFinite(longitude) ||
            latitude < -90 || latitude > 90 ||
            longitude < -180 || longitude > 180) {
          return;
        }

        // Anti-spam : on n'accepte qu'un envoi par seconde environ.
        // Les envois trop rapides sont ignorés silencieusement, AVANT tout
        // accès à la base de données.
        const now = Date.now();

        // Une mesure GPS trop ancienne (> 120 s) ou aberrante (> 30 s dans le
        // futur) est ignorée. Sans timestamp, on conserve le comportement
        // existant (Date.now() plus bas).
        if (Number.isFinite(payload.timestamp)) {
          if (payload.timestamp < now - 120000 || payload.timestamp > now + 30000) {
            return;
          }
        }

        if (now - lastLocationAcceptedAt < 900) {
          return;
        }
        lastLocationAcceptedAt = now;

        const session = await MeetingSession.findActiveForUser(sessionId, userId);
        if (!session) {
          return;
        }

        await Location.upsert({ userId, latitude, longitude, accuracy });

        const updatedAt = new Date().toISOString();
        // Le timestamp GPS fourni par le navigateur est relayé : il permet au
        // client distant de classer les positions et d'ignorer une position
        // obsolète (stale) qui arriverait après une plus récente.
        const timestamp = Number.isFinite(payload.timestamp) ? payload.timestamp : Date.now();
        // 'socket.to(...)' exclut l'émetteur : seul l'autre participant du room
        // reçoit la position. Le nom/photo ne transitent pas ici (données privées).
        socket.to(meetingRoom(session.id)).emit('location-update', {
          sessionId: session.id,
          userId,
          latitude,
          longitude,
          accuracy,
          updatedAt,
          timestamp
        });
      } catch (error) {
        socket.emit('location:error', { message: 'Position non envoyee.' });
      }
    });
  });
}

module.exports = attachLocationSocket;