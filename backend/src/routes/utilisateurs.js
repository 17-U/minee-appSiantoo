// src/routes/utilisateurs.js
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import prisma from '../utils/prisma.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

// ─── GET /api/utilisateurs ──────────────────────────────────────────────
router.get('/', async (req, res, next) => {
  try {
    const { role } = req.query;
    const where = role ? { role } : {};
    const utilisateurs = await prisma.utilisateur.findMany({
      where,
      select: {
        id: true, nom: true, email: true, role: true, telephone: true,
        photo: true, actif: true, dateCreation: true,
      },
      orderBy: { dateCreation: 'desc' },
    });
    res.json({ utilisateurs });
  } catch (err) {
    next(err);
  }
});

// ─── GET /api/utilisateurs/:id ──────────────────────────────────────────
router.get('/:id', async (req, res, next) => {
  try {
    const utilisateur = await prisma.utilisateur.findUnique({
      where: { id: parseInt(req.params.id) },
      select: {
        id: true, nom: true, email: true, role: true, telephone: true,
        photo: true, actif: true, dateCreation: true,
      },
    });
    if (!utilisateur) return res.status(404).json({ error: 'Utilisateur non trouvé' });
    res.json({ utilisateur });
  } catch (err) {
    next(err);
  }
});

// ─── POST /api/utilisateurs (admin uniquement) ──────────────────────────
router.post('/', requireRole('ADMIN'), async (req, res, next) => {
  try {
    const { nom, email, motDePasse, role, telephone, actif } = req.body;
    if (!nom || !email || !motDePasse || !role) {
      return res.status(400).json({ error: 'Nom, email, mot de passe et rôle requis' });
    }

    const hash = await bcrypt.hash(motDePasse, 10);
    const user = await prisma.utilisateur.create({
      data: { nom, email, motDePasse: hash, role, telephone, actif: actif !== false },
      select: { id: true, nom: true, email: true, role: true, actif: true },
    });
    res.status(201).json({ utilisateur: user });
  } catch (err) {
    if (err.code === 'P2002') return res.status(409).json({ error: 'Email déjà utilisé' });
    next(err);
  }
});

// ─── PUT /api/utilisateurs/:id ──────────────────────────────────────────
router.put('/:id', async (req, res, next) => {
  try {
    const id = parseInt(req.params.id);
    // Seul l'admin peut modifier les autres
    if (req.user.role !== 'ADMIN' && req.user.id !== id) {
      return res.status(403).json({ error: 'Accès interdit' });
    }

    const data = { ...req.body };
    if (data.motDePasse) data.motDePasse = await bcrypt.hash(data.motDePasse, 10);
    // Empêcher un non-admin de changer son rôle
    if (req.user.role !== 'ADMIN') delete data.role;

    const user = await prisma.utilisateur.update({
      where: { id },
      data,
      select: { id: true, nom: true, email: true, role: true, telephone: true, photo: true, actif: true },
    });
    res.json({ utilisateur: user });
  } catch (err) {
    next(err);
  }
});

// ─── DELETE /api/utilisateurs/:id ───────────────────────────────────────
router.delete('/:id', requireRole('ADMIN'), async (req, res, next) => {
  try {
    await prisma.utilisateur.delete({ where: { id: parseInt(req.params.id) } });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

export default router;
