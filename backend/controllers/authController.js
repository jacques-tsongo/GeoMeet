const crypto = require('crypto');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { revokeToken } = require('../config/tokenStore');

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const JWT_SECRET = process.env.JWT_SECRET || 'dev_secret';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

function cleanString(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function isValidPhotoUrl(value) {
  if (!value) return true;
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

function signToken(user) {
  // jti permet de révoquer un token précis à la déconnexion.
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      nom: user.nom,
      prenom: user.prenom,
      jti: crypto.randomUUID()
    },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );
}

async function register(req, res) {
  try {
    const nom = cleanString(req.body.nom);
    const prenom = cleanString(req.body.prenom);
    const email = cleanString(req.body.email).toLowerCase();
    const telephone = cleanString(req.body.telephone);
    const photo = cleanString(req.body.photo);
    const { password, confirmPassword } = req.body;

    if (!nom || !prenom || !email || !telephone || !password || !confirmPassword) {
      return res.status(400).json({ message: 'Tous les champs obligatoires doivent être remplis.' });
    }
    if (!EMAIL_PATTERN.test(email)) {
      return res.status(400).json({ message: 'Adresse email invalide.' });
    }
    if (typeof password !== 'string' || password.length < 6) {
      return res.status(400).json({ message: 'Le mot de passe doit contenir au moins 6 caractères.' });
    }
    if (password !== confirmPassword) {
      return res.status(400).json({ message: 'Les mots de passe ne correspondent pas.' });
    }
    if (nom.length > 100 || prenom.length > 100 || email.length > 150 || telephone.length > 30) {
      return res.status(400).json({ message: 'Un des champs dépasse la longueur autorisée.' });
    }
    if (photo && (!isValidPhotoUrl(photo) || photo.length > 255)) {
      return res.status(400).json({ message: 'URL de photo invalide.' });
    }

    const existing = await User.findByEmail(email);
    if (existing) {
      return res.status(409).json({ message: 'Cet email est déjà utilisé.' });
    }

    const hash = await bcrypt.hash(password, 12);
    const user = await User.create({ nom, prenom, email, telephone, password: hash, photo });
    const token = signToken(user);
    return res.status(201).json({ token, user });
  } catch (error) {
    return res.status(500).json({ message: "Erreur lors de l'inscription." });
  }
}

async function login(req, res) {
  try {
    const email = cleanString(req.body.email).toLowerCase();
    const password = req.body.password;

    if (!email || !password) {
      return res.status(400).json({ message: 'Email et mot de passe requis.' });
    }

    const userWithPassword = await User.findByEmail(email);
    if (!userWithPassword) {
      return res.status(401).json({ message: 'Identifiants invalides.' });
    }

    const validPassword = await bcrypt.compare(password, userWithPassword.password);
    if (!validPassword) {
      return res.status(401).json({ message: 'Identifiants invalides.' });
    }

    const user = await User.findById(userWithPassword.id);
    const token = signToken(user);
    return res.json({ token, user });
  } catch (error) {
    return res.status(500).json({ message: 'Erreur lors de la connexion.' });
  }
}

async function logout(req, res) {
  // Révoque immédiatement le token courant côté serveur (via son jti).
  if (req.auth && req.auth.jti) {
    revokeToken(req.auth.jti, req.auth.exp);
  }
  return res.status(204).send();
}

module.exports = { register, login, logout };
