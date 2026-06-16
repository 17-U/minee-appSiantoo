// src/routes/auth.js
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { body, validationResult } from 'express-validator';
import prisma from '../utils/prisma.js';
import { signToken } from '../utils/jwt.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

// ─── POST /api/auth/inscription ─────────────────────────────────────────
router.post(
  '/inscription',
  [
    body('nom').notEmpty().withMessage('Nom requis'),
    body('email').isEmail().withMessage('Email invalide'),
    body('motDePasse').isLength({ min: 6 }).withMessage('Mot de passe : 6 caractères min.'),
    body('role').isIn(['ADMIN', 'CHEF_PROJET', 'CHEF_EQUIPE', 'INSPECTEUR']),
  ],
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

      const { nom, email, motDePasse, role, telephone } = req.body;

      const exists = await prisma.utilisateur.findUnique({ where: { email } });
      if (exists) return res.status(409).json({ error: 'Email déjà utilisé' });

      const hash = await bcrypt.hash(motDePasse, 10);
      const user = await prisma.utilisateur.create({
        data: { nom, email, motDePasse: hash, role, telephone },
        select: { id: true, nom: true, email: true, role: true },
      });

      const token = signToken({ id: user.id, role: user.role, nom: user.nom, email: user.email });
      res.status(201).json({ user, token });
    } catch (err) {
      next(err);
    }
  }
);

// ─── POST /api/auth/connexion ───────────────────────────────────────────
router.post(
  '/connexion',
  [body('email').isEmail(), body('motDePasse').notEmpty()],
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

      const { email, motDePasse } = req.body;
      const user = await prisma.utilisateur.findUnique({ where: { email } });
      if (!user || !user.actif) {
        return res.status(401).json({ error: 'Identifiants invalides ou compte désactivé' });
      }

      const ok = await bcrypt.compare(motDePasse, user.motDePasse);
      if (!ok) return res.status(401).json({ error: 'Identifiants invalides' });

      const token = signToken({
        id: user.id,
        role: user.role,
        nom: user.nom,
        email: user.email,
      });

      res.json({
        user: { id: user.id, nom: user.nom, email: user.email, role: user.role, photo: user.photo },
        token,
      });
    } catch (err) {
      next(err);
    }
  }
);

// ─── GET /api/auth/me ───────────────────────────────────────────────────
router.get('/me', requireAuth, async (req, res, next) => {
  try {
    const user = await prisma.utilisateur.findUnique({
      where: { id: req.user.id },
      select: {
        id: true, nom: true, email: true, role: true,
        telephone: true, photo: true, dateCreation: true,
      },
    });
    res.json({ user });
  } catch (err) {
    next(err);
  }
});

export default router;
