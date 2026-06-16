// src/middleware/auth.js
import { verifyToken } from '../utils/jwt.js';

/**
 * Vérifie le JWT envoyé dans Authorization: Bearer <token>
 * Ajoute req.user = { id, role, nom, email }
 */
export function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;

  if (!token) {
    return res.status(401).json({ error: 'Token manquant' });
  }

  try {
    const decoded = verifyToken(token);
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Token invalide ou expiré' });
  }
}

/**
 * Vérifie que l'utilisateur a un des rôles autorisés.
 * Usage: requireRole('ADMIN', 'CHEF_PROJET')
 */
export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ error: 'Non authentifié' });
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Accès interdit pour ce rôle' });
    }
    next();
  };
}
