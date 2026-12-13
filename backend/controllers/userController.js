const User = require('../models/User');

async function searchUsers(req, res) {
  try {
    const q = (req.query.q || '').trim();
    if (q.length < 2) {
      return res.json([]);
    }

    const users = await User.search(q, req.user.id);
    return res.json(users);
  } catch (error) {
    return res.status(500).json({ message: 'Erreur lors de la recherche.' });
  }
}

async function me(req, res) {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: 'Utilisateur introuvable.' });
    }
    return res.json({ ...user, online: true });
  } catch (error) {
    return res.status(500).json({ message: 'Erreur utilisateur.' });
  }
}

module.exports = { searchUsers, me };
