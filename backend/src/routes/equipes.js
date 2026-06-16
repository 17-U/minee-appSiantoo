// src/routes/equipes.js
import { Router } from 'express';
import prisma from '../utils/prisma.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

// ─── GET /api/equipes ───────────────────────────────────────────────────
router.get('/', async (req, res, next) => {
  try {
    const { role, id } = req.user;
    let where = {};
    if (role === 'CHEF_EQUIPE') where = { chefEquipeId: id };
    else if (role === 'CHEF_PROJET') where = { projet: { chefProjetId: id } };

    const equipes = await prisma.equipe.findMany({
      where,
      include: {
        chefEquipe: { select: { id: true, nom: true, email: true } },
        projet: { select: { id: true, nom: true } },
        membres: {
          include: { utilisateur: { select: { id: true, nom: true, email: true, role: true } } },
        },
        _count: { select: { membres: true } },
      },
      orderBy: { dateCreation: 'desc' },
    });
    res.json({ equipes });
  } catch (err) {
    next(err);
  }
});

// ─── GET /api/equipes/:id ───────────────────────────────────────────────
router.get('/:id', async (req, res, next) => {
  try {
    const equipe = await prisma.equipe.findUnique({
      where: { id: parseInt(req.params.id) },
      include: {
        chefEquipe: { select: { id: true, nom: true, email: true } },
        projet: true,
        membres: { include: { utilisateur: true } },
      },
    });
    if (!equipe) return res.status(404).json({ error: 'Équipe non trouvée' });
    res.json({ equipe });
  } catch (err) {
    next(err);
  }
});

// ─── POST /api/equipes ──────────────────────────────────────────────────
router.post('/', requireRole('ADMIN', 'CHEF_PROJET', 'CHEF_EQUIPE'), async (req, res, next) => {
  try {
    const { nom, description, chefEquipeId, projetId } = req.body;
    if (!nom || !chefEquipeId) return res.status(400).json({ error: 'Nom et chef d\'équipe requis' });

    const equipe = await prisma.equipe.create({
      data: {
        nom, description,
        chefEquipeId: parseInt(chefEquipeId),
        projetId: projetId ? parseInt(projetId) : null,
      },
    });
    res.status(201).json({ equipe });
  } catch (err) {
    next(err);
  }
});

// ─── PUT /api/equipes/:id ───────────────────────────────────────────────
router.put('/:id', async (req, res, next) => {
  try {
    const id = parseInt(req.params.id);
    const data = { ...req.body };
    if (data.chefEquipeId) data.chefEquipeId = parseInt(data.chefEquipeId);
    if (data.projetId) data.projetId = parseInt(data.projetId);

    const equipe = await prisma.equipe.update({ where: { id }, data });
    res.json({ equipe });
  } catch (err) {
    next(err);
  }
});

// ─── DELETE /api/equipes/:id ────────────────────────────────────────────
router.delete('/:id', requireRole('ADMIN', 'CHEF_PROJET'), async (req, res, next) => {
  try {
    await prisma.equipe.delete({ where: { id: parseInt(req.params.id) } });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

// ─── POST /api/equipes/:id/membres ──────────────────────────────────────
router.post('/:id/membres', async (req, res, next) => {
  try {
    const { utilisateurId } = req.body;
    const membre = await prisma.membreEquipe.create({
      data: {
        equipeId: parseInt(req.params.id),
        utilisateurId: parseInt(utilisateurId),
      },
      include: { utilisateur: true },
    });
    res.status(201).json({ membre });
  } catch (err) {
    next(err);
  }
});

// ─── DELETE /api/equipes/:id/membres/:utilisateurId ─────────────────────
router.delete('/:id/membres/:utilisateurId', async (req, res, next) => {
  try {
    await prisma.membreEquipe.deleteMany({
      where: {
        equipeId: parseInt(req.params.id),
        utilisateurId: parseInt(req.params.utilisateurId),
      },
    });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

export default router;
